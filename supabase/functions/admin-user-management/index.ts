import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.102.0";

const cors = {
  "Access-Control-Allow-Origin": "https://untholionleen.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\\s+/i, "");
    if (!token) return json({ error: "Unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration missing" }, 500);

    const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user }, error: userError } = await callerClient.auth.getUser(token);
    if (userError || !user) return json({ error: "Invalid session" }, 401);

    const adminClient = createClient(url, serviceKey);
    const { data: callerRole, error: roleError } = await adminClient
      .from("site_roles").select("role").eq("user_id", user.id).maybeSingle();
    if (roleError || !callerRole || !["owner", "admin"].includes(callerRole.role)) {
      return json({ error: "Forbidden" }, 403);
    }

    let body: Record<string, unknown>;
    try { body = await req.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const action = String(body.action || "");
    if (action === "list") {
      const page = Math.max(1, Math.min(10000, Number(body.page) || 1));
      const perPage = Math.max(1, Math.min(100, Number(body.perPage) || 100));
      const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
      if (error) return json({ error: error.message }, 400);
      const users = (data.users || []).map((item) => ({
        id: item.id,
        email: item.email || "",
        created_at: item.created_at,
        last_sign_in_at: item.last_sign_in_at || null,
        banned_until: item.banned_until || null,
        email_confirmed_at: item.email_confirmed_at || null,
      }));
      return json({ users, page, perPage, count: users.length });
    }

    if (action !== "suspend" && action !== "restore") return json({ error: "Unsupported action" }, 400);
    const userId = String(body.userId || "");
    if (!UUID.test(userId)) return json({ error: "A valid userId is required" }, 400);
    if (userId === user.id) return json({ error: "You cannot suspend or restore your own account here" }, 400);

    const { data: targetRole } = await adminClient.from("site_roles").select("role").eq("user_id", userId).maybeSingle();
    const target = targetRole?.role || "member";
    if (target === "owner") return json({ error: "Owner accounts are protected" }, 403);
    if (callerRole.role !== "owner" && target !== "member" && target !== "editor") {
      return json({ error: "Admins may only manage member and editor accounts" }, 403);
    }

    const { data: updated, error: updateError } = await adminClient.auth.admin.updateUserById(
      userId,
      { ban_duration: action === "suspend" ? "876000h" : "none" },
    );
    if (updateError) return json({ error: updateError.message }, 400);

    await adminClient.from("audit_logs").insert({
      actor_id: user.id,
      action: action === "suspend" ? "user_account_suspended" : "user_account_restored",
      target_table: "auth.users",
      target_id: userId,
      metadata: { target_role: target, email: updated.user?.email || "" },
    });

    return json({
      ok: true,
      user: {
        id: updated.user?.id,
        email: updated.user?.email || "",
        banned_until: updated.user?.banned_until || null,
      },
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});
