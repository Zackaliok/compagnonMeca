import type { MaintenanceRecord, Vehicle } from '@compagnon-meca/domain';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/test-utils';

import { OdometerDialog } from './OdometerDialog';

beforeAll(() => {
  // jsdom 25 ne connaît pas encore <dialog> ; le composant l'ouvre lui-même
  // au montage, et sans ces deux méthodes il ne se monte pas du tout.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
});

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

function makeVehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'v1',
    type: 'motorcycle',
    make: 'Suzuki',
    model: 'SV650S',
    currentMileage: 36000,
    disabledRuleKeys: [],
    createdAt: daysAgo(400),
    updatedAt: daysAgo(30),
    ...overrides,
  };
}

function makeRecord(overrides: Partial<MaintenanceRecord> = {}): MaintenanceRecord {
  return {
    id: 'r1',
    vehicleId: 'v1',
    date: daysAgo(210).slice(0, 10),
    mileageAtService: 30000,
    title: 'Vidange',
    attachments: [],
    createdAt: daysAgo(210),
    updatedAt: daysAgo(210),
    ...overrides,
  };
}

describe('OdometerDialog', () => {
  it('opens prefilled with what the fiche already says', () => {
    renderWithProviders(<OdometerDialog vehicle={makeVehicle()} records={[]} onClose={vi.fn()} />);

    expect(screen.getByLabelText('Kilométrage relevé')).toHaveValue(36000);
  });

  it('adds the quick steps to the field, sized for the vehicle', async () => {
    renderWithProviders(<OdometerDialog vehicle={makeVehicle()} records={[]} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: '+200' }));

    expect(screen.getByLabelText('Kilométrage relevé')).toHaveValue(36200);
  });

  it('refuses a reading below what an entretien already saw', async () => {
    renderWithProviders(
      <OdometerDialog
        vehicle={makeVehicle({ currentMileage: 30000, updatedAt: daysAgo(210) })}
        records={[makeRecord({ mileageAtService: 33500, date: daysAgo(60).slice(0, 10) })]}
        onClose={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Kilométrage relevé');
    await userEvent.clear(input);
    await userEvent.type(input, '31000');

    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    expect(screen.getByText(/relève déjà/)).toBeInTheDocument();
  });

  it('offers the estimate as a one-tap answer when history backs it', async () => {
    renderWithProviders(
      <OdometerDialog vehicle={makeVehicle()} records={[makeRecord()]} onClose={vi.fn()} />,
    );

    // 6 000 km en 180 jours, poursuivis sur les 30 jours depuis la fiche.
    const estimate = screen.getByRole('button', { name: /≈/ });
    await userEvent.click(estimate);

    expect(screen.getByLabelText('Kilométrage relevé')).toHaveValue(37000);
  });

  it('offers no estimate when nothing but a per-type average backs it', () => {
    renderWithProviders(<OdometerDialog vehicle={makeVehicle()} records={[]} onClose={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /≈/ })).not.toBeInTheDocument();
  });
});
