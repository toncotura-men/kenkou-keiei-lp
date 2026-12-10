-- 出店者の商品は、写真を1枚以上入れないと審査に出せない（2026-12-10 安部さん指示）。下書きは写真なしで保存できる
alter table public.products add constraint products_shop_photo
  check (shop_id is null or status = 'draft' or cardinality(images) >= 1);
