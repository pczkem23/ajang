# 아장 · 아기장터

> 우리 아이가 졸업한 물건, 누군가의 첫 시작이 되도록.

임신부부터 만 6세 자녀를 둔 부모를 위한 **육아용품 전문 중고거래 앱**입니다.
일반 중고거래 앱과의 차별점은 세 가지입니다.

1. **아이 월령에 맞춰 상품을 발견한다** — 아이 생년월일(또는 출산 예정일)을 등록하면 지금 월령과 다음 단계에 맞는 물건을 먼저 보여줍니다.
2. **사용 이력과 상태를 비교한다** — S/A/B/C 상태 등급, 사용 개월 수, 신품가 대비 절약률을 표준화해서 표시합니다.
3. **누구나 쉽게 판매글을 쓴다** — 설명 템플릿으로 시작하고, 이후 AI 사진 인식 자동 등록으로 확장합니다.

## 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 앱 | Expo (React Native) + Expo Router + TypeScript | 하나의 코드로 iOS·안드로이드·웹 동시 출시. 1,000만 원 이하 예산에 맞음 |
| 백엔드 | Supabase (Postgres, Auth, Storage, Realtime) | 서버 직접 운영 없이 DB·로그인·사진 저장·실시간 채팅 해결 |
| 빌드/배포 | EAS Build / EAS Submit | Mac 없이도 앱스토어·플레이스토어 빌드 |

## 실행

```bash
npm install
cp .env.example .env   # Supabase 접속 정보 (공개 키)
npm start        # Expo Go 앱으로 QR 스캔
npm run web      # 브라우저에서 확인
npx tsc --noEmit # 타입 체크
```

## 폴더 구조

```
app/                 화면(라우트)
  (tabs)/            하단 탭 5개: 홈 · 카테고리 · 판매하기 · 채팅 · 마이
  listing/[id].tsx   상품 상세
src/
  data/catalog.ts    카테고리 8종, 월령 8구간, 상태 등급 정의
  api/               Supabase 조회·등록 (listings, profile)
  lib/supabase.ts    Supabase 클라이언트
  lib/auth.tsx       로그인 세션·내 프로필 상태
  lib/age.ts         월령 계산·추천 로직
  components/        공용 UI
supabase/schema.sql  DB 스키마 + RLS 보안 정책
supabase/migrations/ 이후 변경분 (002: 우리 집 육아용품, 003: 안전 정보·끌어올림)
```

## 현재 상태 (v0.1 스캐폴드)

- [x] 하단 탭 5개 화면 골격
- [x] 홈: 우리 아이 월령 배너 + 월령 맞춤 정렬 + 검색
- [x] 카테고리: 품목·월령·상태 필터
- [x] 판매하기: 사진·카테고리·월령(복수)·상태·사용기간·가격·신품가·설명 템플릿, 안전 제품 경고
- [x] 상품 상세: 상태/사용기간/월령, 신품 대비 절약액, 안전 제품 안내
- [x] 채팅 목록, 마이페이지(본인인증·신뢰점수·아이 정보)
- [x] Supabase DB 스키마 초안

## MVP 로드맵 (출시까지 약 3개월)

**1단계 — 백엔드 연결**
- [x] Supabase 프로젝트 생성(ajang, 도쿄 리전), `schema.sql` 적용
- [x] 이메일 로그인(메일 링크) + 닉네임·동네·아이 정보 온보딩
- [x] 상품 등록·조회·검색·필터를 실제 DB로 교체, 사진 업로드(Storage)
- [ ] 카카오·애플 로그인
- [ ] 찜하기, 판매글 수정·상태 변경
- [x] 우리 집 육아용품: 구매처·영수증 기록 → 버튼 하나로 판매글 자동 작성, 구매 영수증 확인 배지
- [ ] 영수증 사진 AI 자동 인식(OCR), 월령별 졸업 알림
- [x] 차별화 1단계: 안전 제품 표준 정보(모델명·제조연월·사고 이력 필수, 제조 후 경과 표시, 리콜 조회 연결), 무료 끌어올림(24시간 1회), 새 제품 가격 링크

**2단계 — 거래 기능**
- [ ] 1:1 채팅 (Realtime) + 푸시 알림
- [ ] 예약중/거래완료 상태 변경, 거래 후기 → 신뢰 점수
- [ ] 신고·차단, 관리자 페이지(신고 처리)
- [ ] 휴대폰 본인인증 (PASS 등 외부 서비스 연동)

**3단계 — 출시 준비**
- [ ] 이용약관·개인정보 처리방침, 전자상거래법(개인 간 거래 중개) 법률 검토
- [ ] 위치 기반 동네 설정(위치정보법 검토 후)
- [ ] EAS 빌드, 스토어 심사
- [ ] 초기 판매자 100명 · 상품 300개 확보

**출시 이후로 미룬 것** — 안전결제(외부 PG 연동), 대여·교환, 육아용품 졸업 알림, 우리 집 육아용품 자산관리, 리콜 정보 자동 조회, 커뮤니티.

## AI 사진 자동 작성 (Liner Router API)

판매하기 화면에서 사진을 넣고 **✨ 사진으로 AI 자동 작성**을 누르면 상품명·브랜드·카테고리·사용 월령·상태 등급·설명 초안이 채워집니다.
사용 기간·판매가는 사진으로 알 수 없어 판매자가 직접 입력합니다.

- 앱 → Supabase Edge Function `ai-listing` → Liner Router API(`liner-gpt-router`, Chat Completions 이미지 입력)
- 사진은 앱에서 긴 변 1024px JPEG로 줄여 최대 3장만 보냅니다.
- **Liner API 키는 앱에 넣지 않습니다.** Supabase 시크릿 `LINER_API_KEY`에만 저장합니다.

배포 (최초 1회):

```bash
supabase functions deploy ai-listing --no-verify-jwt --project-ref vwvqzpofmuekzowgfbun
supabase secrets set LINER_API_KEY=발급받은_키 --project-ref vwvqzpofmuekzowgfbun
# 선택: 모델 바꾸기 (liner-claude-router, liner-gemini-router 등)
supabase secrets set LINER_MODEL=liner-gpt-router --project-ref vwvqzpofmuekzowgfbun
```

CLI 없이 하려면 Supabase 대시보드 → Edge Functions → Deploy a new function → Via Editor에서 이름을 `ai-listing`으로 하고
`supabase/functions/ai-listing/index.ts` 내용을 붙여넣고, 함수 Settings에서 "Verify JWT with legacy secret"을 끈 뒤(로그인 확인은 함수 코드가 함), Edge Functions → Secrets에 `LINER_API_KEY`를 추가하세요.

## 수익화 준비 (전략 문서 1단계)

- **무료 끌어올림**: 판매자는 내 판매중 글을 24시간에 한 번 목록 맨 위로 올릴 수 있어요(`bump_listing` 함수가 서버에서 확인). 출시 후 유료 부스트(상단 고정·월령 피드 우선 노출)로 확장할 자리입니다.
- **새 제품 가격 링크**: 상품 상세와 검색 결과가 없을 때 "새 제품 가격 보기"를 보여 줘요. 지금은 네이버 쇼핑 검색으로 가고, 제휴(파트너스) 가입 후 `.env`의 `EXPO_PUBLIC_NEW_PRICE_URL`에 제휴 주소(`{q}` 자리에 검색어)를 넣으면 앱 수정 없이 바뀝니다.

## 안전 원칙

카시트·유모차·유아침대 같은 안전 관련 제품은 상태 등급만으로 안전성을 보증하지 않습니다.
카시트·유모차·아기침대·아기띠 등은 판매할 때 모델명·제조연월·사고 이력을 필수로 받고, 상세 화면에 제조 후 경과 기간과 리콜 조회 버튼을 같은 형식으로 보여 줍니다. "검증됨"이 아니라 판매자가 적은 사실만 표시합니다.
