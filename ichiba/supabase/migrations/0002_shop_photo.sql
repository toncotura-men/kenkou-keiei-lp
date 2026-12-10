-- 出店者の顔写真（2026-12-10 安部さん指示）。任意。
-- 写真はこのアプリの保存場所（product-images）に上げた物だけ。よそのサイトの画像は入れられない
alter table public.shops
  add column photo_url text check (photo_url is null or photo_url ~ '^https://[^/]+/storage/v1/object/public/product-images/'),
  add column photo_name text check (photo_name is null or char_length(photo_name) <= 30);
