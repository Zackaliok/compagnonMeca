import type { VehicleType } from '@compagnon-meca/domain';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useThemeColors } from '../../theme/useThemeColors';

/**
 * The stand-in a vehicle gets until it has a photo.
 *
 * The maquette draws these with absolutely-positioned divs; here they are
 * SVG paths, which scale to any card size without four magic offsets per
 * shape. Each one keeps the maquette's move of picking out a single part
 * in the accent color — the tank, the windscreen, the saddle — so the
 * placeholder reads as a drawing rather than a missing image.
 */
export function VehicleSilhouette({
  type,
  width = 200,
  className,
}: {
  type: VehicleType;
  width?: number;
  className?: string;
}) {
  const colors = useThemeColors();
  const height = width * 0.48;
  const body = colors.foreground;

  return (
    <View className={className} style={{ width, height }}>
      <Svg width={width} height={height} viewBox="0 0 200 96">
        {type === 'motorcycle' && (
          <>
            <Circle cx="39" cy="61" r="28" stroke={body} strokeWidth="7" fill="none" />
            <Circle cx="161" cy="61" r="28" stroke={body} strokeWidth="7" fill="none" />
            <Path d="M45 40 L160 30 L166 44 L52 56 Z" fill={body} />
            <Path d="M36 30 Q58 18 84 26 L80 44 L40 46 Z" fill={colors.accent} />
            <Path d="M120 30 L150 22 L156 30" stroke={body} strokeWidth="6" fill="none" />
          </>
        )}

        {type === 'car' && (
          <>
            <Rect x="4" y="44" width="192" height="30" rx="14" fill={body} />
            <Path d="M52 44 L70 20 L132 20 L154 44 Z" fill={body} />
            <Path d="M74 26 L126 26 L142 42 L74 42 Z" fill={colors.accent} />
            <Circle cx="52" cy="74" r="17" stroke={body} strokeWidth="7" fill="none" />
            <Circle cx="150" cy="74" r="17" stroke={body} strokeWidth="7" fill="none" />
          </>
        )}

        {type === 'bicycle' && (
          <>
            <Circle cx="38" cy="62" r="27" stroke={body} strokeWidth="5" fill="none" />
            <Circle cx="162" cy="62" r="27" stroke={body} strokeWidth="5" fill="none" />
            <Path
              d="M38 62 L86 30 L134 30 L162 62 M86 30 L104 62 L162 62 M104 62 L86 30"
              stroke={body}
              strokeWidth="5"
              fill="none"
            />
            <Path d="M76 24 L100 24 L94 32 L70 32 Z" fill={colors.accent} />
            <Path d="M128 22 L150 22" stroke={body} strokeWidth="5" strokeLinecap="round" />
          </>
        )}

        {type === 'other' && (
          <>
            <Rect
              x="18"
              y="30"
              width="164"
              height="42"
              rx="12"
              stroke={body}
              strokeWidth="6"
              fill="none"
            />
            <Path d="M40 30 L40 72 M160 30 L160 72" stroke={body} strokeWidth="5" />
            <Rect x="72" y="42" width="56" height="18" rx="6" fill={colors.accent} />
          </>
        )}
      </Svg>
    </View>
  );
}
