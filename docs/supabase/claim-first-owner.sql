-- UL's Blog: claim the first Owner role AFTER you have signed up and confirmed your email.
-- Replace the placeholder below with the exact email used for your first account.
-- Run this once in Supabase Dashboard > SQL Editor while signed in as the project owner.
do $$
declare
  owner_email text := lower(trim('REPLACE_WITH_YOUR_SIGNUP_EMAIL'));
  owner_user_id uuid;
begin
  if owner_email = '' or owner_email = 'replace_with_your_signup_email' then
    raise exception 'Please replace REPLACE_WITH_YOUR_SIGNUP_EMAIL with your signup email.';
  end if;

  select id into owner_user_id
  from auth.users
  where lower(email) = owner_email
    and email_confirmed_at is not null;

  if owner_user_id is null then
    raise exception 'No confirmed Auth user found for this email. Sign up and confirm the email first.';
  end if;

  if exists (select 1 from public.site_roles where role = 'owner' and user_id <> owner_user_id) then
    raise exception 'An Owner already exists. Stop and review site_roles before changing privileges.';
  end if;

  insert into public.site_roles (user_id, role)
  values (owner_user_id, 'owner')
  on conflict (user_id) do update set role = 'owner';
end $$;

-- Verify: this should return exactly your account with role = owner.
select sr.role, p.display_name, p.username
from public.site_roles sr
left join public.profiles p on p.id = sr.user_id
where sr.role = 'owner';
