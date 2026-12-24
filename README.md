# UL’s Blog

**UL’s Blog** is an independent personal digital space for thoughts, education, culture, everyday affairs and a curated personal library. It adopts an original monochrome social-feed interface, with responsive three-column navigation and a restrained X-inspired interaction language. It does not use X trademarks, proprietary assets or copied source code.

- **Repository:** https://github.com/untholionleen/UntholionLeen
- **Live site:** https://untholionleen.github.io/UntholionLeen/
- **Hosting:** GitHub Pages + GitHub Actions
- **Backend:** Supabase
- **Brand:** UL’s Blog

## Product structure

| Area | Contents |
| --- | --- |
| Home | Personal introduction, five-section directory, important dates, honors, sitemap, contact entry and recent updates |
| Thoughts | Reflections, essays, notes and personal viewpoints |
| Education | Learning records, courses, study notes and academic milestones |
| Culture | Reading, media, art, music and cultural collections |
| Affairs | Personal projects, plans, schedules and everyday organization |
| Library | Documents, references, reading materials and knowledge resources |
| Profile | Biography, education timeline, interests and public-facing profile |
| OA System | Authorized content publishing and administrative entry |
| Account & Security | Sign-up confirmation, sign-in, Magic Link, OTP, invitations, password recovery, email changes and reauthentication |

## Personal profile source

The profile section is based on the information supplied in the original presentation, while the presentation's old visual design is intentionally not reused. It includes the supplied education timeline and interests. Public contact details are not invented; they can be added after the owner chooses which channels to publish.

## Interface

- Black background, high-contrast typography, monochrome surfaces and subtle borders.
- Responsive three-column desktop layout; compact mobile navigation.
- Sticky feed header, section navigation, search, modal account flows and toast feedback.
- Intro screen shows only **UL**, holds for three seconds, then zooms away to reveal the site.
- Honors, important dates and posts are read from Supabase.
- Respects `prefers-reduced-motion`.

## Technology

- Static HTML, CSS and JavaScript ES modules.
- Supabase JavaScript client v2.
- Supabase Auth, Postgres, RLS, Storage and Edge Functions.
- GitHub Actions publishes the repository root to GitHub Pages.
- No Vercel deployment or server-side Next.js runtime.

GitHub Pages is static hosting. Auth, database operations, storage and privileged actions are provided by Supabase. Never put service-role or secret keys in browser code.

## Supabase

Project URL: `https://wzpysyebbhordwkfwmaw.supabase.co`

The browser uses a Supabase publishable key only. Publishable keys are designed for client applications; RLS and server-side functions enforce access control.

Existing database foundation:
- `profiles`
- `site_roles`
- `posts`
- `resources`
- `awards`
- `important_dates`
- `site_settings`
- `audit_logs`

Existing RLS policies and Storage buckets were inspected before this deployment. Public profile metadata, public posts and explicitly public milestones are readable; private resources, documents and certificates are not public. Review every new policy before adding new tables.

## Authentication flows

The front end includes:
1. Confirm sign-up: email/password registration, with email confirmation handled by Supabase.
2. Invite user: calls the protected `admin-invite` Edge Function; only owner/admin roles are accepted.
3. Magic Link and email OTP: both use Supabase `signInWithOtp`; the active email template determines link vs numeric code.
4. Change email: requests an email update and requires Supabase confirmation.
5. Reset password: recovery email returns the user to a password update form.
6. Reauthentication: sends a verification OTP before sensitive account changes.

### Required Dashboard settings

Set these in Supabase Dashboard → Authentication → URL Configuration:
- Site URL: `https://untholionleen.github.io/UntholionLeen/`
- Redirect URL allow-list: `https://untholionleen.github.io/UntholionLeen/**`

Under Authentication → Sign In / Providers → Email:
- Enable email sign-ups.
- Enable **Confirm email**.
- Keep Magic Link / email OTP enabled.

Under Authentication → Email Templates, review all six templates:
- Confirm sign up
- Invite user
- Magic link or OTP
- Change email address
- Reset password
- Reauthentication

**Important plan limitation:** Supabase projects created on or after June 3, 2026 on the Free plan cannot customize hosted email templates using the built-in email service. A custom SMTP provider, Send Email Hook or eligible paid plan is required for customized templates. The default sender also has strict delivery/rate limits; configure custom SMTP before inviting real users or opening registration widely.

## GitHub Pages

The workflow `.github/workflows/pages.yml` deploys the repository root on pushes to `main`.

1. Open repository Settings → Pages.
2. Set Source to **GitHub Actions**.
3. Push to `main` or run the Pages workflow manually.
4. Wait for the deployment job to complete.
5. Visit https://untholionleen.github.io/UntholionLeen/.

GitHub Pages on GitHub Free requires a public repository. No Vercel account is needed.

## First owner account

Create the intended owner account on the site and confirm its email. Then use Supabase Dashboard → Authentication → Users to identify that account's UUID. Assign the owner role through the SQL Editor only after verifying the correct UUID. Never grant owner/admin from client-side code.

```sql
insert into public.site_roles (user_id, role)
values ('YOUR_VERIFIED_USER_UUID', 'owner')
on conflict (user_id) do update set role = 'owner';
```

For any privileged RLS policy that also checks trusted `app_metadata`, the same account must be granted the required trusted role from a secure administrative context. Do not use user-editable `user_metadata` for authorization.

## Scope and roadmap

This deployment provides the new site shell, home/profile sections, five content areas, public post reading, signed-in publishing, basic search, Supabase Auth flows and an OA entry for authorized editors/admins.

The following are separate implementation phases and are not represented as completed: persistent likes/reposts/bookmarks/replies/notifications, full profile editor, private resource upload manager, complete calendar and countdown editor, award/certificate manager, audit-log console, user/role management, moderation and advanced cross-content search.

## License and attribution

Independent personal project. Third-party libraries retain their own licenses. UL’s Blog is inspired by broad social-feed design patterns, not affiliated with or endorsed by X Corp.
