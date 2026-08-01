import type { CalendarEntry, MaintenanceReminder, Vehicle } from '@compagnon-meca/domain';
import { buildCalendar } from '@compagnon-meca/domain';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test-utils';

import { MaintenanceEntryCard } from './MaintenanceEntryCard';

const today = '2026-08-01';

const vehicle: Vehicle = {
  id: 'vehicle-1',
  type: 'motorcycle',
  make: 'Suzuki',
  model: 'SV650S',
  currentMileage: 32000,
  disabledRuleKeys: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function reminder(overrides: Partial<MaintenanceReminder> = {}): MaintenanceReminder {
  return {
    id: 'reminder-1',
    vehicleId: 'vehicle-1',
    kind: 'milestone',
    status: 'pending',
    title: 'Vidange + filtre à huile',
    dueDate: '2026-08-10',
    postponedCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function entryFor(overrides: Partial<MaintenanceReminder> = {}): CalendarEntry {
  const [entry] = buildCalendar({ records: [], reminders: [reminder(overrides)], today });
  if (!entry) throw new Error('no entry built');
  return entry;
}

describe('MaintenanceEntryCard', () => {
  it('offers both ways of validating an entretien to come', () => {
    renderWithProviders(<MaintenanceEntryCard entry={entryFor()} vehicle={vehicle} />);

    expect(screen.getByRole('button', { name: "C'est fait" })).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Enregistrer…' })).toHaveAttribute(
      'href',
      expect.stringContaining('/vehicles/vehicle-1/maintenance/new'),
    );
  });

  it('prefills the record form with the intervention and the rappel it validates', () => {
    renderWithProviders(<MaintenanceEntryCard entry={entryFor()} vehicle={vehicle} />);

    const href = screen.getByRole('link', { name: 'Enregistrer…' }).getAttribute('href') ?? '';
    const query = new URL(href, 'https://example.test').searchParams;
    expect(query.get('intervention')).toBe('Vidange + filtre à huile');
    expect(query.get('rappel')).toBe('reminder-1');
  });

  it('lets a suggested jalon be dismissed, but a planned entretien be deleted', () => {
    const { unmount } = renderWithProviders(
      <MaintenanceEntryCard entry={entryFor()} vehicle={vehicle} />,
    );
    expect(screen.getByRole('button', { name: 'Ignorer' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Supprimer' })).not.toBeInTheDocument();
    unmount();

    renderWithProviders(
      <MaintenanceEntryCard entry={entryFor({ kind: 'scheduled' })} vehicle={vehicle} />,
    );
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ignorer' })).not.toBeInTheDocument();
  });

  it('says a jalon is late, and how long it has been asking', () => {
    renderWithProviders(
      <MaintenanceEntryCard
        entry={entryFor({ dueDate: '2026-08-05', postponedCount: 3 })}
        vehicle={vehicle}
      />,
    );

    expect(screen.getByText('En retard')).toBeInTheDocument();
    expect(screen.getByText(/reporté 3 fois depuis le 15 juillet 2026/)).toBeInTheDocument();
  });

  it('does not offer to validate a past entretien', () => {
    const [entry] = buildCalendar({
      records: [
        {
          id: 'record-1',
          vehicleId: 'vehicle-1',
          date: '2026-06-01',
          mileageAtService: 30000,
          title: 'Vidange',
          attachments: [],
          createdAt: '2026-06-01T00:00:00.000Z',
          updatedAt: '2026-06-01T00:00:00.000Z',
        },
      ],
      reminders: [],
      today,
    });

    renderWithProviders(<MaintenanceEntryCard entry={entry!} vehicle={vehicle} />);

    expect(screen.getByText('Fait')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: "C'est fait" })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Modifier' })).toBeInTheDocument();
  });
});
