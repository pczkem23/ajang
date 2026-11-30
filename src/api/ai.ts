import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { supabase } from '../lib/supabase';
import type { AgeBandId, CategoryId, ConditionGrade } from '../types';

export interface AiListingDraft {
  title: string;
  brand: string;
  categoryId: CategoryId | null;
  ageBands: AgeBandId[];
  condition: ConditionGrade | null;
  conditionReason: string;
  description: string;
  safetyNote: string;
  model: string | null;
}

/** AI에 보낼 사진: 긴 변 1024px JPEG로 줄여 data URL로 (원격 사진은 URL 그대로) */
async function toAiImage(uri: string): Promise<string> {
  if (uri.startsWith('https://')) return uri;
  const ctx = ImageManipulator.manipulate(uri);
  const original = await ctx.renderAsync();
  const { width, height } = original;
  if (Math.max(width, height) > 1024) ctx.resize(width >= height ? { width: 1024 } : { height: 1024 });
  const ref = Math.max(width, height) > 1024 ? await ctx.renderAsync() : original;
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.6, base64: true });
  return `data:image/jpeg;base64,${out.base64}`;
}

/** 상품 사진(최대 3장)으로 판매글 초안 받기 — Supabase Edge Function `ai-listing` 경유 */
export async function draftListingFromPhotos(photoUris: string[], hint?: string): Promise<AiListingDraft> {
  const images = await Promise.all(photoUris.slice(0, 3).map(toAiImage));
  const { data, error } = await supabase.functions.invoke('ai-listing', { body: { images, hint } });
  if (error) {
    // 함수가 돌려준 한국어 오류 메시지를 꺼내 보여준다
    const ctx = (error as { context?: Response }).context;
    const msg = ctx && typeof ctx.json === 'function' ? await ctx.json().then((b) => b?.error).catch(() => null) : null;
    throw new Error(msg ?? 'AI 자동 작성에 실패했어요. 잠시 후 다시 시도해 주세요.');
  }
  return data as AiListingDraft;
}
