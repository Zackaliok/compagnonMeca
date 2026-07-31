import type { Attachment, MaintenanceRecord } from '@compagnon-meca/domain';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test-utils';

import { MaintenanceList } from './MaintenanceList';

function record(overrides: Partial<MaintenanceRecord>): MaintenanceRecord {
  return {
    id: 'id',
    vehicleId: 'vehicle-1',
    date: '2026-01-01',
    mileageAtService: 1000,
    title: 'Entretien',
    attachments: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('MaintenanceList', () => {
  it('shows an empty state when there are no records', () => {
    render(<MaintenanceList vehicleId="vehicle-1" records={[]} onDelete={vi.fn()} />);
    expect(screen.getByText('Aucun entretien enregistré pour ce véhicule.')).toBeInTheDocument();
  });

  it('renders records with the most recent first', () => {
    const records = [
      record({ id: 'a', title: 'Vidange', date: '2026-01-01' }),
      record({ id: 'b', title: 'Plaquettes', date: '2026-06-01' }),
    ];
    render(<MaintenanceList vehicleId="vehicle-1" records={records} onDelete={vi.fn()} />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Plaquettes');
    expect(items[1]).toHaveTextContent('Vidange');
  });

  it('formats mileage and cost', () => {
    render(
      <MaintenanceList
        vehicleId="vehicle-1"
        records={[record({ mileageAtService: 31500, cost: 89.9 })]}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/31 500 km/)).toBeInTheDocument();
    expect(screen.getByText(/89,90/)).toBeInTheDocument();
  });

  it('surfaces the invoice only on the record that has one', () => {
    const invoice: Attachment = {
      id: 'attachment-1',
      uri: 'uri-1',
      kind: 'invoice',
      fileName: 'facture-garage.pdf',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const records = [
      record({ id: 'a', title: 'Vidange', attachments: [invoice] }),
      record({ id: 'b', title: 'Plaquettes' }),
    ];

    renderWithProviders(
      <MaintenanceList vehicleId="vehicle-1" records={records} onDelete={vi.fn()} />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items.find((item) => item.textContent?.includes('Vidange'))).toHaveTextContent(
      /Facture/,
    );
    expect(items.find((item) => item.textContent?.includes('Plaquettes'))).not.toHaveTextContent(
      /Facture/,
    );
  });
});
