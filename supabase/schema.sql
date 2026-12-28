-- ZEBRAKRIBB 데이터베이스
-- Supabase 대시보드 › SQL Editor 에 이 파일 전체를 붙여 넣고 Run 하세요. (처음 한 번)
-- 다시 실행해도 안전하게 작성했어요.

-- ─────────────────────────────────────────────
-- 1. 멤버 (profiles)
-- ─────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  is_admin boolean not null default false,
  lab_access boolean not null default false,
  no_duty boolean not null default false,
  no_duty_until date,
  prefs jsonb not null default '{}'::jsonb,
  seen_by_admin boolean not null default false,
  removed boolean not null default false,
  blocked_reason text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

-- 지금 로그인한 사람이 쓸 수 있는 멤버인지 / Lab / 관리자인지
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not removed)
$$;
create or replace function public.has_lab() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not removed and lab_access)
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not removed and is_admin)
$$;

-- 가입하면 멤버를 만들어요. 첫 가입자는 관리자 + Lab.
-- 이메일로 가입하지 않은 계정(연결 안 된 Google 계정)은 막아요.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean;
begin
  select not exists (select 1 from profiles where is_admin) into first_user;
  insert into profiles (id, name, email, is_admin, lab_access, removed, blocked_reason)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    first_user and coalesce(new.raw_app_meta_data->>'provider', 'email') = 'email',
    first_user and coalesce(new.raw_app_meta_data->>'provider', 'email') = 'email',
    coalesce(new.raw_app_meta_data->>'provider', 'email') <> 'email',
    case when coalesce(new.raw_app_meta_data->>'provider', 'email') <> 'email' then 'google_not_linked' end
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 관리자만 권한 칸(관리자·Lab·당번 제외·내보내기)을 바꿀 수 있어요.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if new.is_admin is distinct from old.is_admin or new.lab_access is distinct from old.lab_access
       or new.no_duty is distinct from old.no_duty or new.no_duty_until is distinct from old.no_duty_until
       or new.removed is distinct from old.removed or new.seen_by_admin is distinct from old.seen_by_admin then
      raise exception '관리자만 바꿀 수 있어요';
    end if;
  end if;
  if old.is_admin and not new.is_admin and (select count(*) from profiles where is_admin and not removed) <= 1 then
    raise exception '관리자가 최소 1명은 있어야 해요';
  end if;
  return new;
end $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

alter table public.profiles enable row level security;
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (public.is_member() or id = auth.uid());
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- ─────────────────────────────────────────────
-- 2. 표를 만드는 도우미: 멤버(또는 Lab) 누구나 읽고 쓰기, 삭제는 작성자·관리자
-- ─────────────────────────────────────────────
create or replace function public.zk_policies(tbl text, lab boolean, owner_col text default 'author_id') returns void
language plpgsql as $$
declare who text := case when lab then 'public.has_lab()' else 'public.is_member()' end;
begin
  execute format('alter table public.%I enable row level security', tbl);
  execute format('drop policy if exists "read" on public.%I', tbl);
  execute format('drop policy if exists "insert" on public.%I', tbl);
  execute format('drop policy if exists "update" on public.%I', tbl);
  execute format('drop policy if exists "delete" on public.%I', tbl);
  execute format('create policy "read" on public.%I for select using (%s)', tbl, who);
  execute format('create policy "insert" on public.%I for insert with check (%s)', tbl, who);
  execute format('create policy "update" on public.%I for update using (%s)', tbl, who);
  if owner_col is null then
    execute format('create policy "delete" on public.%I for delete using (%s)', tbl, who);
  else
    execute format('create policy "delete" on public.%I for delete using (%s and (%I = auth.uid() or public.is_admin()))', tbl, who, owner_col);
  end if;
end $$;

-- ─────────────────────────────────────────────
-- 3. Zebrafish Room
-- ─────────────────────────────────────────────
create table if not exists public.room_notices (
  id bigint generated always as identity primary key,
  kind text not null,                      -- 점검 / 일정 / 안내
  title text not null,
  date date, start_time text, end_time text,
  body text not null default '',
  show_main boolean not null default true,
  notify boolean not null default false,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('room_notices', false);

create table if not exists public.room_issues (
  id bigint generated always as identity primary key,
  kind text not null,                      -- 누수 / 장비 고장 / 수질 / 기타
  title text not null,
  body text not null default '',
  found_at timestamptz not null default now(),
  location text not null default '',
  water jsonb,                             -- {ph, ec, temp, other}
  photos jsonb not null default '[]'::jsonb,
  status text not null default '접수',     -- 접수 / 처리 중 / 해결
  log jsonb not null default '[]'::jsonb,  -- [{status, by, at}]
  notify boolean not null default true,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('room_issues', false);

create table if not exists public.fish_lines (
  id bigint generated always as identity primary key,
  tag int not null,
  name text not null,
  kind text not null default 'Tg',          -- Tg / Mutant / WT
  genotype text not null default '',
  dob date,
  female int not null default 0,
  male int not null default 0,
  cross_type text not null default '없음',   -- 없음 / Incross / Outcross
  cross_info jsonb,
  owner_id uuid references public.profiles(id) on delete set null,
  status text not null default '유지',       -- 유지 / 폐사
  note text not null default '',
  log jsonb not null default '[]'::jsonb,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('fish_lines', false);

create table if not exists public.guide_docs (
  id bigint generated always as identity primary key,
  category text not null,                  -- 연락처 / 먹이 주기 / 이용 규칙 / 장비·수질
  title text not null default '',
  data jsonb not null default '{}'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_by uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
select public.zk_policies('guide_docs', false);

create table if not exists public.duty (
  date date not null,
  slot text not null,                      -- am / pm / we (주말·공휴일)
  user_id uuid references public.profiles(id) on delete set null,
  primary key (date, slot)
);
select public.zk_policies('duty', false, null);

create table if not exists public.holidays (
  date date primary key,
  name text not null default '공휴일'
);
select public.zk_policies('holidays', false, null);

-- Room 설정 (weekend_duty = 주말 고정 담당의 멤버 id, 빈 문자열이면 없음). 읽기는 멤버, 바꾸기는 관리자만
create table if not exists public.room_settings (
  key text primary key,
  value text not null default ''
);
alter table public.room_settings enable row level security;
drop policy if exists "read" on public.room_settings;
create policy "read" on public.room_settings for select using (public.is_member());
drop policy if exists "admin write" on public.room_settings;
create policy "admin write" on public.room_settings for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.feeding_done (
  date date not null,
  slot text not null,
  user_id uuid default auth.uid() references public.profiles(id) on delete set null,
  done_at timestamptz not null default now(),
  primary key (date, slot)
);
select public.zk_policies('feeding_done', false, null);

create table if not exists public.filter_changes (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references public.profiles(id) on delete set null,
  done_at timestamptz not null default now()
);
select public.zk_policies('filter_changes', false, 'user_id');

create table if not exists public.swap_requests (
  id bigint generated always as identity primary key,
  from_user uuid default auth.uid() references public.profiles(id) on delete cascade,
  mode text not null,                      -- give (대신 맡아 주세요) / swap (서로 바꿔요)
  to_user uuid references public.profiles(id) on delete cascade,  -- null = 누구나
  my_date date not null, my_slot text not null,
  their_date date, their_slot text,
  memo text not null default '',
  status text not null default '대기',      -- 대기 / 수락 / 거절 / 취소
  accepted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('swap_requests', false, 'from_user');

-- ─────────────────────────────────────────────
-- 4. Zebrafish Lab (Lab 접근이 켜진 사람만)
-- ─────────────────────────────────────────────
create table if not exists public.lab_notices (
  id bigint generated always as identity primary key,
  kind text not null,                      -- 일정 변경 / 안내 / 공유 / 요청
  title text not null,
  date date, start_time text, end_time text,
  body text not null default '',
  notify boolean not null default false,
  auto boolean not null default false,     -- 일정에서 자동 등록
  event_id bigint, event_date date,
  res_id bigint,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('lab_notices', true);

create table if not exists public.lab_events (
  id bigint generated always as identity primary key,
  type text not null,                      -- 미팅 / 학회 / 마감 / 장비 예약 / 기타
  title text not null default '',
  date date not null,
  start_time text, end_time text,
  data jsonb not null default '{}'::jsonb, -- 종류별 칸 (미팅 분류, 발표자, 장소, 장비, 사용자 ...)
  repeat text not null default 'none',     -- none / weekly / biweekly / monthly
  repeat_until date,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('lab_events', true);

-- 반복 일정의 한 번만 바꾼 내용 (삭제, 내용 변경, 발표 미루기, 발표자 바꾸기)
create table if not exists public.lab_event_overrides (
  event_id bigint not null references public.lab_events(id) on delete cascade,
  date date not null,
  deleted boolean not null default false,
  data jsonb,
  no_pres boolean not null default false,
  swap jsonb,
  primary key (event_id, date)
);
select public.zk_policies('lab_event_overrides', true, null);

-- 미팅 안건 (공유·논의)
create table if not exists public.lab_agenda (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.lab_events(id) on delete cascade,
  date date not null,                      -- 그 미팅 날짜 (반복 미팅은 날짜마다 따로)
  kind text not null default '공유' check (kind in ('공유', '논의')),
  text text not null,
  detail text not null default '',
  done boolean not null default false,
  result text not null default '',         -- 논의 결론
  from_date date,                          -- 앞 미팅에서 넘어온 날짜
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists lab_agenda_event_date on public.lab_agenda (event_id, date);
select public.zk_policies('lab_agenda', true);

-- 체크·결론·미팅 옮기기는 Lab 멤버 누구나, 안건 글은 올린 사람과 관리자만
create or replace function public.guard_agenda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() and old.author_id is distinct from auth.uid()
     and (new.kind is distinct from old.kind or new.text is distinct from old.text or new.detail is distinct from old.detail or new.author_id is distinct from old.author_id) then
    raise exception '올린 사람과 관리자만 고칠 수 있어요';
  end if;
  return new;
end $$;
revoke execute on function public.guard_agenda() from public, anon, authenticated;
drop trigger if exists guard_agenda on public.lab_agenda;
create trigger guard_agenda before update on public.lab_agenda
  for each row execute function public.guard_agenda();

-- 일정 알림의 한마디: 쓴 사람과 받는 사람만 볼 수 있어요
create table if not exists public.lab_event_msgs (
  id bigint generated always as identity primary key,
  thread uuid not null,                    -- lab_events.data.notify.thread
  body text not null check (char_length(body) between 1 and 200),
  recipients uuid[] not null default '{}',
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists lab_event_msgs_thread on public.lab_event_msgs (thread);
alter table public.lab_event_msgs enable row level security;
drop policy if exists "read" on public.lab_event_msgs;
create policy "read" on public.lab_event_msgs for select using (public.has_lab() and (author_id = auth.uid() or auth.uid() = any (recipients)));
drop policy if exists "insert" on public.lab_event_msgs;
create policy "insert" on public.lab_event_msgs for insert with check (public.has_lab() and author_id = auth.uid());
drop policy if exists "delete" on public.lab_event_msgs;
create policy "delete" on public.lab_event_msgs for delete using (public.has_lab() and author_id = auth.uid());
revoke all on public.lab_event_msgs from anon, authenticated;
grant select, insert, delete on public.lab_event_msgs to authenticated;
grant all on public.lab_event_msgs to service_role;

-- 일정을 지우면 한마디도 지워요 (같은 묶음을 쓰는 일정이 남아 있으면 그대로)
create or replace function public.clean_event_msgs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from lab_event_msgs m where m.thread::text = old.data->'notify'->>'thread'
    and not exists (select 1 from lab_events e where e.data->'notify'->>'thread' = old.data->'notify'->>'thread');
  return null;
end $$;
revoke execute on function public.clean_event_msgs() from public, anon, authenticated;
drop trigger if exists clean_event_msgs on public.lab_events;
create trigger clean_event_msgs after delete on public.lab_events
  for each row execute function public.clean_event_msgs();

-- 발표 그룹: 적용 시작일마다 그룹 구성을 통째로 저장
create table if not exists public.pgroup_configs (
  from_date date primary key,
  groups jsonb not null,                   -- [{name:'A조', members:[uuid,...]}]
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
select public.zk_policies('pgroup_configs', true, null);

create table if not exists public.equipment (
  name text primary key,
  sort int not null default 100
);
select public.zk_policies('equipment', true, null);
insert into public.equipment (name, sort) values ('Thunder', 1), ('Leica Flu', 2), ('Leica BF', 3), ('Olympus', 4)
  on conflict do nothing;

create table if not exists public.lab_resources (
  id bigint generated always as identity primary key,
  category text not null,                  -- 항체 / 시약·키트 / 소모품 / 세포주·균주 / 프로토콜
  name text not null,
  qty numeric, unit text not null default '', low_at numeric,
  location text not null default '',
  purchase jsonb not null default '{}'::jsonb,   -- brand, vendor, catalog, lot, mro
  extra jsonb not null default '{}'::jsonb,      -- 종류별 칸
  attachments jsonb not null default '[]'::jsonb,
  order_info jsonb,                              -- {state:'요청됨'|'주문함', amount, need, memo, by, at, ordered_by, ordered_at}
  last_in jsonb,
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
select public.zk_policies('lab_resources', true);

-- ─────────────────────────────────────────────
-- 5. 알림
-- ─────────────────────────────────────────────
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  space text not null default 'room',      -- room / lab / home
  kind text not null default '',
  text text not null,
  link text not null default '/',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
drop policy if exists "own read" on public.notifications;
create policy "own read" on public.notifications for select using (user_id = auth.uid());
drop policy if exists "own update" on public.notifications;
create policy "own update" on public.notifications for update using (user_id = auth.uid());
drop policy if exists "own delete" on public.notifications;
create policy "own delete" on public.notifications for delete using (user_id = auth.uid());
drop policy if exists "member insert" on public.notifications;
create policy "member insert" on public.notifications for insert with check (public.is_member());

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "own subs" on public.push_subs;
create policy "own subs" on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ─────────────────────────────────────────────
-- 6. 사진·PDF 저장소
-- ─────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('files', 'files', true)
  on conflict (id) do nothing;
drop policy if exists "zk files upload" on storage.objects;
create policy "zk files upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and public.is_member());
drop policy if exists "zk files delete" on storage.objects;
create policy "zk files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (owner = auth.uid() or public.is_admin()));

-- ─────────────────────────────────────────────
-- 7. 보안 정리: 함수는 필요한 곳에서만 부를 수 있게, 도우미 함수는 지우기
-- ─────────────────────────────────────────────
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile() from public, anon, authenticated;
revoke execute on function public.is_member() from public, anon;
revoke execute on function public.has_lab() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_member(), public.has_lab(), public.is_admin() to authenticated;
drop function if exists public.zk_policies(text, boolean, text);
