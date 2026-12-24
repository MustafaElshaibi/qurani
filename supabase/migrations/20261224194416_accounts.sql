-- Accounts, roles and everything a listener keeps. Every table has row level security, and
-- each grant is written out, because new tables are closed to the API until one is given.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.app_role as enum ('editor', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text check (char_length(display_name) between 1 and 60),
  avatar_path text check (avatar_path like id::text || '/%'),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
create index user_roles_granted_by on public.user_roles (granted_by);

-- Reads the roles table past its own policies, so it stays outside the API and only ever
-- answers for the person asking. An admin can do whatever an editor can.
create function private.has_role(wanted public.app_role) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role in (wanted, 'admin')
  );
$$;
revoke execute on function private.has_role(public.app_role) from public;
grant execute on function private.has_role(public.app_role) to authenticated;

-- A profile appears with the account and follows its email address.
create function private.keep_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.profiles (id, email, display_name)
    values (
      new.id, new.email,
      nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 60), '')
    );
  else
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function private.keep_profile() from public;
create trigger profile_added after insert on auth.users for each row execute function private.keep_profile();
create trigger profile_email_changed after update of email on auth.users for each row
  when (old.email is distinct from new.email) execute function private.keep_profile();

-- What a listener keeps. `track` is the small description the player needs to play it again.
create domain public.track_info as jsonb check (jsonb_typeof(value) = 'object' and octet_length(value::text) < 2000);

create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  track_id text not null check (char_length(track_id) <= 60),
  track public.track_info not null,
  added_at timestamptz not null default now(),
  primary key (user_id, track_id)
);
create table public.playlists (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) <= 60),
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table public.playlist_tracks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  playlist_id text not null,
  track_id text not null check (char_length(track_id) <= 60),
  track public.track_info not null,
  position integer not null default 0,
  primary key (user_id, playlist_id, track_id),
  foreign key (user_id, playlist_id) references public.playlists (user_id, id) on delete cascade
);
create table public.listening (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  track_id text not null check (char_length(track_id) <= 60),
  track public.track_info not null,
  seconds integer not null default 0 check (seconds >= 0),
  heard_at timestamptz not null default now(),
  primary key (user_id, track_id)
);
create table public.verse_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  verse text not null check (verse ~ '^[0-9]{1,3}:[0-9]{1,3}$'),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  primary key (user_id, verse)
);
create table public.memorization (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  -- Verses known by heart, such as "1-7,12"
  verses text not null check (verses ~ '^[0-9]{1,3}(-[0-9]{1,3})?(,[0-9]{1,3}(-[0-9]{1,3})?)*$' and char_length(verses) <= 1200),
  level smallint not null default 0 check (level between 0 and 6),
  due_on date not null default current_date,
  primary key (user_id, surah)
);
create table public.khatmas (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  started_on date not null,
  days smallint not null check (days between 1 and 730),
  page smallint not null default 0 check (page between 0 and 604),
  completed smallint not null default 0 check (completed >= 0)
);
create table public.reading_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  pages smallint not null check (pages between 0 and 2000),
  primary key (user_id, day)
);
create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 4000)
);

-- Reciter photos and facts, shown to everyone and looked after by editors. The licence and the
-- source are required with a photo, so none can be shown without its credit.
create table public.reciter_profiles (
  reciter_id integer primary key,
  photo_path text,
  photo_focus text not null default '50% 20%' check (photo_focus ~ '^[0-9]{1,3}% [0-9]{1,3}%$'),
  photo_author text check (char_length(photo_author) <= 200),
  photo_license text check (char_length(photo_license) <= 60),
  photo_license_url text check (photo_license_url ~ '^https://'),
  photo_source text check (photo_source ~ '^https://'),
  featured smallint,
  hidden boolean not null default false,
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  check (photo_path is null or (photo_license is not null and photo_source is not null))
);
create index reciter_profiles_updated_by on public.reciter_profiles (updated_by);

-- Row level security -------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.reciter_profiles enable row level security;
revoke all on public.profiles, public.user_roles, public.reciter_profiles from anon, authenticated;

create policy "own profile, or any for an admin" on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select private.has_role('admin')));
create policy "change own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select on public.profiles to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;

-- Nobody can give themselves a role: only an admin adds one, and the first admin is added in
-- the database. An admin can't take their own roles away, so the site is never left without one.
create policy "own roles, or any for an admin" on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id or (select private.has_role('admin')));
create policy "admins give roles" on public.user_roles for insert to authenticated
  with check ((select private.has_role('admin')) and granted_by = (select auth.uid()));
create policy "admins take roles" on public.user_roles for delete to authenticated
  using ((select private.has_role('admin')) and user_id <> (select auth.uid()));
grant select, delete on public.user_roles to authenticated;
grant insert (user_id, role) on public.user_roles to authenticated;

create policy "everyone sees reciters" on public.reciter_profiles for select to anon, authenticated using (true);
create policy "editors add reciters" on public.reciter_profiles for insert to authenticated
  with check ((select private.has_role('editor')));
create policy "editors change reciters" on public.reciter_profiles for update to authenticated
  using ((select private.has_role('editor'))) with check ((select private.has_role('editor')));
create policy "editors remove reciters" on public.reciter_profiles for delete to authenticated
  using ((select private.has_role('editor')));
grant select on public.reciter_profiles to anon;
grant select, insert, update, delete on public.reciter_profiles to authenticated;

-- The same rule for everything personal: your own rows and nobody else's, admins included.
do $$
declare t text;
begin
  foreach t in array array['favorites', 'playlists', 'playlist_tracks', 'listening', 'verse_notes',
                           'memorization', 'khatmas', 'reading_days', 'user_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "only your own" on public.%I for all to authenticated
                    using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Storage -----------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('reciters', 'reciters', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', false, 1048576, array['image/jpeg', 'image/png', 'image/webp']);

create policy "editors keep reciter photos" on storage.objects for all to authenticated
  using (bucket_id = 'reciters' and (select private.has_role('editor')))
  with check (bucket_id = 'reciters' and (select private.has_role('editor')));
create policy "own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
