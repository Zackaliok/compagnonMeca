import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName = 'home' | 'garage' | 'agenda' | 'profile' | 'bell' | 'chevron' | 'plus';

/**
 * The handful of line icons the maquette uses, at its stroke weight.
 * Small enough to keep here rather than pull in an icon package whose
 * shapes would not match the drawing.
 */
export function Icon({ name, size = 21, color }: { name: IconName; size?: number; color: string }) {
  const stroke = { stroke: color, strokeWidth: 2, fill: 'none' as const };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <Path d="M4 10.5 12 4l8 6.5V20H4z" {...stroke} strokeLinejoin="round" />}

      {name === 'garage' && (
        <>
          <Rect x="3" y="10" width="18" height="7" rx="2.5" {...stroke} />
          <Path d="M6 10l2-4h8l2 4" {...stroke} strokeLinejoin="round" />
          <Circle cx="7.5" cy="17.5" r="1.6" {...stroke} />
          <Circle cx="16.5" cy="17.5" r="1.6" {...stroke} />
        </>
      )}

      {name === 'agenda' && (
        <>
          <Rect x="3.5" y="5" width="17" height="15" rx="3" {...stroke} />
          <Path d="M3.5 10h17M8 3v4M16 3v4" {...stroke} strokeLinecap="round" />
        </>
      )}

      {name === 'profile' && (
        <>
          <Circle cx="12" cy="8.5" r="3.8" {...stroke} />
          <Path d="M5 20c1.2-3.6 3.9-5.4 7-5.4s5.8 1.8 7 5.4" {...stroke} strokeLinecap="round" />
        </>
      )}

      {name === 'bell' && (
        <>
          <Path
            d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13 6 9Z"
            {...stroke}
            strokeLinejoin="round"
          />
          <Path d="M10 18a2 2 0 0 0 4 0" {...stroke} strokeLinecap="round" />
        </>
      )}

      {name === 'chevron' && (
        <Path d="M9 5l7 7-7 7" {...stroke} strokeLinecap="round" strokeLinejoin="round" />
      )}

      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...stroke} strokeLinecap="round" />}
    </Svg>
  );
}
