# UL’s Blog

**UL’s Blog** is an independent personal digital hub for thoughts, education, culture, everyday affairs, and a curated personal library. It uses an original dark interface inspired by familiar social-feed patterns. It does not use X trademarks, proprietary assets, or copied private systems.

- **Repository:** https://github.com/untholionleen/UntholionLeen
- **Live site:** https://untholionleen.github.io/UntholionLeen/
- **Hosting:** GitHub Pages + GitHub Actions
- **Backend:** Supabase
- **Project identity:** Untholionleen

## Product vision

UL’s Blog is a personal digital home: a place to publish ideas, preserve learning records, organize cultural interests, manage personal projects, and build a searchable personal archive.

| Section | Purpose |
| --- | --- |
| Home | Unified public timeline and entry point |
| Thoughts | Reflections, essays, and personal notes |
| Education | Learning records, study notes, and academic milestones |
| Culture | Reading, media, art, and cultural collections |
| Affairs | Personal projects and everyday organization |
| Library | Curated resources and knowledge materials |
| Profile | Public-facing identity and personal archive |
| Account & Security | Registration, sign-in, password recovery, email verification, and reauthentication |

## Interface and experience

- Original monochrome dark visual system with high contrast and restrained surfaces.
- Responsive three-column desktop layout and compact mobile navigation.
- Sticky translucent feed header, hover feedback, modal workflows, and toast notifications.
- Intro animation: the UL monogram appears on a black screen, scales up, and transitions into the main site.
- Respects `prefers-reduced-motion` for visitors who request less animation.
- Keyboard-operable controls and semantic labels.

## Technology and hosting

- Static HTML, CSS, and JavaScript ES modules.
- Supabase JavaScript client.
- Supabase Auth, Postgres, Row Level Security, Storage, and Edge Functions.
- GitHub Actions publishes the static repository root to GitHub Pages.

GitHub Pages serves static files only. Identity, database access, file storage, and trusted administrative actions are provided by Supabase. This project does not require Vercel or a Next.js server runtime.

## Supabase project

Project URL: `https://wzpysyebbhordwkfwmaw.supabase.co`

The browser uses a Supabase **publishable key** only. Publishable keys are designed to be visible in browser applications; access must be protected by Row Level Security and server-side Edge Functions. Never commit a Supabase secret key, service-role key, database password, SMTP password, or any other private credential.

Current database foundation:

- `profiles`: public profile metadata.
- `site_roles`: owner, admin, editor, and member role registry.
- `posts`: public/private posts across the five content sections.
- `resources`: personal resource metadata.
- `awards`: achievements and certificates.
- `important_dates`: important dates and milestones.
- `site_settings`: site configuration.
- `audit_logs`: administrative activity records.

RLS is enabled on the current public tables. Review policies before adding new tables or exposing new data. Client-side hidden buttons are not authorization; enforce every permission in RLS or a trusted Edge Function.

## Authentication flows

The front end is wired for these Supabase Auth flows:

1. **Confirm sign up** — email/password registration sends a confirmation email.
2. **Invite user** — an owner/admin invokes the protected `admin-invite` Edge Function. The service credential stays server-side.
3. **Magic link / OTP** — passwordless email sign-in uses Supabase `signInWithOtp`. The email template determines whether the user receives a link or a numeric OTP.
4. **Change email address** — a signed-in user requests a new address and confirms it through the email sent by Supabase.
5. **Reset password** — a recovery email returns the user to the site to set a new password.
6. **Reauthentication** — sensitive email/password changes require a fresh reauthentication OTP first.

### Required Supabase Dashboard configuration

Open Supabase Dashboard → Authentication:

- Set **Site URL** to `https://untholionleen.github.io/UntholionLeen/`.
- Add `https://untholionleen.github.io/UntholionLeen/**` to the redirect URL allow list.
- Enable email sign-ups and **Confirm email**.
- Ensure email OTP / Magic Link is enabled.
- Review all six email templates: Confirm sign up, Invite user, Magic link or OTP, Change email address, Reset password, and Reauthentication.
- Configure custom SMTP before inviting real users or opening registration widely. The default email service may be rate-limited and is intended for limited testing.
- Send a test message for each flow and verify that links return to the GitHub Pages URL.

Supabase documentation:
- [Authentication overview](https://supabase.com/docs/guides/auth)
- [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Passwordless email sign-in](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [User invitations](https://supabase.com/docs/guides/auth/users)

### First owner account

Create the intended owner account through the website and confirm its email. Then open Supabase Dashboard → Authentication → Users and copy that account's UUID. In SQL Editor, replace the placeholder below with that exact UUID:

```sql
begin;

insert into public.site_roles (user_id, role)
values ('REPLACE_WITH_OWNER_USER_UUID', 'owner')
on conflict (user_id) do update set role = 'owner';

-- Existing RLS admin policies also read the trusted app_metadata role claim.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = 'REPLACE_WITH_OWNER_USER_UUID';

commit;
```

Only grant these privileges to the intended owner. The site role controls the invitation UI and Edge Function; the trusted app_metadata claim is also required by the current admin RLS policies. Never grant either privilege from client-side code. Keep the UUID private.

## GitHub Pages deployment

The workflow at `.github/workflows/pages.yml` publishes the repository root when code is pushed to `main`.

One-time setup:

1. Open repository **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` or manually run the workflow from the Actions tab.
4. Wait for the Pages deployment job to complete.
5. Visit https://untholionleen.github.io/UntholionLeen/.

GitHub Pages on GitHub Free requires a public repository. The workflow uses official Pages actions and does not depend on Vercel.

## Current scope and roadmap

The current foundation includes the site shell, responsive navigation, intro animation, public post reading, signed-in post publishing, basic search, account workflows, and Supabase integration.

These features are **not yet complete** and must not be presented as working until separately implemented and tested:

- Persistent likes, reposts, bookmarks, replies, and notifications.
- Full profile editing and avatar upload.
- Resource manager with private file upload/download.
- Admin console for role management, audit review, and site configuration.
- Content editor with drafts, tags, media attachments, and moderation.
- Advanced search across all content types.

## Security principles

- Never expose secret/service-role keys in browser code or Git history.
- Keep RLS enabled and verify policies for every table and Storage bucket.
- Validate authorization inside Edge Functions; a hidden button is not a security boundary.
- Use private Storage buckets for private documents.
- Enable email confirmation, short-lived OTPs, and custom SMTP for production.
- Treat public posts and profile fields as intentionally public content.

## License and attribution

This repository is an independent personal project. Third-party libraries retain their own licenses. Do not add X branding, proprietary assets, or copied source code without permission.
