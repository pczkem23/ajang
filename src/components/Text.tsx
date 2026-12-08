import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { colors, fonts } from '@/src/theme/tokens';

/**
 * 앱 전체 기본 글자. react-native 의 Text 대신 이걸 쓰면 Pretendard 가 자동으로 들어가요.
 * 직접 만든 글꼴은 fontWeight 만으로 굵기가 바뀌지 않아서, 굵기에 맞는 글꼴 파일로 바꿔 줘요.
 * className(Uniwind)도 그대로 쓸 수 있어요. font-display 처럼 글꼴을 직접 정하면 그걸 따라요.
 */
export function Text({ style, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  // className 으로 글꼴을 정한 경우(font-pt-bold, font-display 등)에는 건드리지 않아요.
  const classFont = /\bfont-(pt|display)/.test((props as { className?: string }).className ?? '');
  if (flat.fontFamily || classFont) return <RNText {...props} style={[{ color: colors.ink }, style]} />;
  const w = String(flat.fontWeight ?? '400');
  const family = w === 'bold' || Number(w) >= 700 ? fonts.bold : Number(w) >= 500 ? fonts.semibold : fonts.regular;
  return <RNText {...props} style={[{ color: colors.ink }, style, { fontFamily: family, fontWeight: 'normal' }]} />;
}
