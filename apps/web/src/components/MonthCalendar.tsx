'use client';

import {
  addMonthsToKey,
  daysInMonth,
  formatMonth,
  leadingBlankDays,
  monthKey,
  type CalendarEntry,
} from '@compagnon-meca/domain';
import { useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import { statusStyles } from '@/lib/maintenance-presentation';

/**
 * The month, as a grid: what happened, what is waiting, and where today
 * sits between the two.
 *
 * A cell shows the first entretien of its day and counts the rest — a
 * seven-column grid has room for one line of text and nothing more, and
 * the list beside it is where the detail lives. The colour is the worst
 * status of the day, because a day holding one late entretien and two
 * done ones is a late day.
 */
const WEEKDAYS = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'];

/** Worst first: the colour a day takes when it holds several entretiens. */
const severity: CalendarEntry['status'][] = ['overdue', 'due-soon', 'upcoming', 'done'];

export function MonthCalendar({
  entries,
  today,
}: {
  entries: readonly CalendarEntry[];
  today: string;
}) {
  const [month, setMonth] = useState(() => monthKey(today));

  const byDay = new Map<string, CalendarEntry[]>();
  for (const entry of entries) {
    if (!entry.date.startsWith(month)) continue;
    byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry]);
  }

  const blanks = leadingBlankDays(month);
  const days = daysInMonth(month);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold leading-none tracking-tight first-letter:uppercase">
          {formatMonth(month)}
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMonth(addMonthsToKey(month, -1))}
            aria-label="Mois précédent"
            className="grid h-9 w-9 place-items-center rounded-md bg-surface-muted text-foreground transition-colors hover:text-accent"
          >
            <Icon name="back" size={14} />
          </button>
          <button
            type="button"
            onClick={() => setMonth(addMonthsToKey(month, 1))}
            aria-label="Mois suivant"
            className="grid h-9 w-9 place-items-center rounded-md bg-surface-muted text-foreground transition-colors hover:text-accent"
          >
            <Icon name="chevron" size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="text-center font-mono text-[10px] font-semibold leading-none tracking-[0.1em] text-foreground-subtle"
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: blanks }, (_, index) => (
          <div key={`blank-${index}`} className="h-[74px]" />
        ))}

        {Array.from({ length: days }, (_, index) => {
          const day = `${month}-${String(index + 1).padStart(2, '0')}`;
          const dayEntries = byDay.get(day) ?? [];
          const status = severity.find((candidate) =>
            dayEntries.some((entry) => entry.status === candidate),
          );
          const isToday = day === today;

          return (
            <div
              key={day}
              title={dayEntries.map((entry) => entry.title).join('\n') || undefined}
              className={`flex h-[74px] flex-col gap-1.5 rounded-lg p-2.5 ${
                isToday
                  ? 'bg-accent'
                  : status
                    ? 'border border-line bg-surface-muted'
                    : 'border border-line'
              }`}
            >
              <span
                className={`font-mono text-[12.5px] leading-none ${
                  isToday
                    ? 'font-bold text-on-accent'
                    : status
                      ? 'font-bold text-foreground'
                      : 'text-foreground-subtle'
                }`}
              >
                {index + 1}
              </span>

              {dayEntries[0] && (
                <span
                  className={`line-clamp-2 font-mono text-[9.5px] font-semibold leading-tight ${
                    isToday ? 'text-on-accent' : statusStyles[dayEntries[0].status].text
                  }`}
                >
                  {dayEntries[0].title}
                  {dayEntries.length > 1 ? ` +${dayEntries.length - 1}` : ''}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4 pt-1">
        {(['overdue', 'due-soon', 'upcoming', 'done'] as const).map((status) => (
          <span key={status} className="flex items-center gap-2">
            <span
              aria-hidden
              className={`h-[7px] w-[7px] rounded-full ${statusStyles[status].fill}`}
            />
            <span className="font-mono text-[11px] leading-none text-foreground-subtle">
              {statusStyles[status].label.toLowerCase()}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
