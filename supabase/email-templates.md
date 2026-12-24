# UL’s Blog — Supabase Auth email templates

Paste these in Authentication → Email Templates. Keep every Supabase variable exactly as written.

## Confirm sign up
Subject: Confirm your UL’s Blog email

```html
<h2>Welcome to UL’s Blog</h2>
<p>Confirm your email address to finish creating your account.</p>
<p><a href="{{ .ConfirmationURL }}">Confirm email address</a></p>
<p>Or enter this one-time code on the site: <strong>{{ .Token }}</strong></p>
<p>If you did not create this account, you can ignore this email.</p>
```

## Invite user
Subject: You’re invited to UL’s Blog

```html
<h2>You’re invited to UL’s Blog</h2>
<p>An administrator invited you to join the personal digital hub.</p>
<p><a href="{{ .ConfirmationURL }}">Accept invitation and create your account</a></p>
```

## Magic link or OTP
Subject: Your UL’s Blog sign-in link

```html
<h2>Sign in to UL’s Blog</h2>
<p>Use this one-time link to sign in:</p>
<p><a href="{{ .ConfirmationURL }}">Sign in</a></p>
<p>Or enter this one-time code in the sign-in screen: <strong>{{ .Token }}</strong></p>
```

## Change email address
Subject: Confirm your new UL’s Blog email

```html
<h2>Confirm your new email address</h2>
<p>Confirm {{ .NewEmail }} as your new email address for UL’s Blog.</p>
<p><a href="{{ .ConfirmationURL }}">Confirm email change</a></p>
<p>If you did not request this change, secure your account immediately.</p>
```

## Reset password
Subject: Reset your UL’s Blog password

```html
<h2>Reset your password</h2>
<p>We received a request to reset your UL’s Blog password.</p>
<p><a href="{{ .ConfirmationURL }}">Choose a new password</a></p>
<p>If you did not request this, you can safely ignore this message.</p>
```

## Reauthentication
Subject: {{ .Token }} is your UL’s Blog verification code

```html
<h2>Verify it’s you</h2>
<p>Enter this one-time code to confirm a sensitive account change:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:8px">{{ .Token }}</p>
<p>If you did not request this code, do not share it with anyone.</p>
```
