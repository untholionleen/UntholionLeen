# UL’s Blog — Supabase Authentication Setup

Project ref: `wzpysyebbhordwkfwmaw`  
Website URL: `https://untholionleen.github.io/UntholionLeen/`

The six requested Auth flows are wired into the current website UI and Supabase client:

1. **Confirm sign up** — email/password registration with confirmation. Both the confirmation link and six-digit token can be supported by the supplied template.
2. **Invite user** — the account panel calls the protected `invite-user` Edge Function. Only a signed-in `owner` or `admin` can invite; the function validates the JWT and checks `public.site_roles` again on the server.
3. **Magic link or OTP** — passwordless sign-in for existing accounts (`shouldCreateUser: false`); template supports both link and six-digit code.
4. **Change email address** — `auth.updateUser({ email })`; the new address must be confirmed according to the project's secure email-change setting.
5. **Reset password** — `resetPasswordForEmail`, followed by the recovery session and `updateUser({ password })`.
6. **Reauthentication** — `auth.reauthenticate()` sends a nonce; the account security form passes that nonce to `updateUser` for the sensitive password change.

## 1. Configure URL allow-list

In Supabase Dashboard, open **Authentication → URL Configuration**.

Set **Site URL** to:

```
https://untholionleen.github.io/UntholionLeen/
```

Add these **Redirect URLs**:

```
https://untholionleen.github.io/UntholionLeen/**
http://localhost:5173/**
```

Keep the production URL exact. Add additional preview URLs only when needed.

## 2. Configure Auth provider

Open **Authentication → Sign In / Providers → Email**.

- Enable Email provider.
- Turn **Confirm email** ON.
- Keep secure email change confirmation ON (confirm both addresses, when available).
- Use at least 8-character passwords; consider a stronger password policy.
- Do not enable public account invitations or broad admin access in the browser.

## 3. Configure SMTP

This project was created on 2026-12-24. Supabase documentation currently notes that newer Free-plan projects cannot customize email templates with the built-in sender. The built-in sender is also restricted to pre-authorized organization addresses and is not intended for production delivery.

Set up a transactional email provider that offers SMTP (for example Resend, Postmark, AWS SES, SendGrid, or Brevo), verify a sending domain, publish its SPF/DKIM DNS records, then open **Authentication → SMTP Settings** and enter the provider's SMTP host, port, username, password, and verified From address.

Do not put SMTP credentials in this repository or the browser. Keep them only in the Supabase Dashboard/provider vault. Never send those credentials in chat.

## 4. Configure the six email templates

Open **Authentication → Email Templates** and use the subject/body in `supabase/email-templates.md`.

The Confirm sign up and Magic link or OTP templates include both `{{ .ConfirmationURL }}` and `{{ .Token }}` so users can use a link or six-digit code. Keep Supabase template variables unchanged.

## 5. Bootstrap the first site owner

After you have signed up and confirmed your own email, open **SQL Editor** and run `supabase/bootstrap-owner.sql` after replacing `REPLACE_WITH_YOUR_EMAIL` with the exact email address of your account.

New users automatically receive the restricted `member` role. This one-time SQL statement promotes only the account matching your email to `owner`. Do not expose this statement in the public browser UI.

After refreshing the site, the Account panel will show **邀请账户** for an owner/admin.

## 6. Verify the flows

Use a test inbox and check each flow:

- Register a test account → receive confirmation → confirm → sign in.
- Sign out → magic-link login → verify one-time link/code.
- Account → Change email → confirm the new address.
- Forgot password → open recovery email → set a new password.
- Account → Security → send reauthentication code → submit code with new password.
- As the owner, Account → Invite user → invite a separate test email.

Do not test repeated email sends rapidly: Auth rate limits apply.

## 7. Secrets and keys

The website contains only the Supabase **Publishable Key**. That key is intended for public clients. Database access is governed by RLS.

Never place a Supabase Secret Key / legacy service-role key, database password, personal access token, or SMTP password in HTML, JavaScript, GitHub, or a `NEXT_PUBLIC_*` variable.

The `invite-user` Edge Function uses its server-side environment key. Do not turn off JWT verification.
