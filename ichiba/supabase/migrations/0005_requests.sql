-- みんなのリクエスト（2026-12-11 安部さん指示「一般の人が、取扱ってほしい商品を投稿できるように」）
-- 会員が「こういう物がほしい」を書き、ほかの会員が「わたしも欲しい」を押す。出店中のお店が自分の商品で応える。
-- 書いた人の名前は外に出さない（画面では「会員の投稿」）。

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 40),
  body text check (body is null or char_length(body) <= 400),
  category text,
  status text not null default 'open' check (status in ('open','answered','hidden')),
  wants integer not null default 0,
  created_at timestamptz not null default now()
);
create index requests_list on public.requests(status, wants desc, created_at desc);

create table public.request_wants (
  request_id uuid not null references public.requests(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

create table public.request_answers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (request_id, shop_id)
);

-- 書きこみの見張り：1人1日10件まで。状態と「欲しい」の数は本人が変えられない
create or replace function public.guard_request() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not is_privileged() then
      new.status := 'open'; new.wants := 0; new.user_id := auth.uid();
      if (select count(*) from requests where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
        raise exception 'リクエストは1日10件までです';
      end if;
    end if;
  elsif not is_privileged() and coalesce(current_setting('ichiba.system', true), '') <> '1' then
    -- 本人が直せるのは文だけ
    if new.status is distinct from old.status or new.wants is distinct from old.wants or new.user_id is distinct from old.user_id then
      raise exception 'この項目は変えられません';
    end if;
  end if;
  return new;
end $$;
create trigger guard_request before insert or update on public.requests
  for each row execute function public.guard_request();

-- 「わたしも欲しい」の数をそろえる
create or replace function public.count_wants() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('ichiba.system', '1', true);
  update requests set wants = (select count(*) from request_wants where request_id = coalesce(new.request_id, old.request_id))
    where id = coalesce(new.request_id, old.request_id);
  perform set_config('ichiba.system', '', true);
  return null;
end $$;
create trigger count_wants after insert or delete on public.request_wants
  for each row execute function public.count_wants();

-- お店の答え：出店中（審査済み）の自分のお店だけ。商品はそのお店の公開中の物だけ。答えが付いたら「応えあり」
create or replace function public.guard_answer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from shops where id = new.shop_id and status = 'approved') then
    raise exception '出店中のお店だけが応えられます';
  end if;
  if new.product_id is not null and not exists (
    select 1 from products where id = new.product_id and shop_id = new.shop_id and status = 'published') then
    raise exception '自分のお店の公開中の商品を選んでください';
  end if;
  if not exists (select 1 from requests where id = new.request_id and status in ('open','answered')) then
    raise exception 'このリクエストには応えられません';
  end if;
  perform set_config('ichiba.system', '1', true);
  update requests set status = 'answered' where id = new.request_id and status = 'open';
  perform set_config('ichiba.system', '', true);
  return new;
end $$;
create trigger guard_answer before insert on public.request_answers
  for each row execute function public.guard_answer();

alter table public.requests enable row level security;
alter table public.request_wants enable row level security;
alter table public.request_answers enable row level security;

create policy requests_read on public.requests for select using (
  status in ('open','answered') or user_id = auth.uid() or is_admin());
create policy requests_insert on public.requests for insert with check (auth.uid() is not null and user_id = auth.uid());
create policy requests_update on public.requests for update using (user_id = auth.uid() or is_admin());
create policy requests_delete on public.requests for delete using (user_id = auth.uid() or is_admin());

create policy wants_self on public.request_wants for all
  using (user_id = auth.uid()) with check (user_id = auth.uid() and auth.uid() is not null);

create policy answers_read on public.request_answers for select using (true);
create policy answers_insert on public.request_answers for insert with check (owns_shop(shop_id));
create policy answers_delete on public.request_answers for delete using (owns_shop(shop_id) or is_admin());
