import { useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type TouchableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  activeOpacity?: number;
};

// Drop-in replacement for TouchableOpacity with a springy press effect.
export function Touchable({
  style,
  activeOpacity = 0.85,
  onPressIn,
  onPressOut,
  disabled,
  ...props
}: TouchableProps) {
  const [scale] = useState(() => new Animated.Value(1));

  const spring = (toValue: number) =>
    Animated.spring(scale, {
      toValue,
      speed: 40,
      bounciness: 6,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      onPressIn={(event: GestureResponderEvent) => {
        spring(0.96);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        spring(1);
        onPressOut?.(event);
      }}
      style={[style, { transform: [{ scale }] }]}
    />
  );
}
