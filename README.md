# UL’s Blog

A personal digital hub with a dark, X-inspired three-column interface, responsive navigation, Supabase authentication and five content spaces.

- **Live rebuild branch:** `redesign/uls-blog-foundation`
- **Stack:** self-contained HTML/CSS/JavaScript frontend + Supabase Auth/Postgres
- **Hosting:** GitHub Pages via the Actions workflow
- **Supabase project:** `wzpysyebbhordwkfwmaw`

To enable deployment, go to **Settings → Pages** and select **GitHub Actions** as the deployment source. The expected site URL is `https://untholionleen.github.io/UntholionLeen/`.

The browser uses the Supabase publishable key. It is intended for public clients; RLS is the data access boundary. Never add a Supabase secret/service-role key, database password or SMTP credential to the repository.

Database tables and the protected `invite-user` Edge Function are already provisioned on Supabase. Before real-world email flows can be tested, configure the Auth Site URL/redirect allow-list, email templates and custom SMTP as described in the project handoff.
