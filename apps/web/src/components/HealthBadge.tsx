'use client';

import { healthStatusLabels, type HealthStatus } from '@compagnon-meca/domain';

import { healthStyles } from '@/lib/maintenance-presentation';

/** À jour / à surveiller / action requise, with the score behind it. */
export function HealthBadge({
  status,
  score,
  className = '',
}: {
  status: HealthStatus;
  score?: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${healthStyles[status].badge} ${className}`}
    >
      <span className={`h-2 w-2 rounded-full ${healthStyles[status].dot}`} aria-hidden />
      {healthStatusLabels[status]}
      {score != null && <span className="opacity-70">{score}/100</span>}
    </span>
  );
}

/** The same score as a bar, for when there is room to show a trend. */
export function HealthBar({ status, score }: { status: HealthStatus; score: number }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
      role="meter"
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Score d'entretien"
    >
      <div
        className={`h-full rounded-full ${healthStyles[status].bar}`}
        style={{ width: `${score}%` }}
      />
    </div>
  );
}
