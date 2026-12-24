const PROJECT_URL = "https://wzpysyebbhordwkfwmaw.supabase.co";
const PUBLISHABLE_KEY = "sb_publishable_yMJlYGHOUwc7pBi6nWqZEg_8WWMHblV";
const SITE_URL = "https://untholionleen.github.io/UntholionLeen/";
const DEFAULT_IMAGE = SITE_URL + "assets/ul-mark.svg?v=7";

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch] as string));
}
function cleanText(value: unknown, max = 220): string {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function safeUrl(value: unknown): string {
  const candidate = String(value ?? "");
  return /^https:\/\//i.test(candidate) ? candidate : DEFAULT_IMAGE;
}
async function readPublicRow(table: string, filters: Record<string, string>, select: string) {
  const url = new URL(PROJECT_URL + "/rest/v1/" + table);
  url.searchParams.set("select", select);
  url.searchParams.set("limit", "1");
  for (const [key, value] of Object.entries(filters)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { apikey: PUBLISHABLE_KEY } });
  if (!response.ok) return null;
  const rows = await response.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}
function htmlResponse(title: string, description: string, image: string, canonical: string, redirect: string, kind: string) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeImage = escapeHtml(safeUrl(image));
  const safeCanonical = escapeHtml(canonical);
  const safeRedirect = escapeHtml(redirect);
  const page = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle} · UL’s Blog</title>
<meta name="description" content="${safeDescription}">
<link rel="canonical" href="${safeCanonical}">
<meta property="og:type" content="${kind === "post" ? "article" : "website"}">
<meta property="og:site_name" content="UL’s Blog">
<meta property="og:title" content="${safeTitle}">
<meta property="og:description" content="${safeDescription}">
<meta property="og:url" content="${safeCanonical}">
<meta property="og:image" content="${safeImage}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeTitle}">
<meta name="twitter:description" content="${safeDescription}">
<meta name="twitter:image" content="${safeImage}">
<meta http-equiv="refresh" content="1;url=${safeRedirect}">
</head><body style="margin:0;background:#000;color:#fff;font:16px system-ui,sans-serif;display:grid;min-height:100vh;place-items:center">
<main style="max-width:38rem;padding:2rem;text-align:center"><h1>${safeTitle}</h1><p>${safeDescription}</p><a style="color:#fff" href="${safeRedirect}">正在打开 UL’s Blog；点击此处继续</a></main>
<script>location.replace(${JSON.stringify(redirect)});</script></body></html>`;
  return new Response(page, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=180, s-maxage=300",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "content-security-policy": "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
function notFound() {
  return new Response("分享内容不存在或已撤回。", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
Deno.serve(async (request: Request) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") || "";
  let title = "UL’s Blog";
  let description = "个人综合数字门户，记录学习、文化、项目与知识资源。";
  let image = DEFAULT_IMAGE;
  let redirect = SITE_URL + "#home";
  if (kind === "media") {
    const code = url.searchParams.get("code") || "";
    if (!/^[a-f0-9]{16,24}$/i.test(code)) return notFound();
    const row = await readPublicRow("media_assets", {
      share_code: "eq." + code, is_public: "eq.true", deleted_at: "is.null",
    }, "title,caption,public_url,mime_type,media_kind,share_code,file_size");
    if (!row) return notFound();
    title = cleanText(row.title, 160);
    description = cleanText(row.caption || row.mime_type || "UL’s Blog 分享资源");
    image = row.media_kind === "image" ? safeUrl(row.public_url) : DEFAULT_IMAGE;
    redirect = SITE_URL + "#media-" + encodeURIComponent(row.share_code);
  } else if (kind === "post") {
    const id = url.searchParams.get("id") || "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
    const row = await readPublicRow("posts", {
      id: "eq." + id, visibility: "eq.public", status: "eq.published",
    }, "id,title,body,section,cover_url,published_at");
    if (!row) return notFound();
    title = cleanText(row.title || "UL’s Blog", 160);
    description = cleanText(row.body || "来自 UL’s Blog 的公开记录。");
    image = safeUrl(row.cover_url);
    redirect = SITE_URL + "#post-" + row.id;
  } else if (kind === "page") {
    const slug = url.searchParams.get("slug") || "";
    if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)) return notFound();
    const row = await readPublicRow("site_pages", {
      slug: "eq." + slug, is_public: "eq.true", status: "eq.published", deleted_at: "is.null",
    }, "slug,title,summary,cover_url,blocks,page_type,external_url");
    if (!row) return notFound();
    title = cleanText(row.title || "UL’s Blog", 160);
    description = cleanText(row.summary || "打开 UL’s Blog 页面。");
    image = safeUrl(row.cover_url || (Array.isArray(row.blocks) ? row.blocks.find((b: any) => b.type === "image")?.url : ""));
    redirect = row.page_type === "link" && /^https:\/\//i.test(row.external_url || "")
      ? row.external_url
      : SITE_URL + "#" + row.slug;
  } else {
    return notFound();
  }
  return htmlResponse(title, description, image, url.href, redirect, kind);
});
