import { colors } from '@/src/theme/tokens';

// 아장 브랜드 컬러: 따뜻한 코랄 + 크림. 새 코드는 src/theme/tokens.ts 의 colors 를 써 주세요.
export const brand = {
  primary: colors.coral,
  primaryDark: colors.coralDeep,
  cream: colors.cream,
  ink: colors.ink,
  sub: colors.sub,
  line: colors.line,
  white: colors.white,
};

const tintColorLight = brand.primary;

export default {
  light: {
    text: brand.ink,
    background: brand.white,
    tint: tintColorLight,
    tabIconDefault: '#C9C2BC',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: brand.ink,
    background: brand.white,
    tint: tintColorLight,
    tabIconDefault: '#C9C2BC',
    tabIconSelected: tintColorLight,
  },
};
