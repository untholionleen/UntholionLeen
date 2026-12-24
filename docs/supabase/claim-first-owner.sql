-- UL’s Blog: claim the first Owner role.
-- Run ONLY after signing up and confirming the intended primary email.
-- Replace the placeholder with the exact email address you just verified.
do $$
declare
  target_email text := lower(trim('REPLACE_WITH_YOUR_SIGNUP_EMAIL'));
  target_user_id uuid;
  existing_owner_count integer;
begin
  if target_email = '' or target_email = 'replace_with_your_signup_email' then
    raise exception 'Please replace the email placeholder first.';
  end if;
  select count(*) into existing_owner_count from public.site_roles where role = 'owner';
  if existing_owner_count > 0 then
    raise exception 'An Owner already exists. Stop and use the Owner-managed role process.';
  end if;
  select id into target_user_id from auth.users
  where lower(email) = target_email and email_confirmed_at is not null
  limit 1;
  if target_user_id is null then
    raise exception 'No confirmed Auth user found for this email. Complete signup confirmation first.';
  end if;
  insert into public.site_roles(user_id, role) values (target_user_id, 'owner')
  on conflict (user_id) do update set role = 'owner';
end $$;
select r.role, p.display_name, u.email
from public.site_roles r
join auth.users u on u.id = r.user_id
left join public.profiles p on p.id = r.user_id
where r.role = 'owner';
