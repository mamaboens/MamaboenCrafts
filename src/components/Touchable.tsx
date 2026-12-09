import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/tokens';

/** Mengikuti setelan "kurangi gerakan" perangkat (antislop R-39). */
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

export type TouchState = { pressed: boolean; hovered: boolean; focused: boolean };

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle> | ((s: TouchState) => StyleProp<ViewStyle>);
  children?: ReactNode | ((s: TouchState) => ReactNode);
  /** Warna cincin fokus; default night, pakai ivory di atas forest. */
  focusColor?: string;
};

/**
 * Dasar semua kontrol yang bisa ditekan: kursor pointer, cincin fokus keyboard yang
 * terlihat, dan state hover/tekan/nonaktif yang tidak hanya bergantung pada warna.
 */
export function Touchable({ style, children, disabled, focusColor = colors.night, ...rest }: Props) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      aria-disabled={disabled ?? undefined}
      onHoverIn={(e) => { setHovered(true); rest.onHoverIn?.(e); }}
      onHoverOut={(e) => { setHovered(false); rest.onHoverOut?.(e); }}
      onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
      style={({ pressed }) => {
        const s = { pressed, hovered: hovered && !disabled, focused };
        return [
          { cursor: disabled ? 'not-allowed' : 'pointer' } as ViewStyle,
          typeof style === 'function' ? style(s) : style,
          pressed && !disabled && !reduced && { transform: [{ scale: 0.98 }] },
          pressed && !disabled && reduced && { opacity: 0.85 },
          disabled && { opacity: 0.45 },
          focused && {
            outlineWidth: 2,
            outlineStyle: 'solid',
            outlineColor: focusColor,
            outlineOffset: 2,
          },
        ];
      }}
    >
      {({ pressed }) =>
        typeof children === 'function' ? children({ pressed, hovered: hovered && !disabled, focused }) : children
      }
    </Pressable>
  );
}
