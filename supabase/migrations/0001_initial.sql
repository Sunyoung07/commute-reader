-- commute-reader-mvp 초기 스키마
-- Design Ref: §3.3 — 5 테이블 + RLS + helper function + handle_new_user trigger
-- 적용: Supabase 대시보드 → SQL Editor → 본 파일 내용 붙여넣고 Run

-- ============================================================
-- 1. Tables
-- ============================================================

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null unique,
  created_at timestamptz not null default now()
);

create table public.saved_routes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  label text,
  origin_address text not null,
  origin_lat double precision not null,
  origin_lng double precision not null,
  destination_address text not null,
  destination_lat double precision not null,
  destination_lng double precision not null,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.keeps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  url text not null,
  content_type text not null check (content_type in ('text', 'youtube')),
  title text,
  status text not null default 'queued'
    check (status in ('queued', 'archived', 'skipped', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index keeps_user_status_created_idx
  on public.keeps(user_id, status, created_at);

create table public.curations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  time_box_minutes integer not null check (time_box_minutes between 1 and 180),
  content_count integer not null check (content_count between 1 and 15),
  mode text not null check (mode in ('route', 'manual')),
  route_id uuid references public.saved_routes(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.curation_items (
  id uuid primary key default gen_random_uuid(),
  curation_id uuid not null references public.curations(id) on delete cascade,
  keep_id uuid not null references public.keeps(id) on delete cascade,
  summary_markdown text not null,
  estimated_read_minutes integer not null,
  read_status text not null default 'unread'
    check (read_status in ('unread', 'read', 'skipped')),
  order_index integer not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 2. RLS (Row Level Security) — 본인 row만 접근
-- ============================================================

alter table public.users enable row level security;
alter table public.saved_routes enable row level security;
alter table public.keeps enable row level security;
alter table public.curations enable row level security;
alter table public.curation_items enable row level security;

-- users: 자기 자신만 select/update/insert
create policy "users_self_read" on public.users
  for select using (auth.uid() = id);

create policy "users_self_update" on public.users
  for update using (auth.uid() = id);

create policy "users_self_insert" on public.users
  for insert with check (auth.uid() = id);

-- saved_routes: 본인 row만
create policy "saved_routes_owner_all" on public.saved_routes
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- keeps: 본인 row만
create policy "keeps_owner_all" on public.keeps
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- curations: 본인 row만
create policy "curations_owner_all" on public.curations
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- curation_items: 자기가 만든 curation에 속한 것만
create policy "curation_items_owner_all" on public.curation_items
  for all
  using (
    exists (
      select 1 from public.curations c
      where c.id = curation_items.curation_id
        and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.curations c
      where c.id = curation_items.curation_id
        and c.user_id = auth.uid()
    )
  );

-- ============================================================
-- 3. Helpers
-- ============================================================

-- Keep 큐 갯수 한도 체크용 (CLAUDE.md §6.1, Design §3.4)
create or replace function public.queued_keeps_count(uid uuid)
returns integer
language sql
stable
as $$
  select count(*)::int from public.keeps
  where user_id = uid and status = 'queued';
$$;

-- ============================================================
-- 4. Trigger — auth.users 생성 시 public.users(nickname) 자동 sync
-- ============================================================
-- 회원가입 시 client는 supabase.auth.signUp({email, password, options: {data: {nickname}}})
-- 형태로 호출. trigger가 raw_user_meta_data.nickname을 추출해 public.users에 INSERT.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, nickname)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'nickname',
      split_part(new.email, '@', 1)
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
