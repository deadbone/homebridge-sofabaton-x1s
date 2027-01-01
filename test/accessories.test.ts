import { Accessory, Characteristic, Service, uuid } from '@homebridge/hap-nodejs';
import type { PlatformAccessory } from 'homebridge';
import { describe, expect, it, vi } from 'vitest';
import { ActivitySwitchAccessory } from '../src/accessories/activity-switch.js';
import { X1STelevisionAccessory } from '../src/accessories/x1s-television.js';
import type { SofaBatonX1SPlatform } from '../src/platform.js';

const movies = { id: 1, name: 'Movies', keyCode: 198 };
const music = { id: 2, name: 'Music', keyCode: 199 };

function makePlatform() {
  return {
    api: { hap: { Characteristic, Service } },
    configData: { name: 'SofaBaton X1S' },
    logger: { warn: vi.fn() },
    activeActivityId: undefined,
    isActivityActive: vi.fn<(id: number) => boolean>().mockReturnValue(false),
    registerActivitySwitch: vi.fn(),
    registerTelevisionAccessory: vi.fn(),
    activateActivity: vi.fn().mockResolvedValue(undefined),
    deactivateActivity: vi.fn().mockResolvedValue(undefined),
    activateAllOff: vi.fn().mockResolvedValue(undefined),
  };
}

describe('ActivitySwitchAccessory', () => {
  it('only deactivates its own active activity when switched off', async () => {
    const platform = makePlatform();
    const accessory = new Accessory(movies.name, uuid.generate('movies'));
    const activitySwitch = new ActivitySwitchAccessory(
      platform as unknown as SofaBatonX1SPlatform, accessory as unknown as PlatformAccessory, movies,
    );
    const on = accessory.getService(Service.Switch)!.getCharacteristic(Characteristic.On);

    activitySwitch.updateState(music.id);
    expect(on.value).toBe(false);
    await on.handleSetRequest(false);
    expect(platform.deactivateActivity).not.toHaveBeenCalled();

    await on.handleSetRequest(true);
    expect(platform.activateActivity).toHaveBeenCalledExactlyOnceWith(movies);
    platform.isActivityActive.mockImplementation((id) => id === movies.id);
    activitySwitch.updateState(movies.id);
    expect(on.value).toBe(true);
    await on.handleSetRequest(false);
    expect(platform.deactivateActivity).toHaveBeenCalledExactlyOnceWith(movies);
  });
});

describe('X1STelevisionAccessory', () => {
  it('restores a cached TV after recovery without sending input or power commands', async () => {
    const platform = makePlatform();
    const accessory = new Accessory('TV', uuid.generate('restored-tv'));
    for (const activities of [[movies], [movies, music]]) {
      new X1STelevisionAccessory(
        platform as unknown as SofaBatonX1SPlatform, accessory as unknown as PlatformAccessory, activities,
      );
    }
    await new Promise(setImmediate);
    expect(platform.activateActivity).not.toHaveBeenCalled();
    expect(platform.activateAllOff).not.toHaveBeenCalled();
    const input = accessory.getService(Service.Television)!.getCharacteristic(Characteristic.ActiveIdentifier);
    await input.handleSetRequest(music.id);
    expect(platform.activateActivity).toHaveBeenCalledExactlyOnceWith(music);
  });

  it('activates the activity selected by its input identifier', async () => {
    const platform = makePlatform();
    const accessory = new Accessory('TV', uuid.generate('tv'));
    new X1STelevisionAccessory(
      platform as unknown as SofaBatonX1SPlatform, accessory as unknown as PlatformAccessory, [movies, music],
    );
    const television = accessory.getService(Service.Television)!;
    const input = accessory.getServiceById(Service.InputSource, `activity-${music.id}`)!;
    const identifier = input.getCharacteristic(Characteristic.Identifier).value!;
    expect(identifier).toBe(music.id);

    await television.getCharacteristic(Characteristic.ActiveIdentifier).handleSetRequest(identifier);

    expect(platform.activateActivity).toHaveBeenCalledExactlyOnceWith(music);
    expect(television.getCharacteristic(Characteristic.Active).value).toBe(Characteristic.Active.ACTIVE);
  });

  it('unlinks only obsolete activity inputs and only after a reliable catalog', () => {
    const platform = makePlatform() as unknown as SofaBatonX1SPlatform;
    const accessory = new Accessory('TV', uuid.generate('restored-tv'));
    const tv = accessory as unknown as PlatformAccessory;
    new X1STelevisionAccessory(platform, tv, [movies, music]);
    const service = accessory.getService(Service.Television)!;
    const obsolete = accessory.getServiceById(Service.InputSource, 'activity-1')!;
    const retained = accessory.getServiceById(Service.InputSource, 'activity-2')!;
    const other = accessory.addService(Service.InputSource, 'Other', 'other');
    service.addLinkedService(other);
    new X1STelevisionAccessory(platform, tv, [music], false);
    expect(service.linkedServices).toContain(obsolete);
    new X1STelevisionAccessory(platform, tv, [music]);
    expect(accessory.services).not.toContain(obsolete);
    expect(service.linkedServices).not.toContain(obsolete);
    expect(service.linkedServices).toContain(other);
    expect(service.linkedServices).toContain(retained);
    expect(service.getCharacteristic(Characteristic.ActiveIdentifier).value).toBe(music.id);
  });
});
