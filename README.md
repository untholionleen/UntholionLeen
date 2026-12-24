# UL’s Blog

**UL’s Blog** is a personal digital space for thoughts, education, culture, integrated affairs, and a curated library of knowledge.

- **Live site:** https://untholionleen.github.io/UntholionLeen/
- **Repository:** https://github.com/untholionleen/UntholionLeen
- **Backend:** Supabase
- **Hosting:** GitHub Pages (GitHub Actions)
- **Brand mark:** white “UL” on a black field

> The interface takes inspiration from the information hierarchy and interaction patterns of modern microblogging products, while using original UL branding, layout details, copy, and implementation. It is not affiliated with X Corp.

## Product direction

The site is intentionally text-first. Navigation and section identity use words rather than icon-only controls so the interface remains legible across desktop browsers, tablets, and phones.

### Main spaces

| Space | Purpose |
| --- | --- |
| 首页 | Latest public posts, overview, quick links |
| 思想 | Essays, viewpoints, observations, reflections |
| 教育 | Courses, study notes, research training, learning milestones |
| 文化 | Reading, classical texts, Chaoshan culture, art and creative work |
| 综合事务 | Projects, plans, personal operations and daily records |
| 图书馆 | Papers, books, references, resources and knowledge indexes |
| 关于 UL | Public profile, education timeline and interests |
| OA 系统 | Authenticated publishing and account security entry |

### Visual language

- Pure black page background with white and restrained grey typography.
- White UL monogram on black for favicon and white UL monogram on dark surfaces.
- Three-column desktop composition: navigation rail, central timeline, discovery/sidebar column.
- Single-column mobile experience with a text-labelled bottom navigation.
- No icon-only section navigation.
- A two-second opening sequence: UL remains still for the first second, enlarges during the second second, then reveals the page.
- Reduced-motion preference is respected.

## Architecture

This is a static frontend designed for GitHub Pages. It does not require a Node.js server at runtime.

- `index.html`: application shell and accessible dialogs.
- `assets/site.css`: responsive design system and motion.
- `assets/site.js`: navigation, timeline, Supabase client, authentication and CRUD.
- `assets/ul-mark.svg`: monochrome brand asset.
- `.github/workflows/pages.yml`: GitHub Pages deployment workflow.
- `404.html`: static-host fallback.

Supabase JavaScript client is loaded from jsDelivr at the pinned version `2.121.0`. The project URL and **publishable** key are public browser configuration. No service-role or secret key is included in this repository.

## Supabase project

Project ref: `wzpysyebbhordwkfwmaw`

Project URL: `https://wzpysyebbhordwkfwmaw.supabase.co`

The current database already contains these public-schema tables:

- `profiles`
- `site_roles`
- `posts`
- `resources`
- `awards`
- `important_dates`
- `site_settings`
- `audit_logs`

RLS is enabled on these tables. Public feed queries are limited to rows with `visibility = 'public'` and `status = 'published'`. Authenticated users can create posts as themselves; private posts remain owner-scoped according to the existing policies.

### Authentication flows implemented in the client

1. **Confirm sign up** — email/password registration calls `auth.signUp` and returns to the GitHub Pages URL after email verification.
2. **Invite user** — the admin-only `invite-user` Edge Function validates the caller's JWT and database role before using the server-side service key to send an invitation.
3. **Magic link or OTP** — passwordless email sign-in uses `auth.signInWithOtp`; the email template determines whether a link or code is delivered.
4. **Change email address** — authenticated users request an email update; the new address must be verified according to the project's email-change confirmation setting.
5. **Reset password** — the app requests a recovery email and allows the user to set a new password after returning to the site.
6. **Reauthentication** — sensitive account changes call `auth.reauthenticate`; the emailed nonce is supplied to `updateUser` for the protected email/password change. The app does not treat the nonce as an ordinary sign-in OTP.

### Required Supabase Dashboard configuration

Set these values in **Authentication → URL Configuration**:

- Site URL: `https://untholionleen.github.io/UntholionLeen/`
- Redirect URL: `https://untholionleen.github.io/UntholionLeen/**`
- For local development only, add `http://localhost:*` if needed; remove it for production if it is no longer used.

In **Authentication → Sign In / Providers → Email**:

- Enable email provider.
- Enable **Confirm email** for sign-up.
- Keep passwordless email sign-in enabled.
- Set the email-change confirmation behavior deliberately; the recommended secure choice is to verify the new address (and, where available, both old and new addresses).

In **Authentication → Email Templates**, review all six templates:

- Confirm sign up
- Invite user
- Magic link or OTP
- Change email address
- Reset password
- Reauthentication

Use Supabase template variables such as `{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .SiteURL }}`, and `{{ .RedirectTo }}`; never paste a real token into a template. Supabase's built-in email service may restrict template customization on some newly created Free projects; configure custom SMTP if the Dashboard reports that restriction.

For production deliverability, configure a custom SMTP provider, test all six flows with real inboxes, and review email rate limits.

### Initial owner role

The owner account must have a trusted `owner` role in `site_roles` before it can use owner-only tools. The initial project currently contains one `member` role; do not assume it is the owner. After the owner has registered and confirmed their email, promote the exact verified account by matching its email in the Supabase SQL Editor. Never grant privileges based on editable `user_metadata`. The invite Edge Function validates the caller's JWT and `site_roles` on the server; database policies also use `site_roles`.

## GitHub Pages deployment

The workflow runs on pushes to `main` and manual dispatch.

1. Open repository **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` or run the workflow manually from **Actions**.
4. Wait for the deployment job to finish, then visit the Pages URL above.

GitHub Pages is static hosting: there is no server-side Next.js runtime, server-only environment variable, or private API key in the browser. Supabase supplies the backend services.

## Security notes

- Only the Supabase publishable key belongs in browser code.
- Never commit `service_role`, secret API keys, database passwords, access tokens, or SMTP credentials.
- Keep RLS enabled for every exposed table.
- Do not use `user_metadata` as an authorization source.
- The Supabase project currently reports **Leaked Password Protection Disabled**. The current Supabase documentation notes that leaked-password protection is available on Pro and above; enable it in Authentication password security settings if your plan supports it.
- Public GitHub Pages content is public. Do not store private documents or personal secrets in the repository.
- Before production use, test sign-up confirmation, password sign-in, magic link, OTP, invitation, email change, recovery, reauthentication, sign-out, and RLS boundaries.

## Roadmap

- OA visual content editor for profile, dates, awards, and resources.
- File library backed by private/public Supabase Storage buckets.
- Better post editing, drafts, categories and pagination.
- Calendar and countdown detail pages.
- Full accessibility, keyboard and screen-reader review.
- PWA install support after the core site is stable.

## Copyright

Copyright © 2026 UL’s Blog. All rights reserved.


## Authentication acceptance checklist

The frontend now includes the six requested entry points and flows: email-confirmed sign-up, owner/admin invitation, passwordless Magic Link or email OTP, verified email change, password recovery with a new-password screen, and reauthentication before sensitive account changes.

These flows also depend on project-level Supabase Auth settings that are not stored in Git:
- Set **Site URL** to `https://untholionleen.github.io/UntholionLeen/`.
- Add `https://untholionleen.github.io/UntholionLeen/**` to the allowed redirect URLs.
- Enable the Email provider and **Confirm email**.
- Enable passwordless email sign-in and choose the secure email-change confirmation behavior.
- Review the six email templates in Authentication → Email Templates. Use Supabase's built-in variables; never hard-code a token.
- Configure custom SMTP before public launch if the built-in email sender's restrictions or rate limits are insufficient.
- Test each flow with a separate test account and inbox before inviting real users.

GitHub Pages is a static host. All privileged operations must remain in Supabase Edge Functions or database policies; the browser must never receive a service-role or secret key.
