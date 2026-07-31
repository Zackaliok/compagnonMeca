import { describe, expect, it } from 'vitest';

import { backupFileName, vehicleExportFileName } from './file-names';

const now = new Date('2026-07-31T10:00:00.000Z');

describe('backupFileName', () => {
  it('dates the backup', () => {
    expect(backupFileName(now)).toBe('compagnon-meca-2026-07-31.json');
  });
});

describe('vehicleExportFileName', () => {
  it('names the file after the vehicle', () => {
    expect(vehicleExportFileName({ make: 'Suzuki', model: 'SV650S' }, now)).toBe(
      'carnet-entretien-suzuki-sv650s-2026-07-31.csv',
    );
  });

  it('prefers the nickname, since that is what the user calls it', () => {
    expect(
      vehicleExportFileName({ nickname: 'La bleue', make: 'Suzuki', model: 'SV650S' }, now),
    ).toBe('carnet-entretien-la-bleue-2026-07-31.csv');
  });

  it('folds accents and punctuation, so the name survives any file system', () => {
    expect(vehicleExportFileName({ make: 'Citroën', model: 'C3 (déjà vieille)' }, now)).toBe(
      'carnet-entretien-citroen-c3-deja-vieille-2026-07-31.csv',
    );
  });

  it('falls back rather than producing a nameless file', () => {
    expect(vehicleExportFileName({ nickname: '🏍️', make: 'Suzuki', model: 'SV650S' }, now)).toBe(
      'carnet-entretien-vehicule-2026-07-31.csv',
    );
  });
});
