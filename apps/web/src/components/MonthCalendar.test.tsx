import { buildCalendar, type CalendarEntry } from '@compagnon-meca/domain';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { MonthCalendar } from './MonthCalendar';

const today = '2026-08-12';

function entriesFor(dates: { date: string; title: string; kind?: 'record' }[]): CalendarEntry[] {
  return buildCalendar({
    records: dates
      .filter((item) => item.kind === 'record')
      .map((item, index) => ({
        id: `record-${index}`,
        vehicleId: 'vehicle-1',
        date: item.date,
        mileageAtService: 1000,
        title: item.title,
        attachments: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      })),
    reminders: dates
      .filter((item) => item.kind !== 'record')
      .map((item, index) => ({
        id: `reminder-${index}`,
        vehicleId: 'vehicle-1',
        kind: 'scheduled' as const,
        status: 'pending' as const,
        title: item.title,
        dueDate: item.date,
        postponedCount: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      })),
    today,
  });
}

/** The cell holding a given day number, found by its own text. */
function cellFor(day: number): HTMLElement {
  const number = screen.getAllByText(String(day)).find((node) => node.tagName === 'SPAN');
  if (!number?.parentElement) throw new Error(`no cell for day ${day}`);
  return number.parentElement;
}

describe('MonthCalendar', () => {
  it('opens on the month of the day being looked at, with its full run of days', () => {
    render(<MonthCalendar entries={[]} today={today} />);

    expect(screen.getByRole('heading', { name: /août 2026/i })).toBeInTheDocument();
    // August 2026 has 31 days; day 31 exists, day 32 does not.
    expect(screen.getAllByText('31')).not.toHaveLength(0);
    expect(screen.queryByText('32')).not.toBeInTheDocument();
  });

  it('puts each entretien on its own day, and counts the ones sharing it', () => {
    render(
      <MonthCalendar
        entries={entriesFor([
          { date: '2026-08-18', title: 'Contrôle technique' },
          { date: '2026-08-24', title: 'Filtre à air' },
          { date: '2026-08-24', title: 'Bougies' },
        ])}
        today={today}
      />,
    );

    expect(within(cellFor(18)).getByText(/Contrôle technique/)).toBeInTheDocument();
    // Two on the same day: the first one shows, the other is a count.
    expect(within(cellFor(24)).getByText(/\+1/)).toBeInTheDocument();
    // A day with nothing on it carries its number and nothing else.
    expect(cellFor(20).children).toHaveLength(1);
  });

  it('moves between months, and leaves the entretiens of the month behind', async () => {
    render(
      <MonthCalendar
        entries={entriesFor([{ date: '2026-08-18', title: 'Contrôle technique' }])}
        today={today}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }));

    expect(screen.getByRole('heading', { name: /septembre 2026/i })).toBeInTheDocument();
    expect(screen.queryByText(/Contrôle technique/)).not.toBeInTheDocument();
    // September has 30 days, so the grid has to shrink with the month.
    expect(screen.queryByText('31')).not.toBeInTheDocument();
  });
});
