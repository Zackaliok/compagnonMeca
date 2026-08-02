import type { VehicleType } from '@compagnon-meca/domain';
import type { CSSProperties, ReactNode } from 'react';

/**
 * The stand-in a vehicle wears until it has a photo: a flat silhouette,
 * built the way the maquette builds it — positioned blocks and border
 * radii rather than an SVG, with the accent picking out the one part that
 * says which vehicle it is (the tank, the windscreen, the saddle).
 *
 * Everything is laid out on a fixed 380 × 182 stage and scaled to the
 * asked-for width, so the same drawing serves a 92px row and a 380px
 * hero without a second set of numbers.
 */
const STAGE_WIDTH = 380;
const STAGE_HEIGHT = 182;

const body: CSSProperties = { position: 'absolute', background: 'currentColor' };
const accent: CSSProperties = { position: 'absolute', background: 'var(--cm-accent)' };

/** A wheel: a ring of the body color, optionally filled to hide what passes behind it. */
function wheel(x: { left: number } | { right: number }, size: number, filled = false) {
  return {
    position: 'absolute' as const,
    ...x,
    bottom: 16,
    width: size,
    height: size,
    borderRadius: '50%',
    border: '12px solid currentColor',
    background: filled ? 'var(--cm-surface-muted)' : undefined,
  };
}

/** The soft ellipse the vehicle sits on. */
function ground(width: number) {
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 0,
        transform: 'translateX(-50%)',
        width,
        height: 18,
        borderRadius: '50%',
        background: 'var(--cm-foreground)',
        opacity: 0.12,
      }}
    />
  );
}

/** A frame tube: a bar of `length`, drawn from (left, bottom) towards `angle`. */
function tube(left: number, bottom: number, length: number, angle: number) {
  return {
    position: 'absolute' as const,
    left,
    bottom,
    width: length,
    height: 9,
    borderRadius: 5,
    background: 'currentColor',
    transform: `rotate(${angle}deg)`,
    transformOrigin: 'left center',
  };
}

const silhouettes: Record<VehicleType, ReactNode> = {
  motorcycle: (
    <>
      <div style={wheel({ left: 8 }, 118)} />
      <div style={wheel({ right: 8 }, 118)} />
      <div
        style={{
          ...body,
          left: 78,
          bottom: 96,
          width: 228,
          height: 35,
          borderRadius: 20,
          transform: 'rotate(-6deg)',
        }}
      />
      <div
        style={{
          ...accent,
          left: 54,
          bottom: 118,
          width: 87,
          height: 46,
          borderRadius: '26px 8px 8px 26px',
          transform: 'rotate(-15deg)',
        }}
      />
      {ground(286)}
    </>
  ),
  car: (
    <>
      <div style={{ ...body, left: 0, bottom: 40, width: 380, height: 73, borderRadius: 30 }} />
      <div
        style={{
          ...body,
          left: 87,
          bottom: 108,
          width: 190,
          height: 57,
          clipPath: 'polygon(16% 0,84% 0,100% 100%,0 100%)',
        }}
      />
      <div
        style={{
          ...accent,
          left: 120,
          bottom: 117,
          width: 60,
          height: 37,
          clipPath: 'polygon(18% 0,100% 0,100% 100%,0 100%)',
        }}
      />
      <div style={wheel({ left: 54 }, 82, true)} />
      <div style={wheel({ right: 54 }, 82, true)} />
      {ground(312)}
    </>
  ),
  bicycle: (
    <>
      <div style={{ ...wheel({ left: 8 }, 118), borderWidth: 8 }} />
      <div style={{ ...wheel({ right: 8 }, 118), borderWidth: 8 }} />
      {/* Rear triangle, then down tube and fork up to the bars. */}
      <div style={tube(67, 71, 123, 0)} />
      <div style={tube(190, 71, 133, -34)} />
      <div style={tube(190, 71, 85, -118)} />
      <div style={tube(150, 146, 150, 0)} />
      <div style={tube(313, 71, 76, -100)} />
      <div style={{ ...accent, left: 128, bottom: 150, width: 46, height: 12, borderRadius: 6 }} />
      <div style={{ ...accent, left: 282, bottom: 150, width: 44, height: 10, borderRadius: 5 }} />
      {ground(300)}
    </>
  ),
  other: (
    <>
      <div
        style={{
          position: 'absolute',
          left: 60,
          bottom: 30,
          width: 260,
          height: 122,
          borderRadius: 28,
          border: '12px solid currentColor',
        }}
      />
      <div
        style={{
          ...accent,
          left: 165,
          bottom: 70,
          width: 50,
          height: 50,
          borderRadius: 10,
          transform: 'rotate(45deg)',
        }}
      />
      {ground(280)}
    </>
  ),
};

/**
 * The same idea shrunk to a list row: at 30px a silhouette is mush, so
 * each type keeps only its outline — a wheel, a body, a frame, a crate.
 */
const glyphs: Record<VehicleType, string> = {
  motorcycle: 'h-[13px] w-[13px] rounded-full border-[2.4px]',
  car: 'h-[9px] w-[15px] rounded-sm border-[2.4px]',
  bicycle: 'h-[13px] w-[13px] rounded-full border-[1.8px]',
  other: 'h-[11px] w-[11px] rotate-45 rounded-[3px] border-[2.4px]',
};

export function VehicleGlyph({ type, className = '' }: { type: VehicleType; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid h-[30px] w-[30px] flex-none place-items-center rounded-md bg-surface-muted ${className}`}
    >
      <span className={`border-accent ${glyphs[type]}`} />
    </span>
  );
}

export function VehicleSilhouette({
  type,
  width = 210,
  className = '',
}: {
  type: VehicleType;
  width?: number;
  className?: string;
}) {
  const scale = width / STAGE_WIDTH;

  return (
    <div
      aria-hidden
      className={`relative flex-none text-foreground ${className}`}
      style={{ width, height: STAGE_HEIGHT * scale, opacity: 0.92 }}
    >
      <div
        className="absolute left-0 top-0"
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {silhouettes[type]}
      </div>
    </div>
  );
}
