-- 健康と働き方のアンケート：申し込みは「受付」だけにし、HAKI pro が承認するまでアンケートを始められないようにする
-- （2026-12-01 安部さん指示「ちゃんとこちらに正規で申し込まないとできないようにして。担当の人が伺う」）
-- ・kenko_apply は回を「承認待ち（pending）」で作るだけ。QR は出ない（kenko_submit / kenko_campaign_info は open のときだけ受け付ける）
-- ・担当者が連絡して伺い、説明のあと、管理画面の「承認して受付を始める」で受付の日を決めると draft / open になる
-- ・ご担当者ページは、承認待ちの間「担当者からご連絡します」とだけ出す

alter table public.kenko_campaigns drop constraint if exists kenko_campaigns_status_check;
alter table public.kenko_campaigns add constraint kenko_campaigns_status_check
  check (status in ('pending', 'draft', 'open', 'closed'));

alter table public.kenko_campaigns
  add column if not exists contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  add column if not exists request_note text check (request_note is null or char_length(request_note) <= 1000),
  add column if not exists approved_at timestamptz;

create or replace function public.kenko_apply(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Asia/Tokyo')::date;
  v_company text := btrim(coalesce(p->>'company', ''));
  v_name text := btrim(coalesce(p->>'name', ''));
  v_email text := lower(btrim(coalesce(p->>'email', '')));
  v_phone text := btrim(coalesce(p->>'phone', ''));
  v_note text := nullif(btrim(coalesce(p->>'note', '')), '');
  v_target int := nullif(p->>'target', '')::int;
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if char_length(v_company) not between 1 and 100 then raise exception 'company'; end if;
  if char_length(v_name) not between 1 and 60 then raise exception 'name'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then raise exception 'email'; end if;
  if regexp_replace(v_phone, '[^0-9]', '', 'g') !~ '^[0-9]{10,11}$' or char_length(v_phone) > 30 then raise exception 'phone'; end if;
  if v_target is null or v_target not between 5 and 5000 then raise exception 'target'; end if;
  if v_note is not null and char_length(v_note) > 1000 then raise exception 'note'; end if;
  if (p->'consent')::boolean is distinct from true then raise exception 'consent'; end if;
  -- いたずら対策：同じメールは1日3件、全体で1日30件まで
  if (select count(*) from public.kenko_campaigns where contact_email = v_email and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.kenko_campaigns where source = 'self' and created_at > now() - interval '1 day') >= 30 then
    raise exception 'limit';
  end if;
  -- 受付の日は承認のときに決める。ここでは仮の日（今日から2週間）を入れておく
  insert into public.kenko_campaigns (company_name, target_count, departments, start_date, end_date, status,
      manage_token, contact_name, contact_email, contact_phone, request_note, source, labels)
    values (v_company, v_target, '{}', d, d + 13, 'pending',
      v_token, v_name, v_email, v_phone, v_note, 'self',
      (select labels from public.kenko_campaigns where labels is not null order by created_at desc limit 1));
  perform public.kenko_notify('アンケートの申し込み：' || v_company || '（' || v_target || '人）',
    '担当者から ' || v_name || ' 様（' || v_phone || '）に連絡し、伺う日を決めてください。説明のあと、この画面の「承認して受付を始める」で受付の日を決めると、ご担当者ページに QR が出ます。');
  return jsonb_build_object('token', v_token);
end $$;

grant execute on function public.kenko_apply(jsonb) to anon, authenticated;
