# UL’s Blog

X-inspired dark personal digital hub built with Next.js, React, TypeScript and Supabase. This is an original implementation inspired by common social-feed interaction patterns; it does not include X proprietary code, assets, ranking or backend systems.

## Run locally
Use Node.js 20.9+. Copy .env.example to .env.local and fill Supabase URL and Publishable Key. Run npm install and npm run dev.

## Supabase
Existing profiles/posts tables were preserved; schema changes are additive. Auth includes sign-up confirmation, password login, magic link/OTP, password recovery, email update and reauthentication. Admin invites use the admin-invite Edge Function and require a server-side service role secret plus app_metadata.role=admin. Add localhost and production callback URLs in Auth URL Configuration. Keep Confirm email enabled. Configure custom SMTP for reliable production mail. New Free projects created on/after 2026-06-03 cannot customize templates using the built-in sender.

## Deploy
Import this repository into Vercel and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.

## Roadmap
This is the first UI/auth foundation. Likes, reposts, DMs, notifications, rich-media uploads, search, moderation, admin console and complete content modules remain follow-up work.