-- 003: 차별화 전략 1단계
--  1) 안전 제품 표준 정보: 모델명·제조연월(이미 있음) + 사고·파손 이력
--  2) 무료 끌어올림: 판매자가 24시간에 한 번 글을 목록 위로 올림 (나중에 유료 부스트로 확장)
-- Supabase SQL Editor에 붙여넣어 실행하세요. 여러 번 실행해도 안전합니다.

-- 1) 사고·파손 이력: null = 해당 없음(안전 제품 아님), false = 없음, true = 있음
alter table listings add column if not exists accident_history boolean;

-- 2) 끌어올림 시각. 목록 정렬 기준. 새 글은 created_at 과 같음
alter table listings add column if not exists bumped_at timestamptz not null default now();
update listings set bumped_at = created_at where bumped_at > created_at;
create index if not exists listings_bumped_idx on listings (bumped_at desc);

-- 판매자가 bumped_at 을 직접 바꾸지 못하게 막고, bump_listing() 안에서만 바꿀 수 있게 함
create or replace function protect_bumped_at() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('ajang.bumping', true), '') <> 'on' then
    if tg_op = 'INSERT' then
      new.bumped_at := now();
    else
      new.bumped_at := old.bumped_at;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists listings_protect_bumped_at on listings;
create trigger listings_protect_bumped_at
  before insert or update on listings
  for each row execute function protect_bumped_at();

-- 끌어올리기: 본인 글 · 판매중 · 마지막 끌어올림(또는 등록) 후 24시간이 지나야 함
create or replace function bump_listing(p_listing_id uuid) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_last timestamptz;
  v_now timestamptz := now();
begin
  select bumped_at into v_last from listings
   where id = p_listing_id and seller_id = auth.uid() and status = 'selling';
  if not found then
    raise exception '내 판매중인 글만 끌어올릴 수 있어요';
  end if;
  if v_last > v_now - interval '24 hours' then
    raise exception '끌어올리기는 24시간에 한 번 할 수 있어요';
  end if;
  perform set_config('ajang.bumping', 'on', true);
  update listings set bumped_at = v_now where id = p_listing_id;
  perform set_config('ajang.bumping', 'off', true);
  return v_now;
end $$;

revoke all on function bump_listing(uuid) from public, anon;
grant execute on function bump_listing(uuid) to authenticated;
