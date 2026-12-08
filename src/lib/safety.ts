import type { CategoryId } from '../types';

/** 안전 제품이 나올 수 있는 카테고리. 이 카테고리에서만 "안전 제품인가요?"를 물어요. */
export const SAFETY_CATEGORIES: CategoryId[] = ['outing', 'newborn', 'furniture', 'toys'];

// 상품명에 이 단어가 있으면 안전 제품으로 미리 켜 둠 (판매자가 끌 수 있음)
const SAFETY_KEYWORDS = [
  '카시트', '부스터', '유모차', '휴대용유모차', '절충형', '디럭스', '쌍둥이유모차',
  '아기침대', '유아침대', '아기 침대', '범퍼침대', '침대가드', '요람', '바운서', '스윙',
  '아기띠', '힙시트', '보행기', '쏘서', '점퍼루', '하이체어', '부스터시트', '안전문', '욕조',
];

export const isCarSeat = (title: string) => /카시트|부스터/.test(title.replace(/\s/g, ''));

export function looksSafetySensitive(title: string, categoryId: CategoryId | null): boolean {
  if (!categoryId || !SAFETY_CATEGORIES.includes(categoryId)) return false;
  const t = title.replace(/\s/g, '');
  return SAFETY_KEYWORDS.some((k) => t.includes(k.replace(/\s/g, '')));
}

/** "2023-04" 또는 "202304" → "2023-04-01" (DB date). 잘못된 값이면 null */
export function parseYearMonth(input: string, today: Date = new Date()): string | null {
  const m = input.trim().match(/^(\d{4})[.\-/ ]?(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12 || y < 2000) return null;
  const d = new Date(y, mo - 1, 1);
  if (d > today) return null;
  return `${y}-${String(mo).padStart(2, '0')}-01`;
}

/** 제조 후 경과 기간. 예: { months: 27, label: '2년 3개월' } */
export function ageSinceManufacture(manufacturedOn: string, today: Date = new Date()) {
  const d = new Date(manufacturedOn);
  const months = Math.max(0, (today.getFullYear() - d.getFullYear()) * 12 + (today.getMonth() - d.getMonth()));
  const y = Math.floor(months / 12);
  const m = months % 12;
  const label = y === 0 ? `${m}개월` : m === 0 ? `${y}년` : `${y}년 ${m}개월`;
  return { months, years: y, label };
}

export const yearMonthLabel = (date: string) => {
  const [y, m] = date.split('-');
  return `${y}년 ${Number(m)}월`;
};

/** 국가기술표준원 제품안전정보센터. 리콜 제품은 여기서 모델명으로 조회할 수 있어요. */
export const RECALL_CHECK_URL = 'https://www.safetykorea.kr';
