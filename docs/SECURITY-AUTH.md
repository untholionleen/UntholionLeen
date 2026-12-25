# UL’s Blog — Authentication and Security Launch Checklist

## Current architecture

- Browser client: Supabase JavaScript SDK with the project's publishable key.
- Identity provider: Supabase Auth.
- Database authorization: Postgres Row Level Security (RLS).
- Privileged invitation: deployed `invite-user` Edge Function, requiring a valid caller JWT and an `owner` or `admin` role.
- Hosting: GitHub Pages. No service-role key or database password belongs in the browser.

## Six required email workflows

| Supabase template | Purpose | Frontend entry point | Remaining project-side requirement |
| --- | --- | --- | --- |
| Confirm sign up | Verify email after registration | Sign up | Enable Email provider and Confirm email; set Site URL and redirect allow-list |
| Invite user | Invite a person to create an account | OA invitation | Confirm owner/admin role and invitation redirect allow-list |
| Magic link or OTP | Passwordless sign-in | Email sign-in | Enable email OTP/magic link and test template behavior |
| Change email address | Verify new email | Account security | Choose secure email-change confirmation behavior; test old/new inboxes |
| Reset password | Recover account | Reset password | Configure recovery redirect and test new-password return flow |
| Reauthentication | Verify identity before sensitive changes | Account security | Confirm reauthentication is enabled/working and nonce flow is tested |

The browser currently exposes the requested forms and calls. A frontend form alone does not prove that the hosted project's email settings are enabled or that messages reach inboxes.

## Dashboard settings to verify

In Supabase Dashboard → Authentication → URL Configuration:
- Site URL: `https://untholionleen.github.io/UntholionLeen/`
- Redirect allow-list: `https://untholionleen.github.io/UntholionLeen/**`

In Authentication → Sign In / Providers → Email:
- Email provider enabled.
- Confirm email enabled.
- Password sign-in enabled if desired.
- Email OTP/Magic Link enabled.
- Email-change verification behavior selected deliberately.

In Authentication → Email Templates, review all six templates:
- Confirm sign up
- Invite user
- Magic link or OTP
- Change email address
- Reset password
- Reauthentication

Use only Supabase template variables (for example `{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .SiteURL }}`, `{{ .RedirectTo }}`). Never insert a real verification token into a template.

For public production use, configure a custom SMTP sender, verify the sending domain, and test deliverability and rate limits. Built-in email sending may have plan-dependent limits.

## Role bootstrap

The database currently contains one `owner` role assignment. Before production use, verify through the account directory that this is the intended owner-controlled account. Do not promote another account or alter the owner assignment without confirming the exact account identity through a trusted process. Never use editable `user_metadata` as an authorization source.

## Security findings observed during initial review

- Supabase reports **Leaked Password Protection Disabled**. The current Supabase documentation says this feature is available on Pro and above; enable it if the project plan supports it.
- Four foreign keys were reported without covering indexes (audit_logs.actor_id, awards.owner_id, important_dates.owner_id, resources.owner_id). These are performance recommendations, not evidence of an access-control failure.
- Public profile reads and site settings should be reviewed to ensure no private fields or secrets are stored in publicly readable rows.
- Audit logs should not be treated as tamper-proof if ordinary users can write arbitrary audit events. Privileged audit events should be written by trusted server-side code.
- A public static website cannot keep browser code secret. Protect data through RLS, server-side checks, validation, rate limits and least privilege.

## Acceptance tests

Use separate test accounts and inboxes. Do not test with the owner's only account.

1. Sign up with a new email; verify the email; confirm the redirect returns to the Pages site.
2. Attempt sign-in before confirmation; confirm behavior matches the chosen setting.
3. Sign in with password.
4. Request a Magic Link; open it; verify the session.
5. Request an email OTP; verify the code; confirm it cannot be reused.
6. Request password reset; open the recovery link; set a new password; sign in with the new password.
7. Request an email change; verify the new address and confirm the old/new address behavior.
8. Trigger reauthentication; enter the nonce; change password/email; confirm an expired or reused nonce is rejected.
9. Attempt invitation as a member; expect denial.
10. Invite a test account as owner/admin; confirm the invitation link returns to the site.
11. Verify that one member cannot read or modify another member's private rows or files.
12. Verify public visitors can read only published public content.
13. Verify the site remains usable on desktop, tablet and mobile, including reduced-motion settings.

## Incident and recovery basics

- Revoke sessions after account compromise.
- Rotate any secret key that is accidentally exposed; never place it in GitHub.
- Restore content from versioned backups; do not rely on browser-side logs as forensic evidence.
- Keep an owner-controlled offline copy of schema/migrations and critical content.
