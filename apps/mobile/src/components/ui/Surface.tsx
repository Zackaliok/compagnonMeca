import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/** The card everything on these screens sits in. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-2xl border border-line bg-surface p-4 ${className}`}>{children}</View>
  );
}

/** The uppercase mono label that opens a section. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text className="font-mono text-[11px] font-semibold uppercase tracking-[1.1px] text-foreground-subtle">
      {children}
    </Text>
  );
}

/** One of the small figure tiles: a number over what it counts. */
export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 gap-1.5 rounded-xl border border-line bg-surface p-3.5">
      <Text className="font-display text-lg font-bold text-foreground">{value}</Text>
      <Text className="font-mono text-[10px] leading-[13px] text-foreground-subtle">{label}</Text>
    </View>
  );
}

/** A label/value line in the grouped list on the vehicle sheet. */
export function DetailRow({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View className="flex-row items-center justify-between bg-surface px-4 py-4">
      <Text className="text-[13px] text-foreground-subtle">{label}</Text>
      <Text className={`text-[13px] font-semibold ${tone ?? 'text-foreground'}`}>{value}</Text>
    </View>
  );
}

/**
 * Wraps `DetailRow`s so the 1px gaps between them read as separators —
 * the maquette's trick of letting the container's own color show through.
 */
export function DetailList({ children }: { children: ReactNode }) {
  return (
    <View className="gap-px overflow-hidden rounded-xl border border-line bg-line">{children}</View>
  );
}
