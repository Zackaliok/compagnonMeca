import { healthStatusLabels, type HealthStatus } from '@compagnon-meca/domain';
import { Text, View } from 'react-native';

import { healthStyles } from '../lib/maintenance-presentation';

/** À jour / à surveiller / action requise, with the score behind it. */
export function HealthBadge({ status, score }: { status: HealthStatus; score?: number }) {
  return (
    <View className={`self-start rounded-full px-3 py-1 ${healthStyles[status].fill}`}>
      <Text className={`text-sm font-medium ${healthStyles[status].text}`}>
        {healthStatusLabels[status]}
        {score != null ? ` · ${score}/100` : ''}
      </Text>
    </View>
  );
}

/** The same score as a bar, for when there is room to show a trend. */
export function HealthBar({ status, score }: { status: HealthStatus; score: number }) {
  return (
    <View
      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
      accessibilityRole="progressbar"
      accessibilityLabel="Score d'entretien"
      accessibilityValue={{ min: 0, max: 100, now: score }}
    >
      <View
        className={`h-full rounded-full ${healthStyles[status].bar}`}
        style={{ width: `${score}%` }}
      />
    </View>
  );
}
