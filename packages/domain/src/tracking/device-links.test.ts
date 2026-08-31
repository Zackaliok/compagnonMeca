import { describe, expect, it } from 'vitest';

import {
  describeDeviceLink,
  findLinkByAddress,
  linksForVehicle,
  mergeDevices,
  newDeviceLink,
  shouldTrackDevice,
  toggleLinkedVehicle,
  withoutVehicle,
} from './device-links';
import { makeLink, makeVehicle } from './test-fixtures';

const moto = makeVehicle({ id: 'vehicle-1', model: 'SV650S' });
const autre = makeVehicle({ id: 'vehicle-2', make: 'Yamaha', model: 'MT-07' });
const fleet = [moto, autre];

describe('mergeDevices', () => {
  it('shows a paired device the app has never been told about', () => {
    const entries = mergeDevices({
      links: [],
      discovered: [{ address: '11:22:33:44:55:66', name: 'Clio' }],
      vehicles: fleet,
    });

    expect(entries.length).toBe(1);
    expect(entries[0]?.link).toBe(null);
    expect(entries[0]?.name).toBe('Clio');
  });

  it('recognizes a known device whatever case the system reports it in', () => {
    const entries = mergeDevices({
      links: [makeLink()],
      discovered: [{ address: 'aa:bb:cc:dd:ee:ff', name: 'PACKTALK' }],
      connectedAddresses: ['aa:bb:cc:dd:ee:ff'],
      vehicles: fleet,
    });

    expect(entries.length).toBe(1);
    expect(entries[0]?.link?.id).toBe('link-1');
    expect(entries[0]?.connected).toBe(true);
  });

  it('keeps the name the user wrote over the one the device announces', () => {
    const entries = mergeDevices({
      links: [makeLink({ name: 'Intercom moto' })],
      discovered: [{ address: 'AA:BB:CC:DD:EE:FF', name: 'MY CAR' }],
      vehicles: fleet,
    });

    expect(entries[0]?.name).toBe('Intercom moto');
  });

  it('puts what is connected first, then what is linked', () => {
    const entries = mergeDevices({
      links: [
        makeLink({ id: 'link-1', address: 'AA:AA', name: 'Lié', vehicleIds: ['vehicle-1'] }),
        makeLink({ id: 'link-2', address: 'BB:BB', name: 'Connecté', vehicleIds: [] }),
      ],
      discovered: [{ address: 'CC:CC', name: 'Inconnu' }],
      connectedAddresses: ['BB:BB'],
      vehicles: fleet,
    });

    expect(entries.map((entry) => entry.name)).toEqual(['Connecté', 'Lié', 'Inconnu']);
  });

  it('drops a vehicle that no longer exists from what a device names', () => {
    const entries = mergeDevices({
      links: [makeLink({ vehicleIds: ['vehicle-1', 'vehicle-gone'] })],
      vehicles: fleet,
    });

    expect(entries[0]?.vehicles.map((v) => v.id)).toEqual(['vehicle-1']);
  });
});

describe('newDeviceLink', () => {
  it('normalizes the address and tracks by default', () => {
    const link = newDeviceLink({ address: 'aa:bb:cc:dd:ee:ff', name: 'Clio' }, ['vehicle-1']);

    expect(link.address).toBe('AA:BB:CC:DD:EE:FF');
    expect(link.autoTrack).toBe(true);
    expect(link.vehicleIds).toEqual(['vehicle-1']);
  });
});

describe('toggleLinkedVehicle', () => {
  it('adds a vehicle at the end, keeping the order the user built', () => {
    const link = makeLink({ vehicleIds: ['vehicle-1'] });
    expect(toggleLinkedVehicle(link, 'vehicle-2').vehicleIds).toEqual(['vehicle-1', 'vehicle-2']);
  });

  it('removes a vehicle already linked', () => {
    const link = makeLink({ vehicleIds: ['vehicle-1', 'vehicle-2'] });
    expect(toggleLinkedVehicle(link, 'vehicle-1').vehicleIds).toEqual(['vehicle-2']);
  });

  it('never sends back the id or the timestamps', () => {
    const next = toggleLinkedVehicle(makeLink(), 'vehicle-2');
    expect('id' in next).toBe(false);
    expect('createdAt' in next).toBe(false);
  });
});

describe('withoutVehicle', () => {
  it('drops a deleted vehicle from a link that named several', () => {
    const link = makeLink({ vehicleIds: ['vehicle-1', 'vehicle-2'] });
    expect(withoutVehicle(link, 'vehicle-2')?.vehicleIds).toEqual(['vehicle-1']);
  });

  it('asks for the link to go when it named nothing else', () => {
    expect(withoutVehicle(makeLink({ vehicleIds: ['vehicle-1'] }), 'vehicle-1')).toBe(null);
  });

  it('leaves a link that never named it alone', () => {
    const link = makeLink({ vehicleIds: ['vehicle-1'] });
    expect(withoutVehicle(link, 'vehicle-2')?.vehicleIds).toEqual(['vehicle-1']);
  });
});

describe('linksForVehicle / findLinkByAddress', () => {
  const links = [
    makeLink({ id: 'link-1', address: 'AA:AA', vehicleIds: ['vehicle-1'] }),
    makeLink({ id: 'link-2', address: 'BB:BB', vehicleIds: ['vehicle-1', 'vehicle-2'] }),
  ];

  it('finds every device that can name a vehicle', () => {
    expect(linksForVehicle(links, 'vehicle-2').map((link) => link.id)).toEqual(['link-2']);
  });

  it('finds a device by the address the system reports', () => {
    expect(findLinkByAddress(links, 'bb:bb')?.id).toBe('link-2');
    expect(findLinkByAddress(links, 'ZZ:ZZ')).toBe(null);
  });
});

describe('describeDeviceLink', () => {
  it('names the single vehicle a device stands for', () => {
    expect(describeDeviceLink(makeLink({ vehicleIds: ['vehicle-1'] }), fleet)).toBe(
      'Suzuki SV650S',
    );
  });

  it('spells the choice out for a device that stands for several', () => {
    expect(describeDeviceLink(makeLink({ vehicleIds: ['vehicle-1', 'vehicle-2'] }), fleet)).toBe(
      'Suzuki SV650S ou Yamaha MT-07',
    );
  });

  it('says so when there is nothing behind the device', () => {
    expect(describeDeviceLink(null, fleet)).toBe('Appareil non lié');
    expect(describeDeviceLink(makeLink({ vehicleIds: [] }), fleet)).toBe('Aucun véhicule lié');
  });
});

describe('shouldTrackDevice', () => {
  it('measures nothing for a device the app was never told about', () => {
    expect(shouldTrackDevice(null)).toBe(false);
  });

  it('measures nothing for a device switched off, or naming no vehicle', () => {
    expect(shouldTrackDevice(makeLink({ autoTrack: false }))).toBe(false);
    expect(shouldTrackDevice(makeLink({ vehicleIds: [] }))).toBe(false);
  });

  it('measures for a linked device', () => {
    expect(shouldTrackDevice(makeLink())).toBe(true);
  });
});
