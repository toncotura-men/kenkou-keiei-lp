-- 手数料の率は、ログインした人（出店の申し込みをする人）にだけ見せる（2026-12-10 安部さん指示）
-- 送料の見積もり quote_cart は security definer なので、ログインしていなくても今までどおり動く
drop policy if exists settings_read on public.platform_settings;
create policy settings_read on public.platform_settings for select to authenticated using (true);
