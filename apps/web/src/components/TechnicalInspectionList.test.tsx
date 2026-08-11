import type { Attachment, InspectionDefect, TechnicalInspection } from '@compagnon-meca/domain';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test-utils';

import { TechnicalInspectionList } from './TechnicalInspectionList';

function inspection(overrides: Partial<TechnicalInspection>): TechnicalInspection {
  return {
    id: 'id',
    vehicleId: 'vehicle-1',
    date: '2026-03-12',
    kind: 'periodic',
    result: 'pass',
    mileage: 62480,
    defects: [],
    attachments: [],
    createdAt: '2026-03-12T10:00:00.000Z',
    updatedAt: '2026-03-12T10:00:00.000Z',
    ...overrides,
  };
}

function defect(overrides: Partial<InspectionDefect>): InspectionDefect {
  return {
    id: 'defect-1',
    category: 'braking',
    severity: 'major',
    label: 'Frein de service : efficacité insuffisante',
    repaired: false,
    ...overrides,
  };
}

describe('TechnicalInspectionList', () => {
  it('shows an empty state when nothing has been recorded', () => {
    render(<TechnicalInspectionList vehicleId="vehicle-1" inspections={[]} onDelete={vi.fn()} />);

    expect(
      screen.getByText('Aucun contrôle technique enregistré pour ce véhicule.'),
    ).toBeInTheDocument();
  });

  it('lists the contrôles most recent first', () => {
    render(
      <TechnicalInspectionList
        vehicleId="vehicle-1"
        inspections={[
          inspection({ id: 'a', date: '2023-03-08' }),
          inspection({ id: 'b', date: '2026-03-12', kind: 'counter-visit' }),
        ]}
        onDelete={vi.fn()}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Contre-visite');
    expect(items[1]).toHaveTextContent('Visite périodique');
  });

  it('spells out each défaillance under the fonction it belongs to', () => {
    render(
      <TechnicalInspectionList
        vehicleId="vehicle-1"
        inspections={[
          inspection({
            result: 'major-failure',
            counterVisitBefore: '2026-05-12',
            defects: [
              defect({ id: 'd1', code: '1.2.1.a.1' }),
              defect({
                id: 'd2',
                category: 'lighting',
                severity: 'minor',
                label: 'Feu de position arrière défaillant',
              }),
            ],
          }),
        ]}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('Freinage')).toBeInTheDocument();
    expect(screen.getByText('Éclairage et signalisation')).toBeInTheDocument();
    expect(screen.getByText(/Frein de service : efficacité insuffisante/)).toBeInTheDocument();
    expect(screen.getByText(/1\.2\.1\.a\.1/)).toBeInTheDocument();
    expect(screen.getByText('2 défaillances relevées')).toBeInTheDocument();
  });

  it('marks a défaillance already repaired, rather than hiding it', () => {
    render(
      <TechnicalInspectionList
        vehicleId="vehicle-1"
        inspections={[
          inspection({ result: 'major-failure', defects: [defect({ repaired: true })] }),
        ]}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText(/Frein de service/)).toBeInTheDocument();
    expect(screen.getByText('Réparée')).toBeInTheDocument();
  });

  it('surfaces the procès-verbal only on the contrôle that carries one', () => {
    const report: Attachment = {
      id: 'attachment-1',
      uri: 'uri-1',
      kind: 'inspection-report',
      fileName: 'pv-2026.pdf',
      createdAt: '2026-03-12T10:00:00.000Z',
    };

    renderWithProviders(
      <TechnicalInspectionList
        vehicleId="vehicle-1"
        inspections={[
          inspection({ id: 'a', date: '2026-03-12', attachments: [report] }),
          inspection({ id: 'b', date: '2023-03-08' }),
        ]}
        onDelete={vi.fn()}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(/Procès-verbal/);
    expect(items[1]).not.toHaveTextContent(/Procès-verbal/);
  });
});
