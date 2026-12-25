import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const required = [
  'index.html',
  'admin/index.html',
  'admin/homepage.html',
  'admin/profile.html',
  'admin/homepage-media.html',
  'admin/dates.html',
  'admin/awards.html',
  'admin/social.html',
  'admin/brand.html',
  'admin/pages.html',
  'admin/content.html',
  'admin/media.html',
  'admin/accounts.html',
  'admin/system.html',
  'admin/cases.html',
  'admin/reviews.html',
  'admin/messages.html',
  'admin.html',
  'assets/site.js',
  'assets/site.css',
  'assets/ul-mark.svg',
  'assets/app-icon.svg',
  'manifest.webmanifest',
  'service-worker.js',
  'desktop/main.cjs',
  'desktop/package.json',
  'supabase/sql/site_editor_drafts.sql',
  'supabase/functions/admin-user-management/index.ts',
];
for (const path of required) {
  assert.ok(existsSync(new URL('../' + path, import.meta.url)), `missing required file: ${path}`);
}

const app = read('../assets/site.js');
assert.ok(app.includes('renderAdminPageMarkup'), 'admin routes renderer missing');
assert.ok(app.includes('brand-logo-lock'), 'fixed LOGO protection panel missing');
assert.ok(!app.includes('brand-logo-file') && !app.includes('brand-logo-url'), 'brand editor must not allow LOGO replacement');
assert.ok(app.includes('function persistPageDraftLocal'), 'local page draft persistence missing');
assert.ok(app.includes('function persistPageDraftCloud'), 'cloud page draft persistence missing');
assert.ok(app.includes("site_editor_drafts"), 'Supabase editor draft table binding missing');
assert.ok(app.includes('await restorePageDraft()'), 'editor recovery hook missing');
assert.ok(app.includes("editor.addEventListener('paste'"), 'clipboard image paste upload missing');
assert.ok(app.includes("clipboard.getData('text/html')"), 'HTML clipboard image extraction missing');
assert.ok(app.includes('clipboard-image-'), 'clipboard image conversion missing');
assert.ok(app.includes('网页未允许读取原图'), 'clipboard CORS failure guidance missing');
assert.ok(app.includes("editor.addEventListener('drop'"), 'drag-and-drop image upload missing');
assert.ok(app.includes('renderPostMediaPreview'), 'social feed image preview missing');
assert.ok(app.includes('observePostImpressions'), 'post impression metric tracking missing');
assert.ok(app.includes('data-post-metric="likes"') && app.includes('data-post-metric="reposts"') && app.includes('data-post-metric="replies"'), 'live social metric labels missing');
assert.ok(app.includes('function updatePostMetric'), 'live social metric refresh missing');
assert.ok(app.includes('author:profiles!posts_author_id_fkey'), 'social author profile binding missing');
assert.ok(app.includes("location.href='./admin/index.html#oa'"), 'main site does not link to standalone admin');
assert.ok(app.includes('https?:\\/\\/'), 'HTTP/HTTPS URL validation not found');
assert.ok(app.includes("adminPageFiles={dashboard:'index',homepage:'homepage',profile:'profile'"), 'independent admin page routes missing');
assert.ok(app.includes("if(imagePath&&!/^https?:\\/\\//i.test(imagePath)"), 'award image HTTP support missing');

const routePages = {
  'admin/index.html': 'dashboard',
  'admin/homepage.html': 'homepage',
  'admin/profile.html': 'profile',
  'admin/homepage-media.html': 'homepageMedia',
  'admin/dates.html': 'dates',
  'admin/awards.html': 'awards',
  'admin/social.html': 'social',
  'admin/brand.html': 'brand',
  'admin/pages.html': 'pages',
  'admin/content.html': 'content',
  'admin/media.html': 'media',
  'admin/accounts.html': 'accounts',
  'admin/system.html': 'system',
  'admin/cases.html': 'cases',
  'admin/reviews.html': 'reviews',
  'admin/messages.html': 'messages',
};
for (const [path, route] of Object.entries(routePages)) {
  const html = read('../' + path);
  assert.ok(html.includes('<base href="../">'), `${path}: missing root asset base`);
  assert.ok(html.includes(`data-admin-page="${route}"`), `${path}: incorrect route identity`);
  assert.ok(html.includes('site.js?v=32'), `${path}: stale JS cache token`);
  assert.ok(html.includes('site.css?v=30'), `${path}: stale CSS cache token`);
}
const manifest = JSON.parse(read('../manifest.webmanifest'));
assert.equal(manifest.name, 'UL’s Blog — Personal Digital Portal');
assert.equal(manifest.display, 'standalone');
assert.ok(read('../service-worker.js').includes('ulblog-shell-'), 'PWA shell cache missing');
assert.ok(app.includes('registerPwaWorker'), 'PWA service worker registration missing');
assert.ok(app.includes("p_conversation_type:type"), 'direct/group/channel creation support missing');
assert.ok(app.includes("conversation-files"), 'private conversation attachment upload missing');
assert.ok(app.includes("service_cases"), 'service case client binding missing');
const rootHtml = read('../index.html');
assert.ok(rootHtml.includes('manifest.webmanifest'), 'PWA manifest is not linked from the site root');
assert.ok(rootHtml.includes('site.js?v=32'), 'root JavaScript cache token is stale');
assert.ok(rootHtml.includes('site.css?v=30'), 'root CSS cache token is stale');
const schema = read('../supabase/sql/site_editor_drafts.sql');
assert.ok(schema.includes('enable row level security'), 'RLS not enabled in schema reference');
assert.ok(schema.includes('drafts_select_own'), 'private read policy missing');
assert.ok(schema.includes('drafts_insert_own'), 'private insert policy missing');
assert.ok(schema.includes('drafts_update_own'), 'private update policy missing');
assert.ok(schema.includes('drafts_delete_own'), 'private delete policy missing');

assert.ok(app.includes('serviceCaseAdminMarkup'), 'service case workbench missing');
assert.ok(app.includes('messageCenterMarkup'), 'message center missing');
assert.ok(app.includes('renderSharedProfile'), 'public user profile route missing');
assert.ok(app.includes('systemAdminMarkup'), 'audit and system center missing');
assert.ok(app.includes('showPageRevisions'), 'page revision history missing');
assert.ok(app.includes('admin-user-management'), 'secure account management function binding missing');
const desktopPackage = JSON.parse(read('../desktop/package.json'));
assert.equal(desktopPackage.main, 'main.cjs');
assert.ok(read('../desktop/main.cjs').includes('nodeIntegration: false'), 'desktop shell must disable Node integration');
assert.ok(read('../desktop/main.cjs').includes('contextIsolation: true'), 'desktop shell must isolate contexts');
assert.ok(read('../desktop/main.cjs').includes('webSecurity: true'), 'desktop shell must retain web security');
console.log('UL Blog smoke checks passed: files, admin routes, asset versions, service workflow, messaging, profiles, HTTP(S) support, drafts and RLS schema.');
