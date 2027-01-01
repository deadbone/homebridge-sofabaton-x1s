import * as hap from '@homebridge/hap-nodejs';
import type { API, Logging, PlatformAccessory } from 'homebridge';
import { describe, expect, it, vi } from 'vitest';
import { SofaBatonX1SPlatform } from '../src/platform.js';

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
