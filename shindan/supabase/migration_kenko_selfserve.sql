-- 健康と働き方の診断：会社のご担当者が自分で申し込み・配布・報告書の受け取りまで行う（2026-11-27 安部さん指示「なんで俺が押さないといけないの」）
-- ・申し込みページ（/kenkou-keiei/apply）→ kenko_apply が回を作り、ご担当者ページの合言葉（manage_token）を返す
-- ・ご担当者ページ（/kenkou-keiei/manage?t=合言葉）→ kenko_manage で回の一覧・回答数、kenko_manage_report で締め切った回の答え（自由記述なし・5人以上）
-- ・測り直しの回（kenko_daily が作る）も同じ合言葉を引き継ぐので、同じご担当者ページに出る

alter table public.kenko_campaigns
  add column if not exists manage_token text,
  add column if not exists contact_name text check (contact_name is null or char_length(contact_name) <= 60),
  add column if not exists contact_email text check (contact_email is null or char_length(contact_email) <= 254),
  add column if not exists source text not null default 'admin' check (source in ('admin', 'self'));
create index if not exists kenko_campaigns_manage_idx on public.kenko_campaigns (manage_token);

-- 申し込み（ログイン不要）
create or replace function public.kenko_apply(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Tokyo')::date;
  v_company text := btrim(coalesce(p->>'company', ''));
  v_name text := btrim(coalesce(p->>'name', ''));
  v_email text := lower(btrim(coalesce(p->>'email', '')));
  v_target int := nullif(p->>'target', '')::int;
  v_start date := coalesce(nullif(p->>'start', '')::date, d);
  v_weeks int := coalesce(nullif(p->>'weeks', '')::int, 2);
  v_depts text[];
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_code text;
begin
  if char_length(v_company) not between 1 and 100 then raise exception 'company'; end if;
  if char_length(v_name) not between 1 and 60 then raise exception 'name'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then raise exception 'email'; end if;
  if v_target is null or v_target not between 5 and 5000 then raise exception 'target'; end if;
  if v_start < d or v_start > d + 90 then raise exception 'start'; end if;
  if v_weeks not between 1 and 4 then raise exception 'weeks'; end if;
  if (p->'consent')::boolean is distinct from true then raise exception 'consent'; end if;
  select coalesce(array_agg(x), '{}') into v_depts
    from (select btrim(value) as x from jsonb_array_elements_text(coalesce(p->'departments', '[]'::jsonb))
           where btrim(value) <> '' limit 40) t;
  if exists (select 1 from unnest(v_depts) x where char_length(x) > 30) then raise exception 'departments'; end if;
  -- いたずら対策：同じメールは1日3件、全体で1日30件まで
  if (select count(*) from public.kenko_campaigns where contact_email = v_email and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.kenko_campaigns where source = 'self' and created_at > now() - interval '1 day') >= 30 then
    raise exception 'limit';
  end if;
  insert into public.kenko_campaigns (company_name, target_count, departments, start_date, end_date, status,
      manage_token, contact_name, contact_email, source, labels)
    values (v_company, v_target, v_depts, v_start, v_start + v_weeks * 7 - 1,
      case when v_start <= d then 'open' else 'draft' end,
      v_token, v_name, v_email, 'self',
      (select labels from public.kenko_campaigns where labels is not null order by created_at desc limit 1))
    returning code into v_code;
  perform public.notify_staff('健康診断：' || v_company || 'から申し込みがありました（' || v_target || '人）',
    'ご担当者が QR の配布まで自分で進めます。安部さんの作業はありません。', 'kenko', true);
  return jsonb_build_object('token', v_token, 'code', v_code);
end $$;

-- ご担当者ページ：その会社の回の一覧（合言葉を知っている人だけ）
create or replace function public.kenko_manage(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'code', c.code, 'company', c.company_name, 'round', c.round, 'target', c.target_count,
      'start', c.start_date, 'end', c.end_date, 'status', c.status, 'contact', c.contact_name,
      'n', (select count(*) from public.kenko_responses r where r.campaign_id = c.id),
      'has_commentary', c.commentary is not null) order by c.round desc), '[]'::jsonb)
  from public.kenko_campaigns c
  where p_token ~ '^[0-9a-f]{64}$' and c.manage_token = p_token
$$;

-- ご担当者ページの報告書：締め切った回・5人以上のときだけ。自由記述は渡さない
create or replace function public.kenko_manage_report(p_token text, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.kenko_campaigns; pc public.kenko_campaigns; n int;
begin
  select * into c from public.kenko_campaigns where id = p_id and manage_token = p_token and p_token ~ '^[0-9a-f]{64}$';
  if c.id is null then raise exception 'not found'; end if;
  select count(*) into n from public.kenko_responses where campaign_id = c.id;
  if c.status <> 'closed' or n < 5 then raise exception 'not ready'; end if;
  select * into pc from public.kenko_campaigns where id = c.previous_id and manage_token = p_token and status = 'closed';
  return jsonb_build_object(
    'camp', jsonb_build_object('id', c.id, 'company_name', c.company_name, 'round', c.round, 'target_count', c.target_count,
      'departments', to_jsonb(c.departments), 'start_date', c.start_date, 'end_date', c.end_date,
      'daily_wage', c.daily_wage, 'annual_salary', c.annual_salary, 'commentary', c.commentary),
    'responses', (select coalesce(jsonb_agg(jsonb_build_object('answers', r.answers - 'comment')), '[]'::jsonb)
                    from public.kenko_responses r where r.campaign_id = c.id),
    'prev', case when pc.id is null then null else jsonb_build_object(
      'camp', jsonb_build_object('id', pc.id, 'company_name', pc.company_name, 'round', pc.round, 'target_count', pc.target_count,
        'start_date', pc.start_date, 'end_date', pc.end_date, 'daily_wage', pc.daily_wage, 'annual_salary', pc.annual_salary),
      'responses', (select coalesce(jsonb_agg(jsonb_build_object('answers', r.answers - 'comment')), '[]'::jsonb)
                      from public.kenko_responses r where r.campaign_id = pc.id)) end);
end $$;

grant execute on function public.kenko_apply(jsonb) to anon, authenticated;
grant execute on function public.kenko_manage(text) to anon, authenticated;
grant execute on function public.kenko_manage_report(text, uuid) to anon, authenticated;

-- 測り直しの回も同じご担当者ページに出るよう、合言葉と担当者を引き継ぐ（kenko_daily の作り直し）
create or replace function public.kenko_daily() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Tokyo')::date;
  r record; k int := 0;
begin
  for r in select * from public.kenko_campaigns where status = 'draft' and start_date <= d loop
    update public.kenko_campaigns set status = 'open' where id = r.id;
    if r.source = 'admin' then
      perform public.notify_staff('健康診断：' || r.company_name || '（第' || r.round || '回）の受付が始まりました',
        '管理画面で QR コードのお知らせを出し、会社のご担当者に送ってください。締め切りは ' || to_char(r.end_date, 'FMMM月FMDD日') || 'です。', 'kenko', true);
    end if;
    k := k + 1;
  end loop;

  for r in select c.*, (select count(*) from public.kenko_responses x where x.campaign_id = c.id) as cnt
             from public.kenko_campaigns c
            where c.status = 'open' and d >= c.start_date + (c.end_date - c.start_date) / 2 and d < c.end_date loop
    if r.cnt * 2 < r.target_count and r.source = 'admin' and public.auto_once('kenko-low:' || r.id) then
      perform public.notify_staff('健康診断：' || r.company_name || 'の回答が少なめです（' || r.cnt || '人／' || r.target_count || '人）',
        'ご担当者に、もう一度社内で声をかけてもらってください。管理画面に声かけの文面があります。', 'kenko', true);
      k := k + 1;
    end if;
  end loop;

  for r in select c.*, (select count(*) from public.kenko_responses x where x.campaign_id = c.id) as cnt
             from public.kenko_campaigns c where c.status = 'open' and c.end_date < d loop
    update public.kenko_campaigns set status = 'closed', closed_at = now() where id = r.id;
    perform public.notify_staff('健康診断：' || r.company_name || 'の回答を締め切りました（' || r.cnt || '人／' || r.target_count || '人）',
      case when r.source = 'self' then 'ご担当者ページに報告書が出ました。所見は次の月曜に自動で入ります。安部さんの作業はありません。'
           else '報告書は管理画面でもう見られます。所見は次の月曜に自動で書き込まれます。' end, 'kenko', true);
    k := k + 1;
  end loop;

  for r in select c.* from public.kenko_campaigns c
            where c.status = 'closed' and c.end_date <= d - 150
              and not exists (select 1 from public.kenko_campaigns x where x.previous_id = c.id) loop
    insert into public.kenko_campaigns (company_name, round, previous_id, target_count, departments,
        start_date, end_date, status, daily_wage, annual_salary, labels, manage_token, contact_name, contact_email, source)
      values (r.company_name, r.round + 1, r.id, r.target_count, r.departments,
        greatest(d + 30, r.end_date + 180), greatest(d + 30, r.end_date + 180) + (r.end_date - r.start_date), 'draft',
        r.daily_wage, r.annual_salary, r.labels, r.manage_token, r.contact_name, r.contact_email, r.source);
    perform public.notify_staff('健康診断：' || r.company_name || 'の測り直し（第' || (r.round + 1) || '回）を用意しました',
      to_char(greatest(d + 30, r.end_date + 180), 'FMMM月FMDD日') || 'から受付します。'
        || case when r.source = 'self' then 'ご担当者ページに QR が出ます。' else 'ご担当者に日程を伝えてください。' end, 'kenko', true);
    k := k + 1;
  end loop;
  return jsonb_build_object('notified', k);
end $$;
revoke all on function public.kenko_daily() from public, anon, authenticated;
