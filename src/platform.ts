import type { API, DynamicPlatformPlugin, Logging, PlatformAccessory, PlatformConfig } from 'homebridge';
import { ActivitySwitchAccessory } from './accessories/activity-switch.js';
import { X1STelevisionAccessory } from './accessories/x1s-television.js';
import { ConfigValidationError, normalizeConfig } from './config/validation.js';
import type { NormalizedActivityConfig, NormalizedPlatformConfig } from './config/types.js';
import { SofaBatonX1SClient } from './sofabaton/client.js';
import { KEY_POWER_OFF, KEY_POWER_ON } from './sofabaton/protocol.js';
import type { SofaBatonActivity } from './sofabaton/protocol.js';
import { ACCESSORY_UUID_NAMESPACE, PLATFORM_NAME, PLUGIN_NAME } from './settings.js';
import { PluginLogger } from './utils/logger.js';
import { sanitizeHomeKitName } from './utils/security.js';

export class SofaBatonX1SPlatform implements DynamicPlatformPlugin {
  public readonly accessories = new Map<string, PlatformAccessory>();
  public readonly logger: PluginLogger;
  public readonly configData: NormalizedPlatformConfig;
  private hubId: string;
  private readonly cachedUUIDs = new Map<string, string>();
  private readonly client?: SofaBatonX1SClient;
  private readonly activitySwitches = new Map<number, ActivitySwitchAccessory>();
  private activitiesById = new Map<number, NormalizedActivityConfig>();
  private televisionAccessory?: X1STelevisionAccessory;
  private awaitingDiscovery = false;
  private preserveCache = false;
  private shuttingDown = false;
  public activeActivityId: number | undefined;

  public constructor(
    public readonly log: Logging,
    public readonly config: PlatformConfig,
    public readonly api: API,
  ) {
    try {
      this.configData = normalizeConfig(config);
    } catch (error) {
      if (error instanceof ConfigValidationError) {
        log.error(error.message);
      } else {
        log.error('Invalid SofaBaton X1S configuration: %s', error instanceof Error ? error.message : String(error));
      }
      this.configData = disabledConfig(config);
      this.preserveCache = true;
    }

    this.hubId = this.configData.hubId;
    this.logger = new PluginLogger(log, this.configData.debugProtocol);
    if (this.configData.discovery && !this.configData.hubIp) {
      this.preserveCache = true;
    }
    if (hasIgnoredHubIp(config, this.configData)) {
      this.preserveCache = true;
      this.logger.warn('Ignoring invalid SofaBaton X1S hubIp. Configure a valid IPv4 address before enabling discovery or sending commands.');
    }
    if (this.configData.hubIp) {
      this.client = new SofaBatonX1SClient({
        hubIp: this.configData.hubIp,
        appCompatibility: this.configData.appCompatibility,
        appCompatibilityAddress: this.configData.appCompatibilityAddress,
        log: (message) => this.logger.info(message),
        listenPort: this.configData.localListenPort,
        timeoutMs: this.configData.commandTimeoutSeconds * 1000,
        reconnectBaseMs: this.configData.retryIntervalSeconds * 1000,
        debug: (message) => this.logger.debug(message),
        onActivities: (activities, source) => {
          if (this.awaitingDiscovery && activities.length > 0) {
            this.awaitingDiscovery = false;
            const recovered = this.mergeActivities(activities);
            this.activitiesById = new Map(recovered.map((activity) => [activity.id, activity]));
            this.registerAccessories(recovered);
            this.logger.info('X1S activity discovery recovered; cached accessories reconciled.');
          }
          if (this.activitiesById.size > 0) {
            this.syncActiveActivityFromActivities(activities, source);
          }
        },
        onConnectionChange: (connected) => {
          if (connected) {
            this.logger.debug('SofaBaton X1S hub TCP connection established.');
          } else {
            this.logger.debug('SofaBaton X1S hub TCP connection closed.');
          }
        },
      });
    }

    this.api.on('didFinishLaunching', () => {
      void this.discoverAndRegisterAccessories().catch((error: unknown) => {
        this.logger.warn('SofaBaton X1S startup failed: %s', error instanceof Error ? error.message : String(error));
      });
    });

    this.api.on('shutdown', () => {
      this.shuttingDown = true;
      this.client?.stop();
    });
  }

  public configureAccessory(accessory: PlatformAccessory): void {
    this.logger.info('Loading accessory from cache: %s', accessory.displayName);
    this.accessories.set(accessory.UUID, accessory);
  }

  public registerActivitySwitch(activityId: number, accessory: ActivitySwitchAccessory): void {
    this.activitySwitches.set(activityId, accessory);
    accessory.updateState(this.activeActivityId);
  }

  public registerTelevisionAccessory(accessory: X1STelevisionAccessory): void {
    this.televisionAccessory = accessory;
    accessory.updateState(this.activeActivityId);
  }

  public isActivityActive(activityId: number): boolean {
    return this.activeActivityId === activityId;
  }

  public async activateActivity(activity: NormalizedActivityConfig): Promise<void> {
    const client = this.commandClient();
    this.logger.info('[%s] Starting SofaBaton X1S activity id %s', activity.name, activity.id);
    try {
      await client.activateActivity(activity.id, activity.keyCode);
      this.setActiveActivityId(activity.id, 'HomeKit command');
      this.logger.info('[%s] SofaBaton X1S command sent', activity.name);
    } catch (error) {
      this.logger.warn('[%s] SofaBaton X1S command failed: %s', activity.name, error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  public async deactivateActivity(activity: NormalizedActivityConfig): Promise<void> {
    const client = this.commandClient();
    this.logger.info('[%s] Stopping SofaBaton X1S activity id %s', activity.name, activity.id);
    try {
      await client.activateActivity(activity.id, KEY_POWER_OFF);
      if (this.activeActivityId === activity.id) {
        this.setActiveActivityId(undefined, 'HomeKit off command');
      }
      this.logger.info('[%s] SofaBaton X1S off command sent', activity.name);
    } catch (error) {
      this.logger.warn('[%s] SofaBaton X1S off command failed: %s', activity.name, error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  public async activateAllOff(): Promise<void> {
    const id = this.configData.allOffActivityId;
    if (!this.configData.enableAllOff || id === undefined) {
      const { HapStatusError, HAPStatus } = this.api.hap;
      throw new HapStatusError(HAPStatus.NOT_ALLOWED_IN_CURRENT_STATE);
    }
    await this.deactivateActivity({ id, name: 'All Off', keyCode: KEY_POWER_OFF });
    this.setActiveActivityId(undefined, 'HomeKit all-off command');
  }

  private async discoverAndRegisterAccessories(): Promise<void> {
    this.restoreHubIdentity();
    const activities = await this.activitiesForRegistration();
    if (this.shuttingDown) { return; }
    this.activitiesById = new Map(activities.map((activity) => [activity.id, activity]));
    this.registerAccessories(activities);
    if (!this.client || this.awaitingDiscovery || activities.length === 0) { this.rejectOfflineWrites(); }
    this.syncActiveActivityFromActivities(activities, 'startup discovery');
    if (!this.configData.discovery) { this.startEventConnection(); }
  }

  private async activitiesForRegistration(): Promise<readonly NormalizedActivityConfig[]> {
    const manualActivities = this.configData.manualActivities;
    if (!this.configData.discovery || !this.client) {
      return manualActivities;
    }

    try {
      const discoveredActivities = await this.client.start();
      if (discoveredActivities.length === 0) {
        this.logger.warn('X1S activity discovery returned no activities; preserving cached accessories until discovery succeeds.');
        return this.discoveryFallback();
      }

      this.logger.info('Discovered %s SofaBaton X1S activities.', discoveredActivities.length);
      return this.mergeActivities(discoveredActivities);
    } catch (error) {
      this.logger.warn('SofaBaton X1S activity discovery failed: %s', error instanceof Error ? error.message : String(error));
      return this.discoveryFallback();
    }
  }

  private rejectOfflineWrites(): void {
    // Without a handler, cached characteristics would accept writes locally.
    const { Service, Characteristic, HapStatusError, HAPStatus } = this.api.hap;
    const unavailable = () => { throw new HapStatusError(HAPStatus.SERVICE_COMMUNICATION_FAILURE); };
    for (const accessory of this.accessories.values()) {
      accessory.getService(Service.Switch)?.getCharacteristic(Characteristic.On).onSet(unavailable);
      const tv = accessory.getService(Service.Television);
      tv?.getCharacteristic(Characteristic.Active).onSet(unavailable);
      tv?.getCharacteristic(Characteristic.ActiveIdentifier).onSet(unavailable);
    }
  }

  private commandClient(): SofaBatonX1SClient {
    if (this.shuttingDown || !this.client) {
      throw new Error('SofaBaton X1S hub is unavailable. Check hubIp and platform configuration.');
    }
    if (this.awaitingDiscovery) {
      throw new Error('X1S activity discovery is unavailable; cached accessories are preserved, but commands are not queued.');
    }
    return this.client;
  }

  private mergeActivities(discovered: readonly SofaBatonActivity[]): readonly NormalizedActivityConfig[] {
    const activities = new Map<number, NormalizedActivityConfig>(discovered.map((activity) => [activity.id, activity]));
    for (const activity of this.configData.manualActivities) {
      activities.set(activity.id, { ...activity, active: activities.get(activity.id)?.active });
    }
    return [...activities.values()].sort((left, right) => left.id - right.id);
  }

  private discoveryFallback(): readonly NormalizedActivityConfig[] {
    this.awaitingDiscovery = true;
    const cached: NormalizedActivityConfig[] = [];
    for (const accessory of this.accessories.values()) {
      const id: unknown = accessory.context.activityId;
      if (accessory.context.kind === 'activity-switch' && typeof id === 'number'
        && Number.isInteger(id) && id >= 1 && id <= 255
        && accessory.UUID === this.uuidFor(`activity-switch:${id}`)) {
        cached.push({ id, name: accessory.displayName, keyCode: KEY_POWER_ON });
      }
    }
    this.logger.warn('Preserving cached X1S accessories after incomplete discovery. Commands remain unavailable until synchronization recovers.');
    return this.mergeActivities(cached);
  }

  private registerAccessories(activities: readonly NormalizedActivityConfig[]): void {
    const expectedUUIDs = new Set<string>();

    if (activities.length === 0) {
      if (this.awaitingDiscovery || this.preserveCache) { return; }
      this.logger.warn('Discovery disabled with no manual activities. Keeping cached accessories unavailable until configured.');
      return;
    } else if (this.configData.exposureMode === 'tv' || this.configData.exposureMode === 'both') {
      const uuid = this.uuidFor('tv');
      expectedUUIDs.add(uuid);
      this.registerOrRestoreTelevision(uuid, activities);
    }

    for (const activity of activities) {
      const uuid = this.uuidFor(`activity-switch:${activity.id}`);
      expectedUUIDs.add(uuid);
      this.registerOrRestoreSwitch(uuid, activity);
    }

    if (this.awaitingDiscovery || this.preserveCache) { return; }
    for (const [uuid, accessory] of this.accessories) {
      if (!expectedUUIDs.has(uuid)) {
        this.logger.info('Removing stale accessory from cache: %s', accessory.displayName);
        this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
        this.accessories.delete(uuid);
      }
    }
  }

  private startEventConnection(): void {
    if (!this.client) {
      return;
    }

    void this.client.start()
      .then((activities) => {
        this.syncActiveActivityFromActivities(activities, 'event connection startup');
      })
      .catch((error: unknown) => {
        this.logger.warn('SofaBaton X1S event connection failed: %s', error instanceof Error ? error.message : String(error));
      });
  }

  private syncActiveActivityFromActivities(activities: readonly SofaBatonActivity[], source: string): void {
    const knownStates = activities.filter((activity) => activity.active !== undefined);
    if (knownStates.length === 0) {
      this.logger.debug('X1S %s did not include active activity state.', source);
      return;
    }

    const activeActivity = knownStates.find((activity) => activity.active === true);
    if (!activeActivity) {
      this.setActiveActivityId(undefined, source);
      return;
    }

    if (!this.activitiesById.has(activeActivity.id)) {
      this.logger.warn('X1S %s reports active activity id %s, but it is not registered in HomeKit.', source, activeActivity.id);
      this.setActiveActivityId(undefined, source);
      return;
    }

    this.setActiveActivityId(activeActivity.id, source);
  }

  private setActiveActivityId(activityId: number | undefined, source: string): void {
    if (this.activeActivityId === activityId) {
      return;
    }

    this.activeActivityId = activityId;
    this.updateActivityStates();
    const activityName = activityId === undefined ? 'Powered off' : this.activitiesById.get(activityId)?.name ?? `Activity ${activityId}`;
    this.logger.info('SofaBaton X1S active activity updated from %s: %s', source, activityName);
  }

  private updateActivityStates(): void {
    for (const accessory of this.activitySwitches.values()) {
      accessory.updateState(this.activeActivityId);
    }
    this.televisionAccessory?.updateState(this.activeActivityId);
  }

  private registerOrRestoreTelevision(uuid: string, activities: readonly NormalizedActivityConfig[]): void {
    const existing = this.accessories.get(uuid);
    const accessory = existing ?? new this.api.platformAccessory(this.configData.name, uuid);
    existing?.updateDisplayName(this.configData.name);
    accessory.context.kind = 'television';
    accessory.context.hubId = this.hubId;
    new X1STelevisionAccessory(this, accessory, activities, !this.awaitingDiscovery && !this.preserveCache);
    if (existing) {
      this.api.updatePlatformAccessories([existing]);
    } else {
      this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      this.accessories.set(uuid, accessory);
    }
  }

  private registerOrRestoreSwitch(uuid: string, activity: NormalizedActivityConfig): void {
    const displayName = sanitizeHomeKitName(activity.name);
    const existing = this.accessories.get(uuid);
    const accessory = existing ?? new this.api.platformAccessory(displayName, uuid);
    existing?.updateDisplayName(displayName);
    accessory.context.kind = 'activity-switch';
    accessory.context.activityId = activity.id;
    accessory.context.hubId = this.hubId;
    new ActivitySwitchAccessory(this, accessory, activity);
    if (existing) {
      this.api.updatePlatformAccessories([existing]);
    } else {
      this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
      this.accessories.set(uuid, accessory);
    }
  }

  private restoreHubIdentity(): void {
    // Homebridge supplies all cached accessories before didFinishLaunching.
    const automatic = !this.config.hubId;
    if (automatic) {
      for (const { context } of this.accessories.values()) {
        if (typeof context.hubId === 'string' && context.hubId.trim()) {
          this.hubId = context.hubId;
          break;
        }
      }
    }

    // Legacy caches have no hub ID. If the IP changed during upgrade, the
    // old seed cannot be recovered, but each role still has its original UUID.
    for (const { context, UUID } of this.accessories.values()) {
      if (context.hubId !== this.hubId && !(automatic && context.hubId === undefined)) { continue; }
      const id: unknown = context.activityId;
      if (context.kind === 'television') {
        this.cachedUUIDs.set('tv', UUID);
      } else if (context.kind === 'activity-switch' && typeof id === 'number' && Number.isInteger(id) && id >= 1 && id <= 255) {
        this.cachedUUIDs.set(`activity-switch:${id}`, UUID);
      }
    }
  }

  private uuidFor(kind: string): string {
    return this.cachedUUIDs.get(kind) ?? this.api.hap.uuid.generate(`${ACCESSORY_UUID_NAMESPACE}:${this.hubId}:${kind}`);
  }
}

function hasIgnoredHubIp(config: PlatformConfig, normalizedConfig: NormalizedPlatformConfig): boolean {
  return typeof config.hubIp === 'string' && config.hubIp.trim().length > 0 && normalizedConfig.hubIp === undefined;
}

function disabledConfig(config: PlatformConfig): NormalizedPlatformConfig {
  const name = typeof config.name === 'string' && config.name.trim().length > 0 ? config.name.trim() : 'SofaBaton X1S';
  return {
    name,
    hubId: 'sofabaton-x1s-disabled',
    discovery: false,
    appCompatibility: false,
    localListenPort: 8200,
    exposureMode: 'switches',
    enableAllOff: false,
    commandTimeoutSeconds: 8,
    retryIntervalSeconds: 30,
    debugProtocol: false,
    assumeX1S: false,
    manualActivities: [],
  };
}
