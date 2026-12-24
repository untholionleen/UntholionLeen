-- UL's Blog initial application schema. Safe for a fresh public schema.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  username text unique,
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.site_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor', 'member')),
  created_at timestamptz not null default now()
);
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  section text not null default 'thoughts' check (section in ('thoughts', 'education', 'culture', 'affairs', 'library')),
  body text not null check (char_length(body) between 1 and 3000),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_created_at_idx on public.posts (author_id, created_at desc);
create index if not exists posts_section_created_at_idx on public.posts (section, created_at desc);

alter table public.profiles enable row level security;
alter table public.site_roles enable row level security;
alter table public.posts enable row level security;
revoke all on public.profiles, public.site_roles, public.posts from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to anon;
grant select on public.site_roles to authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "profiles are publicly readable" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "users create their own profile" on public.profiles;
create policy "users create their own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "users update their own profile" on public.profiles;
create policy "users update their own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists "users read their own role" on public.site_roles;
create policy "users read their own role" on public.site_roles for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "public can read public posts and authors can read private posts" on public.posts;
create policy "public can read public posts and authors can read private posts" on public.posts for select to anon, authenticated using (visibility = 'public' or (select auth.uid()) = author_id);
drop policy if exists "signed-in users create posts as themselves" on public.posts;
create policy "signed-in users create posts as themselves" on public.posts for insert to authenticated with check ((select auth.uid()) = author_id);
drop policy if exists "authors update their own posts" on public.posts;
create policy "authors update their own posts" on public.posts for update to authenticated using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);
drop policy if exists "authors delete their own posts" on public.posts;
create policy "authors delete their own posts" on public.posts for delete to authenticated using ((select auth.uid()) = author_id);
