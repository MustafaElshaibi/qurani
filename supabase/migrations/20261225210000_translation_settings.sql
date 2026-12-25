-- Which translations the site and the app offer. Only administrators choose, and a translation
-- with no row here is shown. Safe to run more than once.
create table if not exists public.translation_settings (
  translation_id integer primary key check (translation_id > 0),
  hidden boolean not null default false
);

alter table public.translation_settings enable row level security;
revoke all on public.translation_settings from anon, authenticated;
grant select, insert, update on public.translation_settings to authenticated;
grant select on public.translation_settings to anon;

drop policy if exists "everyone sees translation settings" on public.translation_settings;
create policy "everyone sees translation settings" on public.translation_settings for select to anon, authenticated using (true);
drop policy if exists "admins add translation settings" on public.translation_settings;
create policy "admins add translation settings" on public.translation_settings for insert to authenticated
  with check ((select private.has_role('admin')));
drop policy if exists "admins change translation settings" on public.translation_settings;
create policy "admins change translation settings" on public.translation_settings for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));

notify pgrst, 'reload schema';
