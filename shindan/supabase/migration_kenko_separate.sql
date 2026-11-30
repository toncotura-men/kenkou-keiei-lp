-- 健康診断（HAKI pro）を PUMPS アプリから切り離す（2026-11-30 安部さん指示「健康経営のものだから、野球スクールのアプリに入れないで」。本番適用済み）
-- データの保存先（Supabase）は無料プランの上限（2つ）のため PUMPS と同じプロジェクトのまま。表・関数は kenko_ で始まる物だけを使う
-- 1) 管理者は PUMPS の管理者（profiles.role）ではなく、健康診断専用の名簿 kenko_admins（足すときは SQL で user_id を入れる）
-- 2) 知らせは PUMPS の受信箱（notifications）ではなく kenko_notices。健康診断の管理画面の上に出る
create table if not exists public.kenko_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.kenko_admins enable row level security;
revoke all on public.kenko_admins from anon, authenticated;

create or replace function public.kenko_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kenko_admins where user_id = auth.uid())
$$;

create table if not exists public.kenko_notices (
  id bigint generated always as identity primary key,
  title text not null,
  message text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists kenko_notices_created_idx on public.kenko_notices (created_at desc);
alter table public.kenko_notices enable row level security;
create policy "kenko notices admin read" on public.kenko_notices for select to authenticated using (public.kenko_is_admin());
create policy "kenko notices admin update" on public.kenko_notices for update to authenticated
  using (public.kenko_is_admin()) with check (public.kenko_is_admin());
grant select, update (is_read) on public.kenko_notices to authenticated;

create or replace function public.kenko_notify(p_title text, p_message text) returns void
language sql security definer set search_path = '' as $$
  insert into public.kenko_notices (title, message) values (p_title, p_message)
$$;
revoke all on function public.kenko_notify(text, text) from public, anon, authenticated;

-- kenko_apply / kenko_daily の中の notify_staff(…, 'kenko', true) は kenko_notify(…) に置き換えた
-- （上の2つのファイルの notify_staff は古い書き方。今の本番は kenko_notify）
