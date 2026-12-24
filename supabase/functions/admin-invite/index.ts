import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const header = req.headers.get('Authorization');
  if (!header) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const caller = createClient(url, anon, { global: { headers: { Authorization: header } } });
  const { data: { user }, error: userError } = await caller.auth.getUser();
  if (userError || !user || user.app_metadata?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
  const { email, redirectTo } = await req.json();
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Valid email required' }, { status: 400 });
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: typeof redirectTo === 'string' ? redirectTo : undefined });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ invited: true, userId: data.user?.id });
});