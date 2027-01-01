import * as hap from '@homebridge/hap-nodejs';
import type { API, Logging, PlatformAccessory } from 'homebridge';
import { describe, expect, it, vi } from 'vitest';
import { SofaBatonX1SPlatform } from '../src/platform.js';

const send = vi.hoisted(() => vi.fn());
vi.mock('../src/sofabaton/client.js', () => ({
  SofaBatonX1SClient: class {
    start = async () => [{ ...activity, active: true }];
    activateActivity = send;
  },
}));

const activity = { id: 1, name: 'Films', keyCode: 198 };

class Accessory extends hap.Accessory {
  context: Record<string, unknown> = {};
  updateDisplayName(name: string) { this.displayName = name; }
}

function setup(extra: object) {
  const callbacks = new Map<string, () => void>();
  const api = {
    on: (event: string, callback: () => void) => callbacks.set(event, callback),
    hap, platformAccessory: Accessory,
    registerPlatformAccessories: vi.fn(), unregisterPlatformAccessories: vi.fn(), updatePlatformAccessories: vi.fn(),
  };
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
  const platform = new SofaBatonX1SPlatform(log as unknown as Logging, {
    platform: 'SofaBatonX1S', hubId: 'test', ...extra,
  }, api as unknown as API);
  const launch = async () => { callbacks.get('didFinishLaunching')!(); await new Promise(setImmediate); };
  return { platform, api, log, launch };
}

describe('HomeKit writes without a usable hub', () => {
  it.each([undefined, 'bad-address'])('rejects switch and TV commands with hubIp %s', async (hubIp) => {
    const { platform, launch } = setup({ hubIp, manualActivities: [activity], exposureMode: 'both' });
    await launch();
    const [tv, sw] = [...platform.accessories.values()];
    const on = sw.getService(hap.Service.Switch)!.getCharacteristic(hap.Characteristic.On);
    const active = tv.getService(hap.Service.Television)!.getCharacteristic(hap.Characteristic.Active);
    expect(on.value).toBe(false);
    await expect(on.handleSetRequest(true)).rejects.toBe(hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    expect(on.value).toBe(false);
    await expect(active.handleSetRequest(1)).rejects.toBe(hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    expect(active.value).toBe(0);
    await expect(platform.activateActivity(activity)).rejects.toThrow('hubIp');
    await expect(platform.deactivateActivity(activity)).rejects.toThrow('hubIp');
    expect(platform.activeActivityId).toBeUndefined();
  });

  it.each([
    { hubIp: '192.0.2.1', manualActivities: [activity, activity] },
    { hubIp: 'invalid' },
    { hubIp: '' },
  ])('preserves cached accessories and rejects writes on bad configuration %j', async (config) => {
    const { platform, api, launch } = setup(config);
    const cached = [1, 2].map(id => {
      const sw = new Accessory('Activity ' + id, hap.uuid.generate('cached-' + id));
      sw.addService(hap.Service.Switch);
      sw.context = { kind: 'activity-switch', activityId: id };
      platform.configureAccessory(sw as unknown as PlatformAccessory);
      return sw;
    });
    await launch();
    expect(api.unregisterPlatformAccessories).not.toHaveBeenCalled();
    expect(api.registerPlatformAccessories).not.toHaveBeenCalled();
    for (const sw of cached) {
      expect(platform.accessories.get(sw.UUID)).toBe(sw);
      const on = sw.getService(hap.Service.Switch)!.getCharacteristic(hap.Characteristic.On);
      await expect(on.handleSetRequest(true)).rejects.toBe(hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    }
  });
});

describe('HomeKit migration and control with a reachable hub', () => {
  const config = { hubIp: '192.0.2.10', exposureMode: 'tv' };

  it.each([undefined, ''])('keeps legacy UUIDs when the address changes during upgrade with hubId %s', async (hubId) => {
    const old = setup({ ...config, hubId: '192-0-2-9' });
    await old.launch();
    const cached = [...old.platform.accessories.values()];
    expect(cached).toHaveLength(2);
    for (const accessory of cached) { delete accessory.context.hubId; }
    for (const hubIp of [config.hubIp, '192.0.2.11']) {
      const current = setup({ ...config, hubId, hubIp });
      cached.forEach(accessory => current.platform.configureAccessory(accessory));
      await current.launch();
      for (const accessory of cached) {
        expect(current.platform.accessories.get(accessory.UUID)).toBe(accessory);
        expect(accessory.context.hubId).toBe('192-0-2-10');
      }
      expect(current.api.unregisterPlatformAccessories).not.toHaveBeenCalled();
      expect(current.api.registerPlatformAccessories).not.toHaveBeenCalled();
    }
  });

  it('uses the original automatic seed for new activities and honors an explicit ID', async () => {
    const initial = setup({ ...config, hubId: undefined });
    await initial.launch();
    for (const hubId of [undefined, 'custom']) {
      const current = setup({ hubIp: '192.0.2.11', hubId, discovery: false, manualActivities: [activity, { ...activity, id: 2 }] });
      for (const accessory of initial.platform.accessories.values()) { current.platform.configureAccessory(accessory); }
      await current.launch();
      const seed = hubId ?? '192-0-2-10';
      for (const id of [1, 2]) {
        expect(current.platform.accessories.has(hap.uuid.generate(`homebridge-sofabaton-x1s:${seed}:activity-switch:${id}`))).toBe(true);
      }
    }
  });

  it('keeps the TV and switches unavailable with discovery off and no manual entries', async () => {
    const initial = setup(config);
    await initial.launch();
    const current = setup({ ...config, discovery: false, manualActivities: [{}] });
    const [tv, sw] = [...initial.platform.accessories.values()];
    current.platform.configureAccessory(tv);
    current.platform.configureAccessory(sw);
    await current.launch();
    expect(current.api.unregisterPlatformAccessories).not.toHaveBeenCalled();
    expect(current.platform.accessories.size).toBe(2);
    const on = sw.getService(hap.Service.Switch)!.getCharacteristic(hap.Characteristic.On);
    const active = tv.getService(hap.Service.Television)!.getCharacteristic(hap.Characteristic.Active);
    await expect(on.handleSetRequest(true)).rejects.toBe(hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    await expect(active.handleSetRequest(0)).rejects.toBe(hap.HAPStatus.SERVICE_COMMUNICATION_FAILURE);
  });

  it.each([
    { enableAllOff: false, allOffActivityId: 7 },
    { enableAllOff: true, allOffActivityId: undefined },
    { enableAllOff: true, allOffActivityId: 7 },
  ])('reports TV power-off accurately with %j', async (options) => {
    send.mockClear();
    const { platform, launch } = setup({ ...config, ...options });
    await launch();
    const [tv] = [...platform.accessories.values()];
    const active = tv.getService(hap.Service.Television)!.getCharacteristic(hap.Characteristic.Active);
    expect(active.value).toBe(hap.Characteristic.Active.ACTIVE);
    expect(send).not.toHaveBeenCalled();
    const powerOff = active.handleSetRequest(hap.Characteristic.Active.INACTIVE);
    if (options.enableAllOff && options.allOffActivityId) {
      await powerOff;
      expect(send).toHaveBeenCalledExactlyOnceWith(7, 0xC7);
      expect(active.value).toBe(hap.Characteristic.Active.INACTIVE);
      expect(platform.activeActivityId).toBeUndefined();
    } else {
      await expect(powerOff).rejects.toBe(hap.HAPStatus.NOT_ALLOWED_IN_CURRENT_STATE);
      expect(send).not.toHaveBeenCalled();
      expect(active.value).toBe(hap.Characteristic.Active.ACTIVE);
      expect(platform.activeActivityId).toBe(activity.id);
    }
  });
});
