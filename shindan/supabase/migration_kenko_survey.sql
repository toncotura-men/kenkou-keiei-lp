-- HAKI pro「健康と働き方の診断」（2026-11-27 オーナー指示。企業の社員に QR でアンケート → 集計 → 報告書 → 半年後に測り直し）
-- ・社員の回答は名前なし。外（anon）からは RPC（kenko_campaign_info / kenko_submit）だけ。表は直接読めない
-- ・読めるのは管理者（role = admin）だけ。コーチ（PUMPS のスタッフ）には見せない
-- ・毎日 18:10（日本時間）に pg_cron の kenko-daily が、開始・締め切り・回答の少なさ・半年後の測り直しを知らせる
-- ・所見（commentary）は Claude のスケジュール済みタスクが毎週書く（kenko_brief で中身を読む）

create or replace function public.kenko_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and approved)
$$;

create table if not exists public.kenko_campaigns (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
    check (code ~ '^[a-z0-9]{8,16}$'),
  company_name text not null check (char_length(btrim(company_name)) between 1 and 100),
  round smallint not null default 1 check (round between 1 and 50),
  previous_id uuid references public.kenko_campaigns(id) on delete set null,
  target_count int not null check (target_count between 1 and 100000),
  departments text[] not null default '{}' check (cardinality(departments) <= 40),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  status text not null default 'open' check (status in ('draft', 'open', 'closed')),
  daily_wage int not null default 18800 check (daily_wage between 1000 and 200000),
  annual_salary int not null default 4600000 check (annual_salary between 1000000 and 50000000),
  labels jsonb check (labels is null or pg_column_size(labels) <= 60000),
  commentary text check (commentary is null or char_length(commentary) <= 4000),
  commentary_at timestamptz,
  note text check (note is null or char_length(note) <= 1000),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists kenko_campaigns_created_idx on public.kenko_campaigns (created_at desc);
alter table public.kenko_campaigns enable row level security;
drop policy if exists "kenko campaigns admin" on public.kenko_campaigns;
create policy "kenko campaigns admin" on public.kenko_campaigns for all to authenticated
  using (public.kenko_is_admin()) with check (public.kenko_is_admin());

create table if not exists public.kenko_responses (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.kenko_campaigns(id) on delete cascade,
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 8000),
  created_at timestamptz not null default now()
);
create index if not exists kenko_responses_campaign_idx on public.kenko_responses (campaign_id);
alter table public.kenko_responses enable row level security;
drop policy if exists "kenko responses admin read" on public.kenko_responses;
create policy "kenko responses admin read" on public.kenko_responses for select to authenticated
  using (public.kenko_is_admin());
drop policy if exists "kenko responses admin delete" on public.kenko_responses;
create policy "kenko responses admin delete" on public.kenko_responses for delete to authenticated
  using (public.kenko_is_admin());

-- 回答画面が最初に読む情報（会社名・部署・受付中か）。合言葉（code）を知っている人だけ
create or replace function public.kenko_campaign_info(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'company', c.company_name, 'departments', to_jsonb(c.departments),
    'start', c.start_date, 'end', c.end_date,
    'open', c.status = 'open' and (now() at time zone 'Asia/Tokyo')::date between c.start_date and c.end_date)
  from public.kenko_campaigns c where c.code = lower(btrim(p_code))
$$;

-- 回答を1件入れる。受付中のときだけ。いたずら対策に、対象人数の2倍＋10件を上限にする
create or replace function public.kenko_submit(p_code text, p_answers jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare c public.kenko_campaigns; n int;
begin
  select * into c from public.kenko_campaigns where code = lower(btrim(p_code));
  if c.id is null or c.status <> 'open'
     or (now() at time zone 'Asia/Tokyo')::date not between c.start_date and c.end_date then
    raise exception 'closed';
  end if;
  if jsonb_typeof(p_answers) <> 'object' or pg_column_size(p_answers) > 8000 then
    raise exception 'bad answers';
  end if;
  select count(*) into n from public.kenko_responses where campaign_id = c.id;
  if n >= c.target_count * 2 + 10 then raise exception 'full'; end if;
  insert into public.kenko_responses (campaign_id, answers) values (c.id, p_answers);
  return true;
end $$;

-- 管理画面の一覧用：回答数
create or replace function public.kenko_counts() returns table (campaign_id uuid, n bigint)
language sql stable security definer set search_path = '' as $$
  select r.campaign_id, count(*) from public.kenko_responses r
   where public.kenko_is_admin() group by r.campaign_id
$$;

-- 所見を書くための中身（Claude のスケジュール済みタスクが SQL で読む。名前は入っていない）
-- 質問ごとに「選ばれた答え → 人数」。複数選択は1つずつ数える。自由記述は入れない
create or replace function public.kenko_brief(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with r as (select answers from public.kenko_responses where campaign_id = p_id),
  kv as (
    select e.key, case when jsonb_typeof(e.value) = 'array' then a.value #>> '{}' else e.value #>> '{}' end as val
      from r cross join lateral jsonb_each(r.answers) e
      left join lateral jsonb_array_elements(case when jsonb_typeof(e.value) = 'array' then e.value else '[]'::jsonb end) a on true
     where e.key <> 'comment'
  ),
  d as (select key, jsonb_object_agg(coalesce(val, ''), n) as dist
          from (select key, val, count(*) as n from kv group by key, val) t group by key)
  select jsonb_build_object(
    'company', c.company_name, 'round', c.round, 'target', c.target_count,
    'responses', (select count(*) from r), 'start', c.start_date, 'end', c.end_date,
    'daily_wage', c.daily_wage, 'annual_salary', c.annual_salary,
    'previous_id', c.previous_id, 'labels', c.labels,
    'distribution', coalesce((select jsonb_object_agg(key, dist) from d), '{}'::jsonb))
  from public.kenko_campaigns c where c.id = p_id
$$;
revoke all on function public.kenko_brief(uuid) from public, anon, authenticated;

-- 毎日 18:10：開始・締め切り・回答の少なさ・半年後の測り直し
create or replace function public.kenko_daily() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Tokyo')::date;
  r record; n int; k int := 0; v_new uuid;
begin
  -- 予定していた回（draft）の開始日が来たら受付を始める
  for r in select * from public.kenko_campaigns where status = 'draft' and start_date <= d loop
    update public.kenko_campaigns set status = 'open' where id = r.id;
    perform public.notify_staff('健康診断：' || r.company_name || '（第' || r.round || '回）の受付が始まりました',
      '管理画面で QR コードのお知らせを出し、会社のご担当者に送ってください。締め切りは ' || to_char(r.end_date, 'FMMM月FMDD日') || 'です。',
      'kenko', true);
    k := k + 1;
  end loop;

  -- 期間の真ん中を過ぎても回答が半分未満なら、声かけを促す（1回だけ）
  for r in select c.*, (select count(*) from public.kenko_responses x where x.campaign_id = c.id) as cnt
             from public.kenko_campaigns c
            where c.status = 'open' and d >= c.start_date + (c.end_date - c.start_date) / 2 and d < c.end_date loop
    if r.cnt * 2 < r.target_count and public.auto_once('kenko-low:' || r.id) then
      perform public.notify_staff('健康診断：' || r.company_name || 'の回答が少なめです（' || r.cnt || '人／' || r.target_count || '人）',
        'ご担当者に、もう一度社内で声をかけてもらってください。管理画面に声かけの文面があります。', 'kenko', true);
      k := k + 1;
    end if;
  end loop;

  -- 締め切りを過ぎたら閉じて、報告書ができたことを知らせる
  for r in select c.*, (select count(*) from public.kenko_responses x where x.campaign_id = c.id) as cnt
             from public.kenko_campaigns c where c.status = 'open' and c.end_date < d loop
    update public.kenko_campaigns set status = 'closed', closed_at = now() where id = r.id;
    perform public.notify_staff('健康診断：' || r.company_name || 'の回答を締め切りました（' || r.cnt || '人／' || r.target_count || '人）',
      '報告書は管理画面でもう見られます。所見は次の月曜に自動で書き込まれます。', 'kenko', true);
    k := k + 1;
  end loop;

  -- 締め切りから5か月：1か月後に測り直す回を自動で用意する（会社には管理者から案内する）
  for r in select c.* from public.kenko_campaigns c
            where c.status = 'closed' and c.end_date <= d - 150
              and not exists (select 1 from public.kenko_campaigns x where x.previous_id = c.id) loop
    insert into public.kenko_campaigns (company_name, round, previous_id, target_count, departments,
        start_date, end_date, status, daily_wage, annual_salary, labels)
      values (r.company_name, r.round + 1, r.id, r.target_count, r.departments,
        greatest(d + 30, r.end_date + 180), greatest(d + 30, r.end_date + 180) + 14, 'draft',
        r.daily_wage, r.annual_salary, r.labels)
      returning id into v_new;
    perform public.notify_staff('健康診断：' || r.company_name || 'の測り直し（第' || (r.round + 1) || '回）を用意しました',
      to_char(greatest(d + 30, r.end_date + 180), 'FMMM月FMDD日') || 'から2週間で受付します。ご担当者に日程を伝えてください（日程は管理画面で変えられます）。',
      'kenko', true);
    k := k + 1;
  end loop;

  return jsonb_build_object('notified', k);
end $$;
revoke all on function public.kenko_daily() from public, anon, authenticated;

select cron.unschedule('kenko-daily') where exists (select 1 from cron.job where jobname = 'kenko-daily');
select cron.schedule('kenko-daily', '10 9 * * *', 'select public.kenko_daily()');

-- 管理者用の関数は、ログインしていない人（anon）からは呼べないようにする（回答の入口の2つだけ anon に開ける）
revoke execute on function public.kenko_counts() from anon, public;
revoke execute on function public.kenko_is_admin() from anon, public;
grant execute on function public.kenko_counts() to authenticated;
grant execute on function public.kenko_is_admin() to authenticated;
