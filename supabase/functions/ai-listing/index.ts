// 아장 · AI 판매글 자동 작성 (Supabase Edge Function, Deno)
// 상품 사진을 Liner Router API(Chat Completions, OpenAI 호환)에 보내
// 상품명·브랜드·카테고리·사용 월령·상태 등급·설명 초안을 JSON으로 돌려준다.
//
// 필요한 시크릿: LINER_API_KEY  (supabase secrets set LINER_API_KEY=...)
// 선택 시크릿:   LINER_MODEL    (기본 liner-gpt-router)
// API 키는 서버에만 두고 앱 번들에는 절대 넣지 않는다.
// 배포 시 JWT 검증은 끄고(--no-verify-jwt) 함수 안에서 로그인 사용자를 확인한다.

const LINER_URL = 'https://platform.liner.com/api/v1/chat/completions';
const MAX_IMAGES = 3;

const CATEGORIES = {
  newborn: '출산·신생아 (아기침대, 역류방지쿠션, 속싸개)',
  feeding: '수유·이유식 (젖병, 젖병소독기, 이유식 의자)',
  outing: '외출용품 (유모차, 카시트, 아기띠)',
  toys: '장난감 (모빌, 바운서, 점퍼루, 교구)',
  clothing: '의류·잡화 (신생아복, 우주복, 신발)',
  furniture: '가구·생활 (범퍼침대, 하이체어, 안전문)',
  books: '도서·교육 (그림책, 전집, 학습교구)',
  maternity: '임신·출산 (임산부용품, 출산준비물)',
} as const;

const AGE_BANDS = {
  prenatal: '임신·출산 준비',
  m0_3: '0~3개월',
  m4_6: '4~6개월',
  m7_12: '7~12개월',
  m13_24: '13~24개월',
  m25_36: '25~36개월',
  m37_48: '37~48개월',
  m49_72: '49~72개월',
} as const;

const CONDITIONS = { S: '거의 새 상품', A: '사용감 적음', B: '생활 흠집 있음', C: '사용감 많음' } as const;

const SYSTEM_PROMPT = `너는 육아용품 중고거래 앱 "아장"의 판매글 작성 도우미야.
판매자가 올린 상품 사진을 보고 판매글 초안을 만든다. 반드시 아래 JSON 하나만 출력한다.

{
  "title": "브랜드+모델명이 드러나는 상품명 (40자 이내, 모르면 일반 품목명)",
  "brand": "브랜드명, 모르면 빈 문자열",
  "categoryId": ${Object.keys(CATEGORIES).map((k) => `"${k}"`).join(' | ')},
  "ageBands": ["해당하는 사용 월령 id 1~4개"],
  "condition": "S" | "A" | "B" | "C",
  "conditionReason": "상태 등급 판단 근거 한 문장",
  "description": "판매글 설명 초안",
  "safetyNote": "카시트·유모차·유아침대 등 안전 관련 제품이면 확인할 점, 아니면 빈 문자열"
}

카테고리 id: ${Object.entries(CATEGORIES).map(([k, v]) => `${k}=${v}`).join(', ')}
월령 id: ${Object.entries(AGE_BANDS).map(([k, v]) => `${k}=${v}`).join(', ')}
상태 등급: ${Object.entries(CONDITIONS).map(([k, v]) => `${k}=${v}`).join(', ')}

규칙:
- 사진에서 보이는 사실만 쓴다. 보이지 않는 구성품·구매일·가격은 지어내지 않는다.
- 상태 등급은 사진에 보이는 흠집·얼룩·사용감으로 판단하고, 애매하면 낮은 등급을 고른다.
- description은 한국어 존댓말로, 다음 형식을 따른다(판매자가 채울 부분은 비워 둔다):
  · 상품: …\n· 상태: …\n· 구성품: \n· 하자/흠집: …\n· 거래 방법: 직거래 / 택배
- 안전 관련 제품이면 description 끝에 "· 제조일/모델명: " 줄을 추가한다.`;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const isImage = (s: unknown): s is string =>
  typeof s === 'string' && (s.startsWith('data:image/') || s.startsWith('https://'));

function parseJson(text: string): Record<string, unknown> {
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/); // 코드블록 등으로 감싸 온 경우
    if (!m) throw new Error('AI 응답을 읽지 못했어요.');
    return JSON.parse(m[0]);
  }
}

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST만 지원해요.' }, 405);

  // 로그인한 아장 사용자만 호출 가능 (AI 비용 보호). 대시보드의 'Verify JWT'는 끄고 여기서 확인한다.
  const authRes = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: req.headers.get('Authorization') ?? '', apikey: req.headers.get('apikey') ?? '' },
  });
  if (!authRes.ok) return json({ error: '로그인 후 이용해 주세요.' }, 401);

  const apiKey = Deno.env.get('LINER_API_KEY');
  if (!apiKey) return json({ error: '서버에 LINER_API_KEY가 설정되지 않았어요.' }, 500);

  let body: { images?: unknown[]; hint?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: '요청 형식이 잘못됐어요.' }, 400);
  }
  const images = (body.images ?? []).filter(isImage).slice(0, MAX_IMAGES);
  if (!images.length) return json({ error: '사진을 1장 이상 보내 주세요.' }, 400);
  const hint = str(body.hint, 200);

  const res = await fetch(LINER_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('LINER_MODEL') ?? 'liner-gpt-router',
      routing_strategy: 'balanced',
      response_format: { type: 'json_object' },
      max_tokens: 1200,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: hint ? `판매자가 적은 상품명: ${hint}` : '이 상품의 판매글 초안을 만들어 줘.' },
            ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error('Liner API 오류', res.status, detail.slice(0, 500));
    return json({ error: `AI 서버 오류(${res.status})예요. 잠시 후 다시 시도해 주세요.` }, 502);
  }

  const data = await res.json();
  let out: Record<string, unknown>;
  try {
    out = parseJson(data.choices?.[0]?.message?.content ?? '');
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }

  // 앱이 아는 값만 통과시킨다
  const categoryId = str(out.categoryId) in CATEGORIES ? str(out.categoryId) : null;
  const ageBands = Array.isArray(out.ageBands) ? out.ageBands.filter((a) => typeof a === 'string' && a in AGE_BANDS) : [];
  const condition = str(out.condition) in CONDITIONS ? str(out.condition) : null;

  return json({
    title: str(out.title, 60),
    brand: str(out.brand, 40),
    categoryId,
    ageBands: [...new Set(ageBands)].slice(0, 4),
    condition,
    conditionReason: str(out.conditionReason, 200),
    description: str(out.description),
    safetyNote: str(out.safetyNote, 300),
    model: data.model ?? null, // 실제로 응답한 모델
    cost: data.usage?.cost ?? null,
  });
});
