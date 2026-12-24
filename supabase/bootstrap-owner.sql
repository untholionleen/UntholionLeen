-- Run once in Supabase SQL Editor after you have signed up and confirmed your email.
-- Replace the placeholder with the exact email of the site owner account.
insert into public.site_roles (user_id, role)
select id, 'owner'
from auth.users
where lower(email) = lower('REPLACE_WITH_YOUR_EMAIL')
on conflict (user_id) do update set role = 'owner';
