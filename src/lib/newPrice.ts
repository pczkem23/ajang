/**
 * 새 제품 가격 링크 (신품 제휴 링크).
 * 중고 매물이 없거나 비교하고 싶을 때 새 제품 가격으로 보내요. 제휴(파트너스) 가입 후에는
 * .env 의 EXPO_PUBLIC_NEW_PRICE_URL 에 제휴 추적이 붙은 검색 주소를 넣으면 앱 수정 없이 바뀌어요.
 * {q} 자리에 검색어가 들어가요.
 */
const TEMPLATE =
  process.env.EXPO_PUBLIC_NEW_PRICE_URL || 'https://search.shopping.naver.com/search/all?query={q}';

export const AFFILIATE_ENABLED = !!process.env.EXPO_PUBLIC_NEW_PRICE_URL;

export function newPriceUrl(title: string, brand?: string): string {
  const q = [brand, title].filter(Boolean).join(' ').trim();
  return TEMPLATE.replace('{q}', encodeURIComponent(q));
}
