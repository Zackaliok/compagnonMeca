import type { HealthStatus } from '@compagnon-meca/domain';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useThemeColors } from '../../theme/useThemeColors';

const statusColor: Record<HealthStatus, 'success' | 'warning' | 'danger'> = {
  good: 'success',
  attention: 'warning',
  urgent: 'danger',
};

/**
 * The score as a ring filled to its own value.
 *
 * Drawn with an SVG stroke-dash arc rather than the maquette's
 * `conic-gradient`, which has no React Native equivalent — the arc is the
 * closest primitive, and unlike a conic gradient it also gives us the
 * rounded cap the design uses at 100 %.
 */
export function ScoreRing({
  score,
  status,
  size = 104,
  thickness = 9,
  children,
}: {
  score: number;
  status: HealthStatus;
  size?: number;
  thickness?: number;
  children?: React.ReactNode;
}) {
  const colors = useThemeColors();
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference;

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      {/* -90° so the arc starts at twelve o'clock, like a gauge. */}
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.line}
          strokeWidth={thickness}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors[statusColor[status]]}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/** The ring with the usual `68` over `/100` inside it. */
export function ScoreDial({
  score,
  status,
  size = 104,
}: {
  score: number;
  status: HealthStatus;
  size?: number;
}) {
  return (
    <ScoreRing score={score} status={status} size={size}>
      <Text
        className="font-display font-bold text-foreground"
        style={{ fontSize: size * 0.29, lineHeight: size * 0.32 }}
      >
        {score}
      </Text>
      {size >= 80 && (
        <Text className="mt-1 font-mono text-[9px] tracking-[1.1px] text-foreground-subtle">
          /100
        </Text>
      )}
    </ScoreRing>
  );
}
