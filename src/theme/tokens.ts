/**
 * 아장 디자인 토큰 (JS용). global.css 의 @theme 값과 같아요.
 * - 화면 코드에서는 가능하면 Uniwind className(예: bg-cream, text-ink, rounded-card)을 쓰고,
 * - 내비게이션 옵션·아이콘 색처럼 className을 못 쓰는 곳에서만 이 값을 가져다 써요.
 */
export const colors = {
  coral: '#FF7A6B',
  coralDeep: '#E85D4E',
  coralSoft: '#FFE3DF',
  cream: '#FFF8F2',
  butter: '#FFE7A3',
  butterSoft: '#FFF3D1',
  mint: '#2E9E6B',
  mintSoft: '#E2F4EA',
  ink: '#2B2B2B',
  sub: '#8A8A8A',
  line: '#EFE7E1',
  white: '#FFFFFF',
} as const;

/** 앱에서 불러오는 글꼴 이름. app/_layout.tsx 의 useFonts 키와 같아야 해요. */
export const fonts = {
  regular: 'Pretendard-Regular',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
  display: 'Jua_400Regular',
} as const;

export const radius = { badge: 6, field: 12, card: 20, pill: 999 } as const;

/** 4의 배수 간격. 화면 좌우 여백은 page(20). */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, page: 20, xl: 28 } as const;

/** 글자 크기 단계. 본문 15 기준, 1.2배 안팎으로 올라가요. */
export const type = { caption: 12, small: 13, body: 15, lead: 17, title: 21, display: 30 } as const;
