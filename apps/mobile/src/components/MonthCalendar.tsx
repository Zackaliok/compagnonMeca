import type { CalendarEntry } from '@compagnon-meca/domain';
import {
  addMonthsToKey,
  daysInMonth,
  formatMonth,
  leadingBlankDays,
  monthKey,
} from '@compagnon-meca/domain';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../theme/useThemeColors';

import { Icon } from './ui/Icon';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Worst status wins the day's dot: one red dot beats three green ones. */
const SEVERITY: Record<CalendarEntry['status'], number> = {
  done: 0,
  upcoming: 1,
  'due-soon': 2,
  overdue: 3,
};

const DOT_COLOR: Record<CalendarEntry['status'], string> = {
  done: 'bg-success',
  upcoming: 'bg-foreground-faint',
  'due-soon': 'bg-warning',
  overdue: 'bg-danger',
};

/**
 * The month at a glance: every day carrying an entretien gets a dot in the
 * color of the most urgent one on it, and the selected day is filled.
 */
export function MonthCalendar({
  month,
  onMonthChange,
  entries,
  selected,
  onSelect,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  entries: readonly CalendarEntry[];
  selected: string | null;
  onSelect: (date: string | null) => void;
}) {
  const colors = useThemeColors();

  const byDay = useMemo(() => {
    const map = new Map<number, CalendarEntry['status']>();
    for (const entry of entries) {
      if (monthKey(entry.date) !== month) continue;
      const day = Number(entry.date.slice(8, 10));
      const current = map.get(day);
      if (!current || SEVERITY[entry.status] > SEVERITY[current]) map.set(day, entry.status);
    }
    return map;
  }, [entries, month]);

  const blanks = leadingBlankDays(month);
  const total = daysInMonth(month);

  return (
    <View className="gap-3.5 rounded-2xl border border-line bg-surface px-4 py-4">
      <View className="flex-row items-center justify-between px-1">
        <Pressable
          onPress={() => onMonthChange(addMonthsToKey(month, -1))}
          accessibilityRole="button"
          accessibilityLabel="Mois précédent"
          className="h-8 w-8 items-center justify-center rounded-md bg-surface-raised"
        >
          <View style={{ transform: [{ rotate: '180deg' }] }}>
            <Icon name="chevron" size={14} color={colors.foreground} />
          </View>
        </Pressable>
        <Text className="font-display text-[15px] font-bold capitalize text-foreground">
          {formatMonth(month)}
        </Text>
        <Pressable
          onPress={() => onMonthChange(addMonthsToKey(month, 1))}
          accessibilityRole="button"
          accessibilityLabel="Mois suivant"
          className="h-8 w-8 items-center justify-center rounded-md bg-surface-raised"
        >
          <Icon name="chevron" size={14} color={colors.foreground} />
        </Pressable>
      </View>

      <View className="flex-row">
        {WEEKDAYS.map((day, index) => (
          <Text
            key={`${day}-${index}`}
            className="flex-1 text-center font-mono text-[10px] font-semibold text-foreground-subtle"
          >
            {day}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {Array.from({ length: blanks }, (_, index) => (
          <View key={`blank-${index}`} style={{ width: `${100 / 7}%`, height: 38 }} />
        ))}
        {Array.from({ length: total }, (_, index) => {
          const day = index + 1;
          const date = `${month}-${String(day).padStart(2, '0')}`;
          const status = byDay.get(day);
          const isSelected = selected === date;

          return (
            <Pressable
              key={date}
              onPress={() => onSelect(isSelected ? null : date)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${day} ${formatMonth(month)}${status ? ', entretien prévu' : ''}`}
              style={{ width: `${100 / 7}%`, height: 38 }}
              className="items-center justify-center gap-1"
            >
              <View
                className={`h-8 w-8 items-center justify-center rounded-md ${
                  isSelected ? 'bg-accent' : ''
                }`}
              >
                <Text
                  className={`font-mono text-xs ${
                    isSelected
                      ? 'font-semibold text-on-accent'
                      : status
                        ? 'font-semibold text-foreground'
                        : 'text-foreground-subtle'
                  }`}
                >
                  {day}
                </Text>
              </View>
              <View
                className={`h-1 w-1 rounded-full ${
                  status ? (isSelected ? 'bg-accent' : DOT_COLOR[status]) : ''
                }`}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
