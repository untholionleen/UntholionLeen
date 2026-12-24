# UL’s Blog

A personal digital hub with an original dark, X-inspired interface. It uses common social-feed design patterns without copying X trademarks, proprietary assets, or private systems.

## Hosting
This project is a static site for GitHub Pages. The workflow in `.github/workflows/pages.yml` publishes the repository root.

## Supabase
- Project URL: `https://wzpysyebbhordwkfwmaw.supabase.co`
- Browser key: Supabase publishable key only (safe for browser use when RLS is correctly configured).
- Never put a Supabase secret/service-role key in this repository.
- Auth flows: email/password sign-in, email confirmation on signup, magic link/OTP, password recovery, email update confirmation, reauthentication, password update, and admin invite via the deployed Edge Function.
- Public feed reads and signed-in post publishing use `public.posts`.

## Required Supabase Auth URL configuration
Set the Site URL to the final GitHub Pages URL and add that URL to Additional Redirect URLs. For this repository, the expected project URL is:
`https://untholionleen.github.io/UntholionLeen/`

Enable email confirmation. Configure SMTP before production use for dependable email delivery. Check the email templates for confirmation, invite, magic link, recovery, email change, and reauthentication.

## Scope
This is the first GitHub Pages static deployment foundation. Advanced social features such as likes, repost persistence, direct messages, notifications, moderation, and richer media workflows require additional database tables and policies before they can be enabled safely.
