# UL’s Blog

**UL’s Blog** is a personal digital hub combining a public profile, knowledge library, learning space and private OA workspace.

- **Repository:** https://github.com/untholionleen/UntholionLeen
- **GitHub Pages:** https://untholionleen.github.io/UntholionLeen/
- **Backend:** Supabase project `wzpysyebbhordwkfwmaw`
- **Hosting:** GitHub Pages via GitHub Actions
- **Brand:** white UL monogram on a black field
- **Primary language:** Simplified Chinese, with English brand metadata where useful

> UL’s Blog uses an original implementation inspired by the information hierarchy and interaction conventions of contemporary microblogging interfaces. It is an independent project and is not affiliated with X Corp. It does not use X trademarks, proprietary assets or copied source code.

## Product principles

1. **A public-facing personal site and a private workbench in one system.**
2. **Five content spaces:** 思想、教育、文化、综合事务、图书馆.
3. **Text-first navigation:** all primary sections have readable labels; no icon-only section navigation.
4. **Responsive first:** desktop three-column composition; compact tablet layout; mobile single-column feed with labelled navigation.
5. **Privacy by default:** profile fields, dates, certificates, contact methods and files must have independent visibility controls before public release.
6. **Content administration without coding:** the long-term OA editor uses structured forms, previews, approval, version history and a recycle bin—not arbitrary HTML/JavaScript editing.
7. **Static hosting, managed backend:** GitHub Pages serves the browser application; Supabase handles identity, database, storage and privileged Edge Functions.

## Interface

- Black canvas, white primary text and restrained grey secondary text.
- Desktop three-column layout: left navigation, central feed, right discovery/sidebar.
- Mobile layout prioritizes the central feed and text-labelled bottom navigation.
- White UL mark on black, shared by favicon, opening screen and account avatar.
- Opening sequence: UL remains still for 1 second, enlarges during the next 1 second, then reveals the site. Reduced-motion preferences are respected.
- No icon-only labels for major sections.

## Site map

The complete planned page tree is maintained in [docs/INFORMATION-ARCHITECTURE.md](docs/INFORMATION-ARCHITECTURE.md).

| Main space | Scope |
| --- | --- |
| 首页 | Personal overview, public timeline, profile, important dates, honors, site map and contact links |
| 思想 | Overall thought and spiritual core; Chinese traditional thought and classic texts |
| 教育 | Primary, secondary, higher and continuing education |
| 文化 | Chaoshan culture; entertainment and creative work |
| 综合事务 | Enterprise services, personal development and integrated services |
| 图书馆 | Knowledge database, research references and download center |
| OA 系统 | Account, publishing, profile/content management, review and administration |

Each major section is intended to contain its own separately addressable subpages. The current deployed frontend is an initial feed-and-navigation foundation; the complete module-specific pages and full visual OA CMS remain staged work and are not represented as finished features.

## Personal profile source

The profile content is based on the user's supplied presentation, **《灵感渲染图.pptx》**, including:
- Public name and English project identity.
- Personal introduction and self-description.
- Education history and personal motto.
- Important dates, honors, site map and contact section.

The presentation is the content source, not a blanket publication authorization. Date of birth, detailed school history, company roles, private contact methods, social QR codes and certificate originals must each have an explicit visibility decision. Original PPT images should be extracted and reviewed before being added to the public repository; no replacement stock or generated portrait should be substituted for an original personal photo.

## Current implementation

- `index.html`: app shell, labelled navigation, feed, dialogs and forms.
- `assets/site.css`: black visual system, responsive layout and opening animation.
- `assets/site.js`: routing, feed rendering, Supabase client, auth entry points and basic post actions.
- `assets/ul-mark.svg`: UL monochrome mark.
- `.github/workflows/pages.yml`: GitHub Pages build and deployment workflow.
- `404.html`: static-host fallback.

### Current functional baseline

- Public feed reads published public posts.
- Signed-in users can publish posts to one of the five spaces.
- Basic profile, date and award side panels.
- Login, sign-up, passwordless email sign-in, password recovery, email change and reauthentication UI.
- Owner/admin invitation entry point backed by the deployed `invite-user` Edge Function.
- Supabase RLS is enabled on the existing public tables and storage object access is policy-controlled.

### Not yet a complete production OA

The following must not be treated as complete until implemented and tested:
- Full visual CMS for all profile fields, home content, awards, dates, contact links and module pages.
- Independent public/member/private visibility and approval workflow for every content type.
- Draft review, version history, rollback and recycle bin.
- Full member, role and delegated-admin management UI.
- Complete page tree and individual subpages for every planned subsection.
- File upload/download interface, document preview and resource catalogue.
- Calendar with verified lunar, solar-term and official holiday data.
- Full audit-log write path and tamper-resistant operational logging.
- PWA installation and native Android/iOS/desktop packages.

## Supabase configuration

Project ref: `wzpysyebbhordwkfwmaw`

Project URL: `https://wzpysyebbhordwkfwmaw.supabase.co`

The browser uses the **publishable** key only. Publishable keys are designed for public clients; they are not authorization. Authorization must be enforced by RLS and server-side Edge Functions.

Never put any of the following in this repository or browser bundle:
- Supabase secret API key.
- Legacy `service_role` key.
- Database password.
- SMTP credentials.
- Personal access tokens or private signing secrets.

The current schema includes `profiles`, `site_roles`, `posts`, `resources`, `awards`, `important_dates`, `site_settings` and `audit_logs`. RLS is enabled. Review all policies whenever new tables, views, RPCs or storage buckets are added.

## Authentication: six requested flows

The frontend includes entry points for all six flows, but a complete authentication launch also requires project-level Auth configuration, email templates, redirect allow-list settings and real inbox tests.

1. **Confirm sign up** — registration requests email confirmation; the confirmation redirect must point back to this GitHub Pages site.
2. **Invite user** — invitation is performed by the `invite-user` Edge Function after verifying the caller's JWT and `owner`/`admin` role.
3. **Magic link or OTP** — passwordless email sign-in supports the link/code experience.
4. **Change email address** — authenticated account change requires reauthentication and email verification according to the project's setting.
5. **Reset password** — recovery email returns to the site and opens the new-password form.
6. **Reauthentication** — a reauthentication nonce is required before sensitive account changes.

See [docs/SECURITY-AUTH.md](docs/SECURITY-AUTH.md) for the dashboard checklist and acceptance tests. The available project connector does not expose the hosted Auth dashboard's email-template and URL-configuration controls; those dashboard settings still require owner-side verification.

## GitHub Pages deployment

The repository includes a GitHub Actions workflow that validates `assets/site.js`, uploads the static site and deploys it to Pages.

1. Open repository **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` or run the Pages workflow manually from **Actions**.
4. Confirm the deployment job is green before using the public URL.

GitHub Pages is static hosting. It cannot run a private Node server or hide secrets in runtime environment variables. Supabase supplies backend capabilities.

## Security and privacy

- RLS on all exposed tables; ownership checks must accompany authenticated-role checks.
- Never authorize using user-editable `user_metadata`.
- Keep privileged work in Edge Functions or carefully scoped database policies.
- Keep private files in private Storage buckets and issue short-lived signed URLs when needed.
- Apply validation, rate limits and audit events to privileged operations.
- Use reauthentication and, where practical, MFA for sensitive operations.
- Public repository and Pages content are public. Never commit personal documents, original certificate scans, private QR codes or private contact details without an explicit publication decision.
- No website can guarantee absolute protection from intrusion, tampering or AI scraping. The project aims to reduce attack surface and make unauthorized changes detectable and recoverable.

## Multi-device roadmap

1. **Web / PWA:** establish the complete responsive web experience first.
2. **Android / iOS:** package the stable web application with platform-specific secure storage, notifications and file access where needed.
3. **Windows / macOS:** desktop wrapper after the web workflows are stable.
4. **ISO:** a separate offline/live environment project; it is not a normal website package and requires a defined boot, storage, update and recovery model.

All clients should reuse the same Supabase identity, data model and authorization policies.

## Development and release policy

- Keep the current black X-inspired visual direction unless the owner explicitly approves a visual revision.
- Preserve the UL identity and readable text navigation.
- Do not publish unreviewed personal information.
- Keep package and CDN versions pinned; test changes before release.
- Document unfinished functionality honestly; do not display mock data as real records.

## Copyright

Copyright © 2026 UL’s Blog. All rights reserved.
