import * as Haptics from 'expo-haptics';
import { Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * 누르면 살짝 작아졌다 돌아오는 버튼 바탕. haptic 을 켜면 가벼운 진동도 함께 줘요.
 * 손가락 동작에 답하는 움직임만 쓰고, 저절로 움직이는 장식은 피해요.
 */
export function PressableScale({ haptic, onPressIn, onPressOut, onPress, style, ...props }: PressableProps & { haptic?: boolean }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(e) => { scale.value = withSpring(0.96, { duration: 150 }); onPressIn?.(e); }}
      onPressOut={(e) => { scale.value = withSpring(1, { duration: 250 }); onPressOut?.(e); }}
      onPress={(e) => { if (haptic) Haptics.selectionAsync(); onPress?.(e); }}
      style={[animated, style as object]}
    />
  );
}
