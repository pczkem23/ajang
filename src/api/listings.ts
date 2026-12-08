import { photoUrl, PHOTO_BUCKET, supabase } from '../lib/supabase';
import { uploadImage } from '../lib/upload';
import type { AgeBandId, CategoryId, ConditionGrade, Listing } from '../types';

const SELECT = `id, title, brand, category_id, age_bands, condition, used_months, price, new_price, description,
  seller_id, region, status, safety_sensitive, has_receipt, created_at,
  model_name, manufactured_on, accident_history, bumped_at,
  listing_photos(storage_path, sort_order), likes(count)`;

type Row = {
  id: string; title: string; brand: string | null; category_id: string; age_bands: string[];
  condition: ConditionGrade; used_months: number | null; price: number; new_price: number | null;
  description: string; seller_id: string; region: string | null; status: Listing['status'];
  safety_sensitive: boolean; has_receipt: boolean; created_at: string;
  model_name: string | null; manufactured_on: string | null; accident_history: boolean | null; bumped_at: string;
  listing_photos: { storage_path: string; sort_order: number }[];
  likes: { count: number }[];
};

const toListing = (r: Row): Listing => ({
  id: r.id,
  title: r.title,
  brand: r.brand ?? undefined,
  categoryId: r.category_id as CategoryId,
  ageBands: r.age_bands as AgeBandId[],
  condition: r.condition,
  usedMonths: r.used_months ?? 0,
  price: r.price,
  newPrice: r.new_price ?? undefined,
  description: r.description,
  photos: [...r.listing_photos].sort((a, b) => a.sort_order - b.sort_order).map((p) => photoUrl(p.storage_path)),
  sellerId: r.seller_id,
  region: r.region ?? '',
  status: r.status,
  likes: r.likes?.[0]?.count ?? 0,
  createdAt: r.created_at,
  safetySensitive: r.safety_sensitive,
  hasReceipt: r.has_receipt,
  modelName: r.model_name ?? undefined,
  manufacturedOn: r.manufactured_on ?? undefined,
  accidentHistory: r.accident_history ?? undefined,
  bumpedAt: r.bumped_at ?? r.created_at,
});

export interface ListingFilter {
  query?: string;
  categoryId?: CategoryId | null;
  ageBand?: AgeBandId | null;
  condition?: ConditionGrade | null;
}

export async function fetchListings(f: ListingFilter = {}): Promise<Listing[]> {
  let q = supabase.from('listings').select(SELECT).neq('status', 'hidden').order('bumped_at', { ascending: false }).limit(50);
  if (f.categoryId) q = q.eq('category_id', f.categoryId);
  if (f.ageBand) q = q.contains('age_bands', [f.ageBand]);
  if (f.condition) q = q.eq('condition', f.condition);
  if (f.query?.trim()) {
    const s = f.query.trim().replace(/[%,()]/g, ' ');
    q = q.or(`title.ilike.%${s}%,brand.ilike.%${s}%`);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data as unknown as Row[]).map(toListing);
}

export async function fetchListing(id: string): Promise<Listing | null> {
  const { data, error } = await supabase.from('listings').select(SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? toListing(data as unknown as Row) : null;
}

export interface NewListing {
  title: string;
  brand?: string;
  ownedItemId?: string; // 우리 집 육아용품에서 전환한 경우
  hasReceipt?: boolean;
  categoryId: CategoryId;
  ageBands: AgeBandId[];
  condition: ConditionGrade;
  usedMonths: number;
  price: number;
  newPrice?: number;
  description: string;
  region: string;
  safetySensitive: boolean;
  /** 안전 제품일 때 필수 */
  safety?: { modelName: string; manufacturedOn: string; accidentHistory: boolean };
  photoUris: string[];
}

export async function createListing(sellerId: string, input: NewListing): Promise<string> {
  const { data, error } = await supabase
    .from('listings')
    .insert({
      seller_id: sellerId,
      title: input.title,
      brand: input.brand ?? null,
      owned_item_id: input.ownedItemId ?? null,
      has_receipt: input.hasReceipt ?? false,
      category_id: input.categoryId,
      age_bands: input.ageBands,
      condition: input.condition,
      used_months: input.usedMonths,
      price: input.price,
      new_price: input.newPrice ?? null,
      description: input.description,
      region: input.region,
      safety_sensitive: input.safetySensitive,
      model_name: input.safety?.modelName ?? null,
      manufactured_on: input.safety?.manufacturedOn ?? null,
      accident_history: input.safety?.accidentHistory ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  const listingId = data.id as string;

  const photos = await Promise.all(
    input.photoUris.map(async (uri, i) => ({
      listing_id: listingId,
      storage_path: await uploadImage(PHOTO_BUCKET, `${sellerId}/${listingId}/${i}`, uri),
      sort_order: i,
    })),
  );
  if (photos.length) {
    const { error: pe } = await supabase.from('listing_photos').insert(photos);
    if (pe) throw pe;
  }
  if (input.ownedItemId) {
    await supabase.from('owned_items').update({ listing_id: listingId }).eq('id', input.ownedItemId);
  }
  return listingId;
}

/** 무료 끌어올림: 내 판매중 글을 목록 맨 위로 (24시간에 한 번, 서버가 확인) */
export async function bumpListing(id: string): Promise<string> {
  const { data, error } = await supabase.rpc('bump_listing', { p_listing_id: id });
  if (error) throw new Error(error.message);
  return data as string;
}

export const BUMP_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** 다음 끌어올림까지 남은 시간(ms). 0이면 지금 가능 */
export function bumpWaitMs(bumpedAt: string, now: Date = new Date()): number {
  return Math.max(0, new Date(bumpedAt).getTime() + BUMP_INTERVAL_MS - now.getTime());
}
