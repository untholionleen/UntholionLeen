import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

const allowedOrigins = new Set(['https://untholionleen.github.io', 'http://localhost:5173'])
const baseCorsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') ?? ''
  const corsHeaders = { ...baseCorsHeaders, 'Access-Control-Allow-Origin': allowedOrigins.has(origin) ? origin : 'https://untholionleen.github.io' }
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, corsHeaders)
  if (!allowedOrigins.has(origin)) return json({ error: 'Origin not allowed' }, 403, corsHeaders)
  const authorization = req.headers.get('Authorization') ?? ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!token) return json({ error: 'Authentication required' }, 401, corsHeaders)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const publishableKey = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY')!
  const secretKey = Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!secretKey) return json({ error: 'Server invite credentials are not configured' }, 500, corsHeaders)

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: { user }, error: userError } = await userClient.auth.getUser(token)
  if (userError || !user) return json({ error: 'Invalid or expired session' }, 401, corsHeaders)
  const { data: role, error: roleError } = await userClient.from('site_roles').select('role').eq('user_id', user.id).maybeSingle()
  if (roleError) return json({ error: 'Unable to verify administrator role' }, 403, corsHeaders)
  if (!role || !['owner', 'admin'].includes(role.role)) return json({ error: 'Only site owners or administrators can invite users' }, 403, corsHeaders)

  let body: { email?: string; displayName?: string }
  try { body = await req.json() } catch { return json({ error: 'Invalid JSON body' }, 400, corsHeaders) }
  const email = String(body.email ?? '').trim().toLowerCase()
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return json({ error: 'Please provide a valid email address' }, 400, corsHeaders)
  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: 'https://untholionleen.github.io/UntholionLeen/',
    data: { display_name: String(body.displayName ?? '').slice(0, 60), invited_by: user.id },
  })
  if (error) return json({ error: error.message }, 400, corsHeaders)
  return json({ ok: true, userId: data.user?.id, email }, 200, corsHeaders)
})
function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
}
