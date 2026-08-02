import { healthStatusLabels, type HealthStatus } from '@compagnon-meca/domain';

/**
 * The score as a filled ring — a `conic-gradient` behind a punched-out
 * disc, exactly as the maquette draws it. The arc is the score and its
 * color is the status, so the ring says "how much is waiting" and "how
 * badly" at a glance, without a legend.
 */
const arcColors: Record<HealthStatus, string> = {
  good: 'var(--cm-success)',
  attention: 'var(--cm-warning)',
  urgent: 'var(--cm-danger)',
};

export function ScoreDial({
  score,
  status,
  size = 66,
  thickness = 7,
  showTotal = false,
  className = '',
}: {
  score: number;
  status: HealthStatus;
  /** Outer diameter in pixels. */
  size?: number;
  /** Width of the ring itself. */
  thickness?: number;
  /** Adds the `/100` under the figure — only the big dial has room. */
  showTotal?: boolean;
  className?: string;
}) {
  return (
    <div
      role="meter"
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Score d'entretien : ${score} sur 100 — ${healthStatusLabels[status]}`}
      className={`relative flex-none rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${arcColors[status]} 0 ${score}%, var(--cm-line) ${score}% 100%)`,
      }}
    >
      <div
        className="absolute flex flex-col items-center justify-center rounded-full bg-surface"
        style={{ inset: thickness }}
      >
        <span
          className="font-display font-bold text-foreground"
          style={{ fontSize: Math.round(size * 0.3), lineHeight: 1 }}
        >
          {score}
        </span>
        {showTotal && (
          <span className="mt-1.5 font-mono text-[10px] leading-none tracking-[0.12em] text-foreground-subtle">
            /100
          </span>
        )}
      </div>
    </div>
  );
}
