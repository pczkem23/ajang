# 아장 디자인 가이드

화면을 새로 만들거나 고칠 때 이 문서를 먼저 봐 주세요. 모든 도구는 **아이폰 Expo Go에서 그대로 동작**하는 것만 골랐어요(개발 빌드 불필요).

## 도구

| 용도 | 도구 | 쓰는 법 |
| --- | --- | --- |
| 스타일 | [Uniwind](https://uniwind.dev) (React Native용 Tailwind 4) | `<View className="rounded-card bg-cream px-5" />` |
| 디자인 토큰 | `global.css`의 `@theme`, JS용 `src/theme/tokens.ts` | 색·글꼴·둥글기를 두 파일에서 같이 관리 |
| 글꼴 | Pretendard(본문), Jua(브랜드·아이 이야기) | `src/components/Text.tsx`가 Pretendard를 자동 적용 |
| 아이콘 | [lucide-react-native](https://lucide.dev) | `<Search size={18} color={colors.sub} />` |
| 이미지 | expo-image | 캐시·부드러운 전환(`transition={200}`) |
| 움직임 | Reanimated 4 + expo-haptics | `PressableScale`(누르면 살짝 작아지고 진동) |
| 그라데이션·블러 | expo-linear-gradient, expo-blur | 꼭 필요한 곳에만 |

Expo Go에 들어 있지 않아 **쓰지 않는 것**: Lottie(SDK 58 Expo Go 미포함), Tamagui·gluestack 같은 큰 UI 키트(우리 화면 규모에 비해 무겁고 설정이 많음), NativeWind 4(Tailwind 3 기반, Uniwind가 후속).

## 토큰

- 색: `coral`(행동·가격 강조) · `cream`(입력칸·바탕) · `butter`(아이 관련 강조) · `mint`(영수증·안심) · `ink`(글자) · `sub`(보조 글자) · `line`(구분선). 각 색에 `-soft`가 있는 경우 옅은 바탕용.
- 글꼴 클래스: `font-pt`, `font-pt-semi`, `font-pt-bold`, `font-display`(Jua). 직접 만든 글꼴은 `font-bold`(굵기)로 바뀌지 않으니 글꼴 클래스를 쓰거나, `Text`에 `fontWeight`를 주면 맞는 파일로 바꿔 줘요.
- 둥글기: `rounded-badge`(6) < `rounded-field`(12) < `rounded-card`(20) < `rounded-full`(버튼).
- 간격: 화면 좌우 여백 20(`px-5`), 나머지는 4의 배수.

## 원칙

1. **화면마다 눈에 띄는 곳은 한 곳만.** 홈은 "우리 아이 지금 N개월" 배너(Jua), 로그인은 로고. 나머지는 조용하게.
2. **Jua는 브랜드와 아이 이야기에만.** 가격·버튼·목록은 Pretendard.
3. **움직임은 손가락에 답할 때만.** 누름·열림·완료 확인에 쓰고, 저절로 반복되는 장식은 피해요(로딩 화면 예외).
4. **이모지 대신 lucide 선 아이콘.** 탭바·배지·안내에 같은 선 굵기로.
5. **문구는 짧고 구체적으로.** 버튼은 하는 일 그대로("판매글 올리기"), 빈 화면은 다음 행동을 알려 줘요.

## 새 화면 체크리스트

- `react-native`의 `Text` 대신 `@/src/components/Text` 를 import
- 색은 `className`(예: `text-sub`) 또는 `colors.*`, 하드코딩 금지
- 누르는 카드·버튼은 `PressableScale`, 사진은 `expo-image`
- 처음 Metro를 켜면 `src/uniwind-types.d.ts`가 갱신돼요. 바뀌면 함께 커밋
