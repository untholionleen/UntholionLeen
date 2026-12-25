-- UL’s Blog private editor autosave table
-- Already applied to the connected Supabase project; this file documents the live schema.
create table if not exists public.site_editor_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  draft_key text not null,
  entity_type text not null default 'site_page',
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_editor_drafts_user_key_unique unique (user_id, draft_key),
  constraint site_editor_drafts_key_length check (char_length(draft_key) between 1 and 180),
  constraint site_editor_drafts_payload_object check (jsonb_typeof(payload) = 'object')
);

alter table public.site_editor_drafts enable row level security;
revoke all on table public.site_editor_drafts from anon, authenticated;
grant select, insert, update, delete on table public.site_editor_drafts to authenticated;

drop policy if exists "drafts_select_own" on public.site_editor_drafts;
drop policy if exists "drafts_insert_own" on public.site_editor_drafts;
drop policy if exists "drafts_update_own" on public.site_editor_drafts;
drop policy if exists "drafts_delete_own" on public.site_editor_drafts;

create policy "drafts_select_own"
on public.site_editor_drafts for select to authenticated
using ((select auth.uid()) = user_id);

create policy "drafts_insert_own"
on public.site_editor_drafts for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "drafts_update_own"
on public.site_editor_drafts for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "drafts_delete_own"
on public.site_editor_drafts for delete to authenticated
using ((select auth.uid()) = user_id);

create index if not exists site_editor_drafts_updated_at_idx
on public.site_editor_drafts(user_id, updated_at desc);
