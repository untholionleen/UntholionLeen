(() => {
'use strict';
const CONFIG={url:'https://wzpysyebbhordwkfwmaw.supabase.co',key:'sb_publishable_yMJlYGHOUwc7pBi6nWqZEg_8WWMHblV',siteUrl:'https://untholionleen.github.io/UntholionLeen/'};
let db=null,supabaseLoadPromise=null;
function makeSupabaseClient(){
 const createClient=window.supabase?.createClient;
 if(!createClient)throw new Error('Supabase 客户端尚未就绪');
 db=createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 return db;
}
function ensureSupabaseClient(){
 if(db)return Promise.resolve(db);
 if(window.supabase?.createClient)return Promise.resolve(makeSupabaseClient());
 if(supabaseLoadPromise)return supabaseLoadPromise;
 supabaseLoadPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0';
  script.async=true;
  script.onload=()=>{try{resolve(makeSupabaseClient());}catch(error){reject(error);}};
  script.onerror=()=>reject(new Error('Supabase 客户端加载失败，已切换为离线浏览模式。'));
  document.head.appendChild(script);
 });
 return supabaseLoadPromise;
}
const $=s=>document.querySelector(s);
const names={home:'首页',thoughts:'思想',education:'教育',culture:'文化',affairs:'综合事务',library:'图书馆',messages:'消息',notifications:'通知',oa:'管理后台',downloads:'下载中心'};
let activeConversationId=null,activeConversationChannel=null,postViewObserver=null;let managedPosts=[],sitePages=[],trashedPages=[],siteBrand={name:'UL’s Blog',logoUrl:'./assets/ul-mark.svg?v=30',splashScale:2,splashDuration:2},currentPage=null,pageListPage=1,pageListSize=5,pageEditorBlocks=[],contentChannel=null,lastContentSync=0,contentRefreshPromise=null;let currentView='home',currentUser=null,currentRole='guest',posts=[],publicDates=[],publicAwards=[],adminDates=[],adminAwards=[],homePhotoUrl='',homeProfile={name:'吴兆宇',englishName:'Untholion Leen',motto:'一份爱，一生情',intro:'文名言自才，号玉兰居士，广东南澳人。',bio:'关注细胞生物学、合成生物学与制药工程相关学习，也持续整理传统文化、科研资料与个人项目。',quote:'学道知山泮水，惟以知为先，方从归之道。',education:[{period:'2025.09 — 至今',school:'天津仁爱学院',detail:'能源与化工学院 · 制药工程'},{period:'2022.09 — 2025.06',school:'汕头金南实验学校',detail:'中学阶段'},{period:'2019.09 — 2022.06',school:'汕头市广大实验学校',detail:'中学阶段'},{period:'2013.09 — 2019.06',school:'后宅镇中心小学',detail:'小学阶段'}]},socialLinks=[{platform:'github',name:'GitHub',url:'https://github.com/untholionleen',icon_url:'',is_public:true}],toastTimer,authTab='signin',reauthenticatedAt=0,reauthNonce='',reauthPending=false,magicSent=false,recoveryDialogOpened=false,recoveryMode='recovery';
const say=(msg)=>{const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return Number.isNaN(d.getTime())?s:new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d)};
const open=(id)=>$(id).showModal();
const close=(id)=>$(id).close();
function setView(view){window.__ulBlogFlushPageDraft?.();if(view==='profile')view='home';if(/^media-[a-z0-9]{6,20}$/i.test(view)||/^post-[0-9a-f-]{36}$/i.test(view)||/^user-[0-9a-f-]{36}$/i.test(view)){currentView=view;location.hash=view;$('#page-title').textContent=view.startsWith('media-')?'分享资源':view.startsWith('user-')?'用户主页':'分享记录';render();window.scrollTo({top:0,behavior:'smooth'});return;}const page=sitePages.find(p=>p.slug===view&&p.is_public&&p.status==='published'&&!p.deleted_at);if(!names[view]&&!page)view='home';if(page&&page.page_type==='link'&&page.external_url){window.open(page.external_url,'_blank','noopener,noreferrer');return;}currentView=view;currentPage=page||null;location.hash=view;$('#page-title').textContent=names[view]||page?.title||'页面';document.querySelectorAll('[data-view]').forEach(a=>a.classList.toggle('active',a.dataset.view===view));render();window.scrollTo({top:0,behavior:'smooth'});}
async function copyLink(url){const target=new URL(url,location.href).href;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(target);say('链接已复制到剪贴板');}else window.prompt('复制此链接：',target);}catch(error){say('复制失败：'+error.message);}}
function shareEndpoint(kind,params){
 const url=new URL(CONFIG.url+'/functions/v1/share');
 url.searchParams.set('kind',kind);
 for(const [key,value] of Object.entries(params||{}))url.searchParams.set(key,String(value));
 return url.toString();
}
async function shareLink(title,url){const target=new URL(url,location.href).href;try{if(navigator.share){await navigator.share({title:title||siteBrand.name,text:title||siteBrand.name,url:target});return;}if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(target);say('分享链接已复制');return;}window.prompt('复制此链接分享：',target);}catch(error){if(error?.name!=='AbortError')say('分享失败：'+error.message);}}
async function renderSharedPost(id){
 const box=$('#timeline');box.innerHTML='<div class="loading-state">正在读取文章内容…</div>';
 const {data,error}=await db.from('posts').select('id,author_id,section,category,title,body,content_html,attachments,created_at,published_at,visibility,status,view_count,like_count,repost_count,reply_count,author:profiles!posts_author_id_fkey(display_name,username,avatar_url)').eq('id',id).maybeSingle();
 if(error||!data){box.innerHTML='<div class="empty-state"><h2>这篇文章暂时无法访问</h2><p>文章可能已撤回，或当前账户没有查看权限。</p><button type="button" class="pill-outline" data-view="home">返回首页</button></div>';wireButtons();return;}
 const section=data.section||data.category||'home',sectionName=postSectionName(section),isPrivate=data.status!=='published'||data.visibility!=='public',html=renderPostContent(data);
 if(!isPrivate&&await recordPostView(data))data.view_count=(Number(data.view_count)||0)+1;
 const {data:comments,error:commentError}=await db.from('post_comments').select('id,author_id,body,created_at,author:profiles!post_comments_author_id_fkey(display_name,username,avatar_url)').eq('post_id',id).eq('status','published').order('created_at',{ascending:true}).limit(100);
 const commentRows=commentError?'<p class="muted">评论暂时无法读取。</p>':(comments||[]).map(c=>'<article class="comment-row"><b>'+escapeHTML(c.author?.display_name||c.author?.username||('用户 '+c.author_id.slice(0,8)))+'</b><small>@'+escapeHTML(c.author?.username||'user')+'</small><p>'+escapeHTML(c.body)+'</p><small>'+postTimeLabel(c.created_at)+'</small><div class="comment-actions"><button type="button" data-reply-comment="'+escapeHTML(c.id)+'">回复</button><button type="button" data-report-comment="'+escapeHTML(c.id)+'">举报</button></div><div id="comment-reply-'+escapeHTML(c.id)+'"></div></article>').join('')||'<p class="muted">还没有评论，欢迎留下第一条讨论。</p>';
 const author='<button type="button" class="text-link" data-open-user="'+escapeHTML(data.author_id)+'">'+escapeHTML(data.author?.display_name||data.author?.username||'查看作者主页')+'</button>';
 const commentForm=currentUser?'<form id="post-comment-form" class="comment-form"><textarea id="post-comment-body" rows="3" maxlength="6000" required placeholder="写下评论或回复…"></textarea><button class="pill-white" type="submit">发表评论</button></form>':'<button type="button" class="pill-outline" id="comment-login">登录后评论</button>';
 box.innerHTML='<header class="feed-header post-detail-header"><button type="button" class="pill-outline" data-view="'+escapeHTML(section)+'">← 返回'+escapeHTML(sectionName)+'</button><p class="post-category">'+escapeHTML(sectionName)+(isPrivate?' · 管理预览':'')+'</p><h1>'+escapeHTML(data.title||'无标题文章')+'</h1><p>Untholion Leen · '+(isPrivate?'尚未公开':'发布于')+' <time datetime="'+escapeHTML(data.published_at||data.created_at||'')+'">'+escapeHTML(postTimeLabel(data.published_at||data.created_at))+'</time> · '+author+'</p><div class="post-metrics"><span>浏览 '+metricText(data.view_count)+'</span><span>评论 '+metricText(data.reply_count)+'</span><span>转发 '+metricText(data.repost_count)+'</span><span>喜欢 '+metricText(data.like_count)+'</span></div><div class="post-foot"><button type="button" data-like="'+escapeHTML(data.id)+'" data-count="'+(Number(data.like_count)||0)+'">赞 '+metricText(data.like_count)+'</button><button type="button" data-repost="'+escapeHTML(data.id)+'" data-count="'+(Number(data.repost_count)||0)+'">转发 '+metricText(data.repost_count)+'</button><button type="button" data-bookmark="'+escapeHTML(data.id)+'">收藏</button><button type="button" class="pill-outline" data-share-url="'+escapeHTML(shareEndpoint('post',{id:data.id}))+'" data-share-title="'+escapeHTML(data.title||'UL’s Blog')+'">分享文章</button></div>'+(currentUser&&currentUser.id!==data.author_id?'<button type="button" class="pill-outline" data-report-post="'+escapeHTML(data.id)+'">举报文章</button>':'')+'</header><article class="content-block post-detail-content"><div class="post-body">'+html+'</div></article><section class="content-block post-discussion"><div class="section-heading"><h2>评论与讨论</h2><span class="muted">'+(comments||[]).length+' 条评论</span></div><div id="post-comment-list">'+commentRows+'</div>'+commentForm+'</section>';
 typesetPostMath();wireButtons();
}
async function renderSharedProfile(userId){
 const box=$('#timeline');box.innerHTML='<div class="loading-state">正在读取用户主页…</div>';
 const {data:profile,error}=await db.from('profiles').select('id,display_name,username,bio,avatar_url,created_at').eq('id',userId).maybeSingle();
 if(error||!profile){box.innerHTML='<div class="empty-state"><h2>用户主页暂不可用</h2><button class="pill-outline" data-view="home">返回首页</button></div>';return;}
 const {data:userPosts}=await db.from('posts').select('id,author_id,section,category,title,body,content_html,attachments,created_at,published_at,visibility,status,view_count,like_count,repost_count,reply_count,author:profiles!posts_author_id_fkey(display_name,username,avatar_url)').eq('author_id',userId).eq('visibility','public').eq('status','published').order('published_at',{ascending:false}).limit(50);
 let following=false,blocked=false;if(currentUser&&currentUser.id!==userId){const [followResult,blockResult]=await Promise.all([db.from('user_follows').select('followed_id').eq('follower_id',currentUser.id).eq('followed_id',userId).maybeSingle(),db.from('user_blocks').select('blocked_id').eq('blocker_id',currentUser.id).eq('blocked_id',userId).maybeSingle()]);following=!!followResult.data;blocked=!!blockResult.data;}
 box.innerHTML='<section class="profile-hero"><span class="eyebrow">USER PROFILE</span><h1>'+escapeHTML(profile.display_name||profile.username||'UL 用户')+'</h1><p>@'+escapeHTML(profile.username||'未设置用户名')+'</p><p>'+escapeHTML(profile.bio||'')+'</p>'+(currentUser&&currentUser.id!==userId?'<div class="profile-safety-actions"><button class="pill-white" data-follow-user="'+escapeHTML(userId)+'">'+(following?'取消关注':'关注')+'</button><button class="pill-outline" data-block-user="'+escapeHTML(userId)+'">'+(blocked?'解除屏蔽':'屏蔽用户')+'</button><button class="pill-outline" data-report-user="'+escapeHTML(userId)+'">举报用户</button></div>':'')+'</section><section class="section-intro"><h2>公开动态</h2><p>'+(userPosts||[]).length+' 条公开记录</p></section>'+((userPosts||[]).map(postCard).join('')||'<div class="empty-state">还没有公开动态。</div>');
 wireButtons();
}

async function renderSharedMedia(code){const box=$('#timeline');box.innerHTML='<div class="loading-state">正在读取分享资源…</div>';const {data,error}=await db.from('media_assets').select('id,title,public_url,mime_type,file_size,media_kind,share_code,caption').eq('share_code',code).eq('is_public',true).is('deleted_at',null).maybeSingle();if(error||!data){box.innerHTML='<div class="empty-state"><h2>分享资源不存在或已撤回</h2><p>请确认链接是否完整。</p></div>';return;}let preview='';if(data.media_kind==='image')preview='<img class="shared-media-preview" src="'+escapeHTML(data.public_url)+'" alt="'+escapeHTML(data.title)+'">';else if(data.media_kind==='video')preview='<video class="shared-media-preview" controls playsinline preload="metadata" src="'+escapeHTML(data.public_url)+'"></video>';else if(data.media_kind==='audio')preview='<audio controls src="'+escapeHTML(data.public_url)+'"></audio>';else preview='<a class="page-action-button" href="'+escapeHTML(data.public_url)+'" target="_blank" rel="noopener noreferrer" download>下载 / 打开文件</a>';box.innerHTML='<header class="feed-header"><span class="eyebrow">UL’S BLOG · SHARED RESOURCE</span><h1>'+escapeHTML(data.title)+'</h1><p>'+escapeHTML(data.caption||data.mime_type)+' · '+Math.ceil(data.file_size/1024)+' KB</p><div class="page-header-actions"><button class="pill-outline" data-share-url="'+escapeHTML(shareEndpoint('media',{code:data.share_code}))+'" data-share-title="'+escapeHTML(data.title)+'">分享短链接</button><a class="pill-outline" href="'+escapeHTML(data.public_url)+'" target="_blank" rel="noopener noreferrer">打开原文件</a></div></header><section class="content-block shared-media-view">'+preview+'</section>';wireButtons();}
function warnIfHttpUrl(url,context='外部资源'){
 try{const u=new URL(String(url||''));if(u.protocol!=='http:')return false;return confirm(context+' 使用的是 HTTP，传输过程不加密；如果在 HTTPS 页面内嵌图片、音频或视频，浏览器还可能阻止加载。确定继续使用此链接吗？');}catch{return true;}}
function richEditorMarkup(key){
 return '<div class="rich-editor-shell"><div class="rich-editor-toolbar" data-editor-toolbar="'+key+'">'+
 '<button type="button" data-editor-command="bold"><b>B</b></button><button type="button" data-editor-command="italic"><i>I</i></button><button type="button" data-editor-command="underline"><u>U</u></button>'+
 '<button type="button" data-editor-command="formatBlock" data-editor-value="H2">标题</button><button type="button" data-editor-command="insertUnorderedList">项目符号</button><button type="button" data-editor-command="insertOrderedList">编号</button><button type="button" data-editor-command="formatBlock" data-editor-value="BLOCKQUOTE">引用</button>'+
 '<button type="button" data-editor-action="link">插入链接</button><button type="button" data-editor-action="math">LaTeX 公式</button><button type="button" data-editor-action="image">插入图片</button><button type="button" data-editor-action="file">上传附件</button>'+
 '<input type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" data-editor-file="image" data-editor-key="'+key+'"><input type="file" hidden multiple data-editor-file="attachment" data-editor-key="'+key+'"></div>'+
 '<div id="'+key+'-editor" class="rich-editor" data-rich-editor="'+key+'" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="在这里编辑正文。支持排版、图片、LaTeX 公式和文件附件……"></div>'+
 '<div id="'+key+'-attachments" class="rich-attachment-list"></div><p class="form-note">支持标题、粗体、斜体、列表、引用、链接、图片、LaTeX 公式和文件附件。公开发布的附件会随文章一同公开。</p></div>';
}
const postEditorAttachments={compose:[],managed:[]};
function sanitizeRichHtml(input){
 const doc=new DOMParser().parseFromString(String(input||''),'text/html');
 const allowed=new Set(['P','BR','H2','H3','H4','STRONG','B','EM','I','U','UL','OL','LI','BLOCKQUOTE','A','IMG','SPAN','DIV','PRE','CODE','SUP','SUB','HR']);
 const blocked=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','VIDEO','AUDIO','FORM','INPUT','BUTTON']);
 const walk=parent=>{
  [...parent.childNodes].forEach(node=>{
   if(node.nodeType===Node.COMMENT_NODE){node.remove();return;}
   if(node.nodeType!==Node.ELEMENT_NODE)return;
   const tag=node.tagName;
   if(blocked.has(tag)){node.remove();return;}
   if(!allowed.has(tag)){node.replaceWith(...node.childNodes);return;}
   [...node.attributes].forEach(attr=>{
    const name=attr.name.toLowerCase(),value=attr.value;
    if(name==='href'&&tag==='A'){
     if(!/^(https:\/\/|http:\/\/|mailto:)/i.test(value))node.removeAttribute(attr.name);
     else {node.setAttribute('target','_blank');node.setAttribute('rel','noopener noreferrer');}
    }else if(name==='src'&&tag==='IMG'){
     if(!/^https?:\/\//i.test(value))node.removeAttribute(attr.name);
     else {node.setAttribute('loading','lazy');node.setAttribute('draggable','false');}
    }else if((name==='alt'||name==='title')&&(tag==='IMG'||tag==='A'||tag==='SPAN')){}
    else if(name==='class'&&tag==='SPAN'&&['math-inline','math-display'].includes(value)){}
    else node.removeAttribute(attr.name);
   });
   walk(node);
  });
 };
 walk(doc.body);
 return doc.body.innerHTML;
}
function postPlainText(html){
 const doc=new DOMParser().parseFromString(String(html||''),'text/html');
 return (doc.body.innerText||doc.body.textContent||'').replace(/\u00a0/g,' ').trim();
}
function safeDownloadUrl(url,name){
 try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))return '';u.searchParams.set('download',name||'attachment');return u.href;}catch{return '';}
}
function renderAttachmentList(items){
 if(!Array.isArray(items)||!items.length)return '';
 return '<div class="post-attachments"><b>附件</b>'+items.map(file=>{
  const url=safeDownloadUrl(file.url,file.name);if(!url)return '';
  const size=file.size?(' · '+(file.size/1024/1024>=1?(file.size/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(file.size/1024))+' KB')):'';
  return '<a href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer" download><span>↧</span>'+escapeHTML(file.name||'下载附件')+'<small>'+escapeHTML(file.type||'文件')+size+'</small></a>';
 }).join('')+'</div>';
}
function renderPostContent(post){
 const html=post.content_html?sanitizeRichHtml(post.content_html):escapeHTML(post.body||'').replace(/\n/g,'<br>');
 return html+renderAttachmentList(post.attachments);
}
function renderRichAttachmentList(key){
 const box=$('#'+key+'-attachments');if(!box)return;
 box.innerHTML=(postEditorAttachments[key]||[]).map((file,i)=>'<div class="rich-attachment-chip"><span>📎 '+escapeHTML(file.name)+'</span><small>'+Math.max(1,Math.round((file.size||0)/1024))+' KB</small><button type="button" data-attachment-remove="'+i+'" data-attachment-key="'+key+'" aria-label="移除附件">×</button></div>').join('');
 box.querySelectorAll('[data-attachment-remove]').forEach(btn=>btn.onclick=()=>{postEditorAttachments[key].splice(Number(btn.dataset.attachmentRemove),1);renderRichAttachmentList(key);});
}
async function uploadPostAsset(file,key,isImage){
 if(!file||!currentUser)throw new Error('请先登录后上传文件');
 const imageTypes=['image/jpeg','image/png','image/webp','image/gif'];
 const allowed=[...imageTypes,'application/pdf','application/zip','application/x-zip-compressed','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint','text/plain','text/csv','audio/mpeg','audio/mp4','video/mp4','video/webm'];
 if(!allowed.includes(file.type))throw new Error('暂不支持此文件格式');
 if(file.size>(isImage?15:100)*1024*1024)throw new Error(isImage?'图片不能超过 15 MB':'附件不能超过 100 MB');
 const fallbackExt=file.type==='image/jpeg'?'jpg':(file.type.split('/')[1]||'bin').replace(/[^a-z0-9]/gi,'')||'bin';
 const safeName=(file.name||('pasted-image-'+Date.now()+'.'+fallbackExt)).replace(/[^\w.\-\u4e00-\u9fff]/g,'_').slice(-100)||('pasted-image.'+fallbackExt);
 const ext=(safeName.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'')||'bin';
 const path=currentUser.id+'/posts/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
 const {error}=await db.storage.from('site-media').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
 if(error)throw error;
 const url=db.storage.from('site-media').getPublicUrl(path).data.publicUrl;
 if(isImage){
  const editor=$('#'+key+'-editor');editor.focus();
  document.execCommand('insertHTML',false,'<p><img src="'+escapeHTML(url)+'" alt="'+escapeHTML(safeName)+'"></p><p><br></p>');
 }else{
  postEditorAttachments[key]=postEditorAttachments[key]||[];
  postEditorAttachments[key].push({name:safeName,url,path,type:file.type,size:file.size});
  renderRichAttachmentList(key);
 }
}
function wireRichEditor(key){
 const toolbar=document.querySelector('[data-editor-toolbar="'+key+'"]'),editor=$('#'+key+'-editor');
 if(!toolbar||!editor||toolbar.dataset.wired==='yes')return;
 toolbar.dataset.wired='yes';
 toolbar.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  const command=button.dataset.editorCommand,action=button.dataset.editorAction;
  if(command){editor.focus();document.execCommand(command,false,button.dataset.editorValue||null);return;}
  if(action==='image'){toolbar.querySelector('[data-editor-file="image"]').click();return;}
  if(action==='file'){toolbar.querySelector('[data-editor-file="attachment"]').click();return;}
  if(action==='link'){const url=prompt('请输入 HTTP 或 HTTPS 链接：','https://');if(url&&/^https?:\/\//i.test(url)){if(url.startsWith('http:')&&!warnIfHttpUrl(url,'正文链接'))return;editor.focus();document.execCommand('createLink',false,url);}else if(url)say('请输入有效的 HTTP 或 HTTPS 链接');return;}
  if(action==='math'){const formula=prompt('输入 LaTeX 公式内容（不需要输入美元符号）：','E=mc^2');if(formula){editor.focus();document.execCommand('insertText',false,'\\('+formula+'\\)');}return;}
 });
 editor.addEventListener('paste',async event=>{
  const clipboard=event.clipboardData;
  if(!clipboard)return;
  const imageItems=[...(clipboard.items||[])].filter(item=>item.kind==='file'&&/^image\//i.test(item.type));
  let files=imageItems.map(item=>item.getAsFile()).filter(Boolean);
  if(!files.length)files=[...(clipboard.files||[])].filter(file=>/^image\//i.test(file.type));
  const html=clipboard.getData('text/html')||'';
  const htmlDoc=html?new DOMParser().parseFromString(html,'text/html'):null;
  const imageSources=htmlDoc?[...htmlDoc.querySelectorAll('img')].map(img=>img.getAttribute('src')||img.getAttribute('data-src')||'').filter(src=>/^data:image\//i.test(src)||/^https?:\/\//i.test(src)):[];
  if(!imageSources.length&&!files.length)return;
  event.preventDefault();
  say('正在处理剪贴板图片…');
  const queue=files.length?files:imageSources;
  for(const source of queue){
   try{
    let file=source;
    if(typeof source==='string'){
     let response;
     try{response=await fetch(source,{mode:'cors',credentials:'omit'});}
     catch(error){throw new Error('网页未允许读取原图，请将图片另存为后再拖入编辑器。');}
     if(!response.ok)throw new Error('无法读取剪贴板中的图片源（HTTP '+response.status+'）');
     const blob=await response.blob();
     if(!blob.type.startsWith('image/'))throw new Error('剪贴板内容不是可识别的图片');
     const ext=blob.type==='image/jpeg'?'jpg':(blob.type.split('/')[1]||'png').replace(/[^a-z0-9]/gi,'');
     file=new File([blob],'clipboard-image-'+Date.now()+'.'+ext,{type:blob.type});
    }else if(!file.name){
     const ext=file.type==='image/jpeg'?'jpg':(file.type.split('/')[1]||'png').replace(/[^a-z0-9]/gi,'');
     file=new File([file],'clipboard-image-'+Date.now()+'.'+ext,{type:file.type||'image/png'});
    }
    await uploadPostAsset(file,key,true);
    say('图片已上传并插入正文');
   }catch(error){say('剪贴板图片上传失败：'+(error?.message||'未知错误'));}
  }
 });
 editor.addEventListener('dragover',event=>{if([...((event.dataTransfer&&event.dataTransfer.items)||[])].some(item=>item.kind==='file'&&/^image\//i.test(item.type)))event.preventDefault();});
 editor.addEventListener('drop',async event=>{
  const files=[...(event.dataTransfer?.files||[])].filter(file=>/^image\//i.test(file.type));
  if(!files.length)return;
  event.preventDefault();
  for(const source of files){
   try{
    const ext=source.type==='image/jpeg'?'jpg':(source.type.split('/')[1]||'png').replace(/[^a-z0-9]/gi,'');
    const file=source.name?source:new File([source],'dropped-image-'+Date.now()+'.'+ext,{type:source.type||'image/png'});
    await uploadPostAsset(file,key,true);
    say('图片已上传并插入正文');
   }catch(error){say('图片上传失败：'+error.message);}
  }
 });
 toolbar.querySelectorAll('[data-editor-file]').forEach(input=>input.addEventListener('change',async()=>{
  const files=[...(input.files||[])];if(!files.length)return;
  const isImage=input.dataset.editorFile==='image';
  for(const file of files){try{await uploadPostAsset(file,key,isImage);say(isImage?'图片已插入正文':'附件已添加到文章');}catch(error){say('上传失败：'+error.message);}}
  input.value='';
 }));
}
function typesetPostMath(){
 if(window.MathJax?.typesetPromise){const nodes=[...document.querySelectorAll('.post-body')];if(nodes.length)window.MathJax.typesetPromise(nodes).catch(error=>console.warn('LaTeX render:',error));}
}

function metricText(value){const n=Math.max(0,Number(value)||0);if(n>=100000000)return (n/100000000).toFixed(1).replace(/\.0$/,'')+'亿';if(n>=10000)return (n/10000).toFixed(1).replace(/\.0$/,'')+'万';if(n>=1000)return (n/1000).toFixed(1).replace(/\.0$/,'')+'K';return String(n);}
function postTimeLabel(value){
 const d=new Date(value||'');if(Number.isNaN(d.getTime()))return '时间未知';
 const seconds=Math.max(0,Math.floor((Date.now()-d.getTime())/1000));
 let relative;if(seconds<60)relative='刚刚';else if(seconds<3600)relative=Math.floor(seconds/60)+'分钟前';else if(seconds<86400)relative=Math.floor(seconds/3600)+'小时前';else if(seconds<604800)relative=Math.floor(seconds/86400)+'天前';else relative=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit'}).format(d);
 return relative+' · '+new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(d);
}
function viewerSessionKey(){
 try{let key=sessionStorage.getItem('ulblog-viewer-session');if(!key){key=crypto.randomUUID();sessionStorage.setItem('ulblog-viewer-session',key);}return key;}
 catch(error){return crypto.randomUUID();}
}
async function recordPostView(post){
 if(!db||!post||post.status!=='published'||post.visibility!=='public')return false;
 const {error}=await db.from('post_views').insert({post_id:post.id,viewer_key:viewerSessionKey()});
 if(error&&error.code!=='23505')console.warn('Post view metric was not recorded:',error.message);
 return !error;
}
function isHttpMediaUrl(value){
 try{const url=new URL(String(value||''));return url.protocol==='https:'||url.protocol==='http:';}catch{return false;}
}
function renderPostMediaPreview(post){
 const images=[];
 try{
  const doc=new DOMParser().parseFromString(String(post.content_html||''),'text/html');
  doc.querySelectorAll('img').forEach(img=>{const url=img.getAttribute('src')||'';if(isHttpMediaUrl(url)&&!images.some(x=>x.url===url))images.push({url,alt:img.getAttribute('alt')||'动态图片'});});
 }catch(error){}
 (Array.isArray(post.attachments)?post.attachments:[]).forEach(file=>{
  const url=String(file.url||'');const type=String(file.type||file.mime_type||'');
  if(type.toLowerCase().startsWith('image/')&&isHttpMediaUrl(url)&&!images.some(x=>x.url===url))images.push({url,alt:file.name||'动态图片'});
 });
 if(!images.length)return '';
 const visible=images.slice(0,4);
 return '<div class="post-media-grid post-media-count-'+visible.length+'">'+visible.map((item,i)=>'<img src="'+escapeHTML(item.url)+'" alt="'+escapeHTML(item.alt)+'" loading="lazy" draggable="false">'+(i===3&&images.length>4?'<span class="post-media-more">+'+(images.length-4)+'</span>':'')).join('')+'</div>';
}
function postCard(p){
 const slug=p.section||p.category||'home',section=postSectionName(slug);
 const source=postPlainText(p.content_html||p.body||''),excerpt=source.length>260?source.slice(0,260).trim()+'…':source;
 const stamp=p.published_at||p.created_at,authorName=p.author?.display_name||p.author?.username||'UL 用户',username=p.author?.username||'user',avatar=p.author?.avatar_url||'./assets/ul-mark.svg?v=30';
 const mediaCount=(Array.isArray(p.attachments)?p.attachments.length:0)+(p.content_html?.match(/<img\b/gi)||[]).length;
 return '<article class="post post-clickable" data-post-card="'+escapeHTML(p.id)+'" data-view-count="'+(Number(p.view_count)||0)+'"><img class="avatar" src="'+escapeHTML(avatar)+'" alt="'+escapeHTML(authorName)+'"><div class="post-content"><div class="post-meta"><strong>'+escapeHTML(authorName)+'</strong><small><button type="button" class="text-link" data-open-user="'+escapeHTML(p.author_id)+'">@'+escapeHTML(username)+'</button> · <time datetime="'+escapeHTML(stamp||'')+'">'+escapeHTML(postTimeLabel(stamp))+'</time></small></div><div class="post-category">'+escapeHTML(section)+'</div>'+(p.title?'<h3><a class="post-title-link" href="#post-'+escapeHTML(p.id)+'" data-open-post="'+escapeHTML(p.id)+'">'+escapeHTML(p.title)+'</a></h3>':'')+'<div class="post-excerpt">'+escapeHTML(excerpt||'打开文章查看完整内容。')+'</div>'+renderPostMediaPreview(p)+(mediaCount?'<small class="post-media-count">含 '+mediaCount+' 个图片或附件</small>':'')+'<div class="post-metrics" aria-label="动态数据"><span data-post-metric="views">浏览 '+metricText(p.view_count)+'</span><span data-post-metric="replies">评论 '+metricText(p.reply_count)+'</span><span data-post-metric="reposts">转发 '+metricText(p.repost_count)+'</span><span data-post-metric="likes">喜欢 '+metricText(p.like_count)+'</span></div><div class="post-foot"><button type="button" data-like="'+escapeHTML(p.id)+'" data-count="'+(Number(p.like_count)||0)+'">赞 '+metricText(p.like_count)+'</button><button type="button" data-repost="'+escapeHTML(p.id)+'" data-count="'+(Number(p.repost_count)||0)+'">转发 '+metricText(p.repost_count)+'</button><button type="button" data-bookmark="'+escapeHTML(p.id)+'">收藏</button><button type="button" data-open-post="'+escapeHTML(p.id)+'">评论 / 阅读 →</button><button type="button" data-share="'+escapeHTML(p.id)+'">分享链接</button></div></div></article>';
}
function observePostImpressions(){
 if(postViewObserver){postViewObserver.disconnect();postViewObserver=null;}
 if(!('IntersectionObserver' in window)||!db)return;
 postViewObserver=new IntersectionObserver(entries=>{
  entries.forEach(async entry=>{
   if(!entry.isIntersecting||entry.intersectionRatio<0.55)return;
   const card=entry.target;postViewObserver?.unobserve(card);
   const id=card.dataset.postCard;if(!id)return;
   const recorded=await recordPostView({id,status:'published',visibility:'public'});
   if(recorded){
    const count=Math.max(0,Number(card.dataset.viewCount)||0)+1;card.dataset.viewCount=String(count);
    const metric=card.querySelector('[data-post-metric="views"]');if(metric)metric.textContent='浏览 '+metricText(count);
    const local=posts.find(post=>post.id===id);if(local)local.view_count=count;
   }
  });
 },{threshold:[0.55]});
 document.querySelectorAll('[data-post-card]').forEach(card=>postViewObserver.observe(card));
}

function pageDescendantSlugs(page){
 const slugs=new Set([page.slug]);const queue=[page.id];const visited=new Set(queue);
 while(queue.length){const id=queue.shift();sitePages.filter(p=>p.parent_id===id&&!p.deleted_at&&p.status!=='archived').forEach(child=>{if(!visited.has(child.id)){visited.add(child.id);slugs.add(child.slug);queue.push(child.id);}});}
 return slugs;
}
function postsForPage(page){const slugs=pageDescendantSlugs(page);return posts.filter(post=>slugs.has(post.section)||slugs.has(post.category));}
function postSectionName(slug){return names[slug]||sitePages.find(p=>p.slug===slug)?.title||slug||'未分类';}
function postSectionOptionsMarkup(selected){
 const options=new Map([['thoughts','思想'],['education','教育'],['culture','文化'],['affairs','综合事务'],['downloads','下载中心'],['library','图书馆']]);
 const depthOf=p=>{let d=0,id=p.parent_id,guard=0;while(id&&guard++<12){const parent=sitePages.find(x=>x.id===id);if(!parent)break;d++;id=parent.parent_id;}return d;};
 sitePages.filter(p=>!p.deleted_at&&p.status!=='archived').sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).forEach(p=>{const d=depthOf(p),label='　'.repeat(d)+(d?'└ ':'')+p.title+(p.status==='published'&&p.is_public?'':'（草稿）');options.set(p.slug,label);});
 if(selected&&!options.has(selected))options.set(selected,postSectionName(selected)+'（现有分类）');
 return [...options.entries()].map(([v,l])=>'<option value="'+escapeHTML(v)+'" '+(v===selected?'selected':'')+'>'+escapeHTML(l)+'</option>').join('');
}
function pageSlugPrefix(parentId){
 let p=sitePages.find(x=>x.id===parentId),guard=0;while(p&&p.parent_id&&guard++<12){const parent=sitePages.find(x=>x.id===p.parent_id);if(!parent)break;p=parent;}
 const root=p?.slug||'';const map={education:'edu',culture:'culture',affairs:'affairs',downloads:'download',library:'library',thoughts:'thoughts'};return map[root]||'page';
}
function nextPageSlug(parentId){
 const prefix=pageSlugPrefix(parentId),marker=prefix+'-';let max=0;
 for(const p of sitePages){const slug=String(p.slug||'');if(!slug.startsWith(marker))continue;const tail=slug.slice(marker.length),n=Number(tail);if(tail&&Number.isInteger(n)&&String(n)===tail)max=Math.max(max,n);}
 return prefix+'-'+(max+1);
}
function nextPageSortOrder(parentId){
 const siblings=sitePages.filter(p=>(p.parent_id||null)===(parentId||null)&&!p.deleted_at);return siblings.reduce((max,p)=>Math.max(max,Number(p.sort_order)||0),parentId?90:-10)+10;
}
function intro(view){
 const info={
  thoughts:['思想','思想体系、精神内核、经典阅读与个人思考。'],
  education:['教育','课程笔记、学科辅导、科研训练、竞赛与继续教育。'],
  culture:['文化','潮汕文化、文娱创作、音乐发行与数字内容。'],
  affairs:['综合事务','企业建设、个人发展、服务事项和办理进度。'],
  library:['图书馆','文献、期刊、知识索引与个人资料库。'],
  messages:['消息','私聊、群组、频道与文件沟通。'],
  notifications:['通知','关注、评论、事项办理与系统通知。']
 }[view]||['内容空间','探索 UL’s Blog 的公开内容。'];
 return '<header class="feed-header"><h1>'+escapeHTML(info[0])+'</h1><p>'+escapeHTML(info[1])+'</p></header>';
}
async function fetchPosts(){
 if(!db){posts=[];return posts;}
 const columns='id,author_id,section,category,title,body,content_html,attachments,cover_url,created_at,published_at,visibility,status,view_count,like_count,repost_count,reply_count,author:profiles!posts_author_id_fkey(display_name,username,avatar_url)';
 const {data,error}=await db.from('posts').select(columns)
  .eq('visibility','public').eq('status','published')
  .order('published_at',{ascending:false,nullsFirst:false})
  .order('created_at',{ascending:false}).limit(80)
  .abortSignal(AbortSignal.timeout(6500));
 if(error)throw error;
 posts=data||[];lastContentSync=Date.now();return posts;
}
async function refreshSiteContent({notify=false,keepView=true}={}){
 if(!db)return false;
 if(contentRefreshPromise)return contentRefreshPromise;
 const before=currentView;
 contentRefreshPromise=(async()=>{
  const results=await Promise.allSettled([fetchPosts(),loadSideData()]);
  if(keepView)currentView=before;
  await render();
  const failed=results.filter(x=>x.status==='rejected');
  if(failed.length)console.warn('Some UL Blog data sources were unavailable:',failed.map(x=>x.reason));
  if(notify)say(failed.length?'部分内容暂时无法同步，主页仍可使用':'内容已同步');
  return failed.length===0;
 })();
 try{return await contentRefreshPromise;}finally{contentRefreshPromise=null;}
}

function subscribeContentChanges(){
 if(!db||contentChannel)return;
 try{
  contentChannel=db.channel('ulblog-public-content')
   .on('postgres_changes',{event:'*',schema:'public',table:'posts'},async()=>{await refreshSiteContent({keepView:true});})
   .on('postgres_changes',{event:'*',schema:'public',table:'site_pages'},async()=>{await refreshSiteContent({keepView:true});})
   .on('postgres_changes',{event:'*',schema:'public',table:'awards'},async()=>{await refreshSiteContent({keepView:true});})
   .on('postgres_changes',{event:'*',schema:'public',table:'important_dates'},async()=>{await refreshSiteContent({keepView:true});})
   .subscribe((status)=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn('UL Blog realtime channel:',status);});
 }catch(error){console.warn('UL Blog realtime unavailable:',error);}
}

function calendarMarkup(){
 const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 const cells=Array.from({length:first},()=>'<span class="calendar-empty"></span>');
 for(let d=1;d<=days;d++){let lunar='农历',festival='';try{if(window.Solar){const l=Solar.fromYmd(y,m+1,d).getLunar();lunar=l.getDayInChinese();festival=l.getJieQi()||l.getFestivals?.()[0]||'';if(lunar==='初一')lunar=l.getMonthInChinese()+'月';}}catch(e){}cells.push('<span class="calendar-day '+(d===now.getDate()?'today':'')+'" title="'+escapeHTML(festival)+'"><b>'+d+'</b><small>'+escapeHTML(festival||lunar)+'</small></span>');}
 const ln=window.Solar?Solar.fromYmd(y,m+1,now.getDate()).getLunar():null;
 return '<section class="content-block home-calendar"><div class="section-heading"><div><span class="eyebrow">TRADITIONAL CALENDAR</span><h2>日历</h2></div><span class="muted">'+y+'年'+(m+1)+'月'+(ln?' · '+ln.getYearInChinese()+'年':'')+'</span></div><div class="calendar-grid calendar-week">'+['日','一','二','三','四','五','六'].map(x=>'<b>'+x+'</b>').join('')+'</div><div class="calendar-grid">'+cells.join('')+'</div><p class="muted calendar-note">上方为公历日期，下方为农历日期；节气与传统节日由农历日历库动态计算。</p></section>';
}
function homeMarkup(){
 const education=Array.isArray(homeProfile.education)?homeProfile.education:[];
 const dates=publicDates.filter(d=>d.is_public!==false).slice(0,3).map(d=>{
  const n=Math.ceil((new Date(d.event_date+'T00:00:00')-new Date(new Date().toDateString()))/86400000);
  return '<article class="countdown-card"><small>'+escapeHTML(d.title)+'</small><strong>'+Math.max(0,n)+'</strong><span>天</span><p>'+escapeHTML(d.description||dateText(d.event_date))+'</p></article>';
 }).join('');
 const awards=publicAwards.filter(a=>a.is_public!==false).slice(0,6).map(a=>
  '<article class="award-card">'+(a.image_path&&/^https?:\/\//i.test(a.image_path)?'<div class="award-image-guard" aria-label="证书图片受保护展示"><img src="'+escapeHTML(a.image_path)+'" alt="'+escapeHTML(a.title)+'" draggable="false" loading="lazy"><span class="award-watermark" aria-hidden="true">UL’s Blog · Untholion Leen</span></div>':'')+
  '<b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+(a.awarded_on?' · '+dateText(a.awarded_on):'')+'</small>'+(a.description?'<p>'+escapeHTML(a.description)+'</p>':'')+'</article>'
 ).join('');
 const sections=[['思想','思想体系、经典阅读与个人思考','thoughts'],['教育','课程学习、科研训练与竞赛规划','education'],['文化','潮汕文化、阅读与创作','culture'],['综合事务','个人发展、项目与综合服务','affairs'],['下载中心','办公软件、科研工具与授权资源','downloads'],['图书馆','文献、知识数据库与个人资料','library']];
 sitePages.filter(p=>p.is_public&&p.show_in_nav&&!p.parent_id).forEach(p=>sections.push([p.title,p.summary||'更多内容',p.slug]));
 const timeline=education.map(x=>'<div class="timeline-item"><time>'+escapeHTML(x.period||'')+'</time><b>'+escapeHTML(x.school||'')+'</b><span>'+escapeHTML(x.detail||'')+'</span></div>').join('');
 const sitemap=sections.map(s=>'<a href="#'+escapeHTML(s[2])+'" data-view="'+escapeHTML(s[2])+'"><b>'+escapeHTML(s[0])+'</b><small>'+escapeHTML(s[1])+'</small></a>').join('');
 const recent=posts.slice(0,8).map(postCard).join('');
 const profile='<section class="home-profile"><div class="home-profile-copy"><h1>'+escapeHTML(homeProfile.name||'吴兆宇')+'</h1><h2>'+escapeHTML(homeProfile.englishName||'Untholion Leen')+'</h2><p class="home-motto">“'+escapeHTML(homeProfile.motto||'')+'”</p><p>'+escapeHTML(homeProfile.intro||'')+'</p><p class="muted">'+escapeHTML(homeProfile.bio||'')+'</p></div>'+(homePhotoUrl?'<div class="home-profile-photo" aria-label="首页家庭合照"><img src="'+escapeHTML(homePhotoUrl)+'" alt="首页家庭合照"></div>':'<div class="home-profile-photo" aria-label="首页合照位置"><div class="photo-placeholder"><span>HOME · FAMILY</span><b>家庭影像</b></div></div>')+'</section>';
 const left='<div class="home-main-stack"><section class="content-block"><div class="section-heading"><div><span class="eyebrow">PERSONAL JOURNEY</span><h2>个人经历</h2></div></div><div class="home-education">'+timeline+'</div><p class="home-motto-line">'+escapeHTML(homeProfile.quote||'')+'</p></section>'+
 '<section class="content-block" id="admin-awards"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉与成长</h2></div></div><div class="awards-gallery">'+(awards||'<p class="muted">暂无公开荣誉记录。</p>')+'</div></section>'+
 '<section class="content-block" id="admin-dates"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期 · 倒计时</h2></div><span class="muted">动态更新</span></div><div class="countdown-grid">'+(dates||'<p class="muted">暂无公开日期。</p>')+'</div></section>'+
 '<section class="content-block home-sitemap"><div class="section-heading"><div><span class="eyebrow">EXPLORE</span><h2>探索</h2></div><span class="muted">内容空间</span></div><div class="section-links">'+sitemap+'</div></section></div>';
 const right='<aside class="home-side-stack">'+calendarMarkup()+
 '<section class="content-block home-recent"><div class="section-heading"><div><span class="eyebrow">LATEST POSTS</span><h2>最新发布</h2></div><span class="muted">'+posts.length+' 条公开记录</span></div>'+(recent||'<div class="empty-state compact-empty"><p>新的记录，正在等待被写下。</p><button class="pill-white" id="home-login">登录 / 注册</button></div>')+'</section></aside>';
 return profile+'<div class="home-grid">'+left+right+'</div>';
}
function downloadsMarkup(){
 const root=sitePages.find(p=>p.slug==='downloads'&&!p.parent_id&&!p.deleted_at);
 const categories=root?sitePages.filter(p=>p.parent_id===root.id&&p.is_public&&p.status==='published'&&!p.deleted_at).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)):[];
 const cards=categories.map(p=>{
  const count=sitePages.filter(x=>x.parent_id===p.id&&x.is_public&&x.status==='published'&&!x.deleted_at).length;
  return '<a class="download-category-card" href="#'+escapeHTML(p.slug)+'" data-view="'+escapeHTML(p.slug)+'"><b>'+escapeHTML(p.title)+'</b><small>'+escapeHTML(p.summary||'进入'+p.title+'分页')+'</small><span>'+count+' 个下设分页 →</span></a>';
 }).join('');
 return '<header class="feed-header"><h1>下载中心</h1><p>办公软件、科研工具、创作工具、游戏与模组，以及个人授权分享资源。每个分类都有独立分页，资源条目由管理员在管理后台维护。</p></header><section class="content-block"><div class="section-heading"><h2>资源分类</h2><span class="muted">'+categories.length+' 个已公开分类</span></div><div class="section-links download-category-grid">'+(cards||'<p class="muted">当前还没有已公开分类。管理员可在“管理后台 → 网站结构与分页管理”中新增栏目，并将父级选择为“下载中心”。</p>')+'</div></section><section class="content-block"><h2>下载与安全说明</h2><p>资源页面应标注官方来源、版本、平台、文件大小、校验值和再分发许可。仅公开官方安装包、可信镜像或站点所有者具有合法分发权的文件。</p><p class="muted">不提供未经授权的商业软件、游戏本体、付费数据库镜像或绕过版权保护的下载。</p></section>';
}


function buildAdminSectionsMarkup(){return '<header class="feed-header"><h1>管理后台</h1><p>所有修改均通过表单完成，不需要编辑代码。</p></header>'+
'<section class="content-block" id="admin-home-profile"><h2>首页个人资料</h2><p>修改首页姓名、介绍、个人格言和教育经历。</p>'+profileAdminMarkup()+'</section>'+
'<section class="content-block" id="admin-home-media"><div class="section-heading"><div><span class="eyebrow">HOMEPAGE MEDIA</span><h2>首页照片管理</h2></div></div><div class="oa-photo-preview" id="home-photo-preview"><span>尚未上传首页照片</span></div><label class="upload-control">选择首页合照<input id="home-photo-upload" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="form-note">JPG / PNG / WebP，最大 5 MB。上传到公开空间后，所有访客都可看到。</p></section>'+
'<section class="content-block" id="admin-dates"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期与倒计时</h2></div><button class="pill-outline" id="date-add">新增日期</button></div><div id="date-admin-list">'+dateAdminListMarkup()+'</div>'+dateEditorMarkup()+'</section>'+
'<section class="content-block" id="admin-awards"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉证书与成长记录</h2></div><button class="pill-outline" id="award-add">新增荣誉</button></div><div id="award-admin-list">'+awardAdminListMarkup()+'</div>'+awardEditorMarkup()+'</section>'+
'<section class="content-block" id="admin-social"><div class="section-heading"><div><span class="eyebrow">SOCIAL PROFILES</span><h2>社交平台管理</h2></div><button class="pill-outline" id="social-add">添加账号</button></div><div id="social-admin-list">'+socialAdminListMarkup()+'</div><form id="social-form" class="social-editor hidden"><input type="hidden" id="social-index"><label>平台<select id="social-platform"><option value="github">GitHub</option><option value="telegram">Telegram</option><option value="wechat">WeChat</option><option value="weibo">Weibo</option><option value="douyin">抖音 / TikTok</option><option value="bilibili">Bilibili</option><option value="xiaohongshu">小红书</option></select></label><label>显示名称<input id="social-name" required maxlength="40" placeholder="例如：GitHub · Untholionleen"></label><label>主页链接 / 联系地址<input id="social-url" required maxlength="500" placeholder="https://…"></label><label>图标图片地址（可留空）<input id="social-icon" maxlength="500" placeholder="https://…/icon.png"></label><label>或上传平台图标<input id="social-icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label><label>排序数字<input id="social-order" type="number" value="10" min="0" max="999"></label><label class="inline-check"><input id="social-public" type="checkbox" checked> 在首页公开展示</label><div class="form-actions"><button class="pill-white" type="submit">保存账号</button><button class="pill-outline" type="button" id="social-cancel">取消</button></div></form></section>'+
'<section class="content-block" id="admin-pages"><h2>网站结构与分页管理</h2><p>新增栏目、嵌套子页面、内部页面、外部链接和内容区块；公开后自动出现在导航与网站地图。</p>'+pageAdminMarkup()+'</section>'+'<section class="content-block" id="admin-brand"><h2>站点品牌设置</h2>'+brandAdminMarkup()+'</section>'+'<section class="content-block" id="admin-media"><h2>媒体资源库</h2><p>上传图片、视频、音频、PDF、压缩包等文件，生成可嵌入页面的 HTTP/HTTPS 地址。</p>'+mediaAdminMarkup()+'</section>'+'<section class="content-block" id="admin-posts"><h2>文章与发布内容管理</h2><p>集中查看已发布文章和草稿，可编辑正文、调整栏目、切换公开状态、撤回或删除。</p>'+postAdminMarkup()+'</section>'+'<section class="content-block" id="admin-account"><h2>内容与账户</h2><button class="pill-white" id="oa-compose">新建记录</button> <button class="pill-outline" id="oa-security">账户安全</button> <button class="pill-outline" id="oa-invite">邀请成员</button></section>';}
const adminPageFiles={dashboard:'index',homepage:'homepage',profile:'profile',homepageMedia:'homepage-media',dates:'dates',awards:'awards',social:'social',brand:'brand',pages:'pages',content:'content',media:'media',accounts:'accounts',cases:'cases',reviews:'reviews',messages:'messages',system:'system'};
function adminPageFile(key){return adminPageFiles[key]||'index';}
const adminPages={
 dashboard:{title:'管理总览',subtitle:'站点状态、待办事项与常用管理入口。'},
 homepage:{title:'首页管理',subtitle:'个人展示区设置与内容维护入口。'},
 profile:{title:'个人资料',subtitle:'姓名、中英文介绍、教育经历、个人格言与简介。'},
 homepageMedia:{title:'首页图片',subtitle:'管理首页背景照片与公开展示图片。'},
 dates:{title:'日历与倒计时',subtitle:'重要日期、纪念日、目标时间及首页倒计时。'},
 awards:{title:'荣誉与证书',subtitle:'证书图片、颁发单位、日期、描述与公开范围。'},
 social:{title:'社交账号',subtitle:'平台名称、主页地址、二维码、图标和排序。'},
 brand:{title:'品牌设置',subtitle:'站点名称、Logo 地址与启动动画参数。'},
 pages:{title:'网站结构与分页',subtitle:'栏目树、分页、外部链接、内容区块、检索与回收站。'},
 content:{title:'文章与内容',subtitle:'文章撰写、富文本、附件、草稿、发布与撤回。'},
 media:{title:'媒体与文件',subtitle:'图片、视频、音频、文档及分享资源管理。'},
 accounts:{title:'账户与成员',subtitle:'邀请成员、账户安全与登录保护。'},
 cases:{title:'事项办理中心',subtitle:'服务申请、受理分派、办理进度与事项归档。'},
 reviews:{title:'审核与复核',subtitle:'审核任务、补正、通过、退回和办理意见。'},
 messages:{title:'站内沟通',subtitle:'会话、群组、频道和消息记录。'},
 system:{title:'系统与安全审计',subtitle:'系统状态、操作审计、页面版本与安全边界。'}
};
function adminAllowedPages(){return ({owner:Object.keys(adminPages),admin:Object.keys(adminPages),section_manager:['dashboard','pages','content','cases','reviews'],reviewer:['dashboard','cases','reviews'],auditor:['dashboard','system']})[currentRole]||['dashboard'];}
function adminNavMarkup(active){const visible=adminAllowedPages();return Object.entries(adminPages).filter(([key])=>visible.includes(key)).map(([key,item])=>'<a class="admin-nav-link '+(key===active?'active':'')+'" href="./admin/'+adminPageFile(key)+'.html#oa"><b>'+escapeHTML(item.title)+'</b><small>'+escapeHTML(item.subtitle)+'</small></a>').join('');}
function renderAdminDashboardMarkup(){
 const allowed=adminAllowedPages();const cards=Object.entries(adminPages).filter(([key])=>key!=='dashboard'&&allowed.includes(key)).map(([key,item])=>'<a class="admin-dashboard-card" href="./admin/'+adminPageFile(key)+'.html#oa"><span class="admin-card-kicker">MANAGEMENT</span><b>'+escapeHTML(item.title)+'</b><small>'+escapeHTML(item.subtitle)+'</small><span class="admin-card-action">进入管理 →</span></a>').join('');
 return '<section class="admin-dashboard-welcome"><span class="eyebrow">UL’S BLOG · ADMIN WORKSPACE</span><h2>管理工作台</h2><p>从这里管理网站内容、页面结构、媒体资源与账户安全。修改内容不需要编写代码。</p></section><section class="admin-dashboard-grid">'+cards+'</section><section class="content-block admin-system-note"><h2>工作原则</h2><p>先保存草稿，再预览，确认后发布。页面编辑器采用本地与 Supabase 双重草稿保存；正式发布仍以数据库权限和审核状态为准。</p><p class="muted">静态站点由 GitHub Pages 提供，Supabase 负责身份认证、数据库和文件存储。</p></section>';
}
function renderAdminHomeHubMarkup(){
 const keys=['profile','homepageMedia','dates','awards','social','brand'];
 const cards=keys.map(key=>'<a class="admin-dashboard-card" href="./admin/'+adminPageFile(key)+'.html#oa"><span class="admin-card-kicker">HOMEPAGE</span><b>'+escapeHTML(adminPages[key].title)+'</b><small>'+escapeHTML(adminPages[key].subtitle)+'</small><span class="admin-card-action">进入管理 →</span></a>').join('');
 return '<section class="admin-dashboard-welcome"><span class="eyebrow">HOMEPAGE MANAGEMENT</span><h2>首页管理</h2><p>主页的每一个组件都有单独管理页面。保存后返回用户端即可查看更新结果。</p></section><section class="admin-dashboard-grid">'+cards+'</section>';
}
function renderAdminPageMarkup(page){
 const allowed=adminAllowedPages();const selected=adminPages[page]&&allowed.includes(page)?page:'dashboard';
 const doc=new DOMParser().parseFromString(buildAdminSectionsMarkup(),'text/html');
 const dateSection=[...doc.querySelectorAll('section.content-block')].find(x=>x.querySelector('h2')?.textContent.includes('重要日期'));
 const awardSection=[...doc.querySelectorAll('section.content-block')].find(x=>x.querySelector('h2')?.textContent.includes('荣誉证书'));
 if(dateSection)dateSection.id='admin-dates';
 if(awardSection)awardSection.id='admin-awards';
 const ids={
  profile:['admin-home-profile'],
  homepageMedia:['admin-home-media'],
  dates:['admin-dates'],
  awards:['admin-awards'],
  social:['admin-social'],
  brand:['admin-brand'],
  pages:['admin-pages'],
  content:['admin-posts'],
  media:['admin-media'],
  accounts:['admin-account']
 };
 const content=selected==='dashboard'?renderAdminDashboardMarkup():selected==='homepage'?renderAdminHomeHubMarkup():selected==='cases'?serviceCaseAdminMarkup():selected==='reviews'?reviewTaskAdminMarkup():selected==='accounts'?adminUsersMarkup():selected==='messages'?adminMessagesMarkup():selected==='system'?systemAdminMarkup():(ids[selected]||[]).map(id=>doc.getElementById(id)?.outerHTML||'').join('')||'<section class="content-block"><h2>系统与安全</h2><p>检查账户认证、RLS、存储桶、备份和部署状态。</p></section>';
 const item=adminPages[selected];
 return '<div class="admin-workspace"><aside class="admin-sidebar"><a class="admin-brand" href="./admin/index.html#oa"><img class="admin-ul-mark" src="./assets/ul-mark.svg?v=30" alt="UL"><span><b>UL’s Blog</b><small>综合办公管理平台</small></span></a><nav class="admin-main-nav" aria-label="管理功能">'+adminNavMarkup(selected)+'</nav><a class="admin-back-link" href="./index.html#home">← 返回用户端</a></aside><main class="admin-main"><header class="admin-page-header"><div><span class="eyebrow">ADMINISTRATION</span><h1>'+escapeHTML(item.title)+'</h1><p>'+escapeHTML(item.subtitle)+'</p></div><span class="admin-user-pill">'+escapeHTML(currentUser?.email||'已登录管理员')+'</span></header>'+content+'</main></div>';
}


function caseStatusLabel(status){
 const map={draft:'草稿',submitted:'已提交',accepted:'已受理',processing:'办理中',need_materials:'待补材料',under_review:'待审核',returned:'已退回',rejected:'已拒绝',completed:'已办结',withdrawn:'已撤回',archived:'已归档',cancelled:'已取消'};
 return map[status]||status||'未知';
}
function serviceCaseRequestMarkup(){
 const domains=[['personal','个人事务'],['business','企业事务'],['education','教育服务'],['culture','文化创作'],['library','图书馆与资料'],['other','其他事项']];
 if(!currentUser)return '<section class="content-block"><h2>线上事项申请</h2><p>登录后可提交个人或企业事务申请，在线上传材料并跟踪办理状态。</p><button class="pill-white" id="case-login">登录后申请</button></section>';
 return '<section class="content-block case-request-panel"><div class="section-heading"><div><span class="eyebrow">ONLINE SERVICE</span><h2>在线事项申请</h2></div><span class="muted">统一受理入口</span></div><p>请按实际需要提交最少必要信息。请勿在说明栏填写完整身份证号、银行卡密码或其他无关敏感信息。</p><form id="service-case-form" class="social-editor"><label>业务领域<select id="case-domain" required>'+domains.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('')+'</select></label><label>事项类别<select id="case-type" required><option value="consultation">业务咨询</option><option value="document-assistance">材料协助</option><option value="website-service">网页设计与技术服务</option><option value="academic-support">学科与学习支持</option><option value="content-cooperation">内容与创作合作</option><option value="library-research">文献与资料检索</option><option value="other-service">其他服务</option></select></label><label>事项标题<input id="case-title" required maxlength="180" placeholder="请概括您的申请事项"></label><label>事项说明<textarea id="case-description" rows="4" maxlength="12000" required placeholder="说明需求、背景与期望结果。"></textarea></label><label class="inline-check"><input id="case-sensitive" type="checkbox"> 本事项可能包含个人或企业敏感材料（后续请通过私有附件上传）</label><label class="inline-check"><input id="case-consent" type="checkbox" required> 我已阅读并同意<a href="#privacy" data-view="privacy">《个人信息处理说明》</a>，理解资料仅用于本次事项办理。</label><div class="form-actions"><button class="pill-white" type="submit">提交申请</button></div><p class="form-note">提交后生成事项编号；状态变化与办理记录会保留。提交不代表服务已受理或承诺办理结果。</p></form></section><section class="content-block"><div class="section-heading"><h2>我的申请</h2><button id="case-reload" class="pill-outline" type="button">刷新</button></div><div id="my-case-list"><p class="muted">正在读取申请记录…</p></div></section>';
}
async function renderMyServiceCases(){
 const box=$('#my-case-list');if(!box||!db||!currentUser)return;
 box.innerHTML='<p class="muted">正在读取申请记录…</p>';
 const {data,error}=await db.from('service_cases').select('id,case_number,business_domain,case_type,title,status,created_at,updated_at').eq('requester_id',currentUser.id).order('created_at',{ascending:false}).limit(50);
 if(error){box.innerHTML='<p class="error-text">申请记录读取失败：'+escapeHTML(error.message)+'</p>';return;}
 box.innerHTML=(data||[]).map(c=>'<article class="case-user-row"><div class="case-user-heading"><b>'+escapeHTML(c.case_number)+'</b><span class="case-status case-status-'+escapeHTML(c.status)+'">'+caseStatusLabel(c.status)+'</span></div><h3>'+escapeHTML(c.title)+'</h3><p>'+escapeHTML(c.business_domain)+' · '+escapeHTML(c.case_type)+' · '+postTimeLabel(c.created_at)+'</p><div class="case-actions"><button type="button" data-case-events="'+escapeHTML(c.id)+'">办理记录</button><label class="case-upload-label">补充材料<input type="file" data-case-file="'+escapeHTML(c.id)+'" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.txt"></label><button type="button" data-case-upload="'+escapeHTML(c.id)+'">上传材料</button></div><div class="case-event-list" id="case-events-'+escapeHTML(c.id)+'"></div></article>').join('')||'<p class="muted">您还没有提交事项。</p>';
 box.querySelectorAll('[data-case-events]').forEach(b=>b.onclick=async()=>{
  const target=$('#case-events-'+b.dataset.caseEvents);if(!target)return;
  target.innerHTML='<p class="muted">正在读取记录…</p>';
  const {data,error}=await db.from('service_case_events').select('event_type,from_status,to_status,note,created_at').eq('case_id',b.dataset.caseEvents).order('created_at',{ascending:true});
  target.innerHTML=error?'<p class="error-text">'+escapeHTML(error.message)+'</p>':(data||[]).map(e=>'<p><b>'+escapeHTML(e.event_type)+'</b> · '+escapeHTML(e.note)+' <small>'+dateText((e.created_at||'').slice(0,10))+'</small>'+(e.to_status?' · '+caseStatusLabel(e.to_status):'')+'</p>').join('')||'<p class="muted">暂无办理记录。</p>';
 });
 box.querySelectorAll('[data-case-upload]').forEach(b=>b.onclick=async()=>{
  const id=b.dataset.caseUpload,file=box.querySelector('[data-case-file="'+id+'"]')?.files?.[0];if(!file)return say('请先选择需要上传的材料。');
  const allowed=['application/pdf','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain'];
  if(!allowed.includes(file.type)||file.size>50*1024*1024)return say('文件格式不支持，或超过 50 MB。');
  const safe=file.name.replace(/[^\p{L}\p{N}._-]+/gu,'_').slice(-120)||'attachment';
  const path=id+'/'+currentUser.id+'/'+Date.now()+'-'+safe;
  b.disabled=true;
  try{
   const {error:upErr}=await db.storage.from('case-documents').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});if(upErr)throw upErr;
   let hash=null;try{const raw=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());hash=[...new Uint8Array(raw)].map(x=>x.toString(16).padStart(2,'0')).join('');}catch(e){}
   const {error:rowErr}=await db.from('service_case_documents').insert({case_id:id,uploaded_by:currentUser.id,storage_path:path,file_name:file.name,mime_type:file.type,file_size:file.size,sha256:hash});if(rowErr){await db.storage.from('case-documents').remove([path]);throw rowErr;}
   say('材料上传成功');box.querySelector('[data-case-file="'+id+'"]').value='';
  }catch(e){say('上传失败：'+e.message);}finally{b.disabled=false;}
 });
}
function serviceCaseAdminMarkup(){
 return '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">CASE MANAGEMENT</span><h2>事项办理清单</h2></div><button type="button" class="pill-outline" id="admin-cases-refresh">重新读取</button></div><p>展示您有权处理的事项。Owner/Admin 可查看全站事项；被分派的办理人员只能查看分派给自己的事项。</p><div class="case-admin-toolbar"><input id="admin-case-search" type="search" placeholder="搜索事项编号、标题"><select id="admin-case-filter"><option value="">全部状态</option><option value="submitted">已提交</option><option value="accepted">已受理</option><option value="processing">办理中</option><option value="need_materials">待补材料</option><option value="under_review">待审核</option><option value="returned">已退回</option><option value="completed">已办结</option></select></div><div id="admin-case-list"><p class="muted">正在读取事项…</p></div></section>';
}
async function renderAdminCases(){
 const box=$('#admin-case-list');if(!box||!db)return;
 box.innerHTML='<p class="muted">正在读取事项…</p>';
 const {data,error}=await db.from('service_cases').select('id,case_number,requester_id,assigned_to,business_domain,case_type,title,description,status,priority,is_sensitive,created_at,due_at').order('created_at',{ascending:false}).limit(150);
 if(error){box.innerHTML='<p class="error-text">事项读取失败：'+escapeHTML(error.message)+'</p>';return;}
 window.__ulCases=data||[];
 const caseIds=(data||[]).map(c=>c.id);
 let documents=[];
 if(caseIds.length){
  const {data:docs,error:docError}=await db.from('service_case_documents').select('id,case_id,uploaded_by,storage_path,file_name,mime_type,file_size,sha256,review_status,review_note,created_at').in('case_id',caseIds).order('created_at',{ascending:false}).limit(500);
  if(docError)console.warn('case documents could not be read:',docError.message);
  documents=docs||[];
 }
 const docsByCase=new Map();
 for(const d of documents){if(!docsByCase.has(d.case_id))docsByCase.set(d.case_id,[]);docsByCase.get(d.case_id).push(d);}
 const isPrivileged=['owner','admin'].includes(currentRole);
 const draw=()=>{
  const q=($('#admin-case-search')?.value||'').trim().toLowerCase(),status=$('#admin-case-filter')?.value||'';
  const rows=(window.__ulCases||[]).filter(c=>(!status||c.status===status)&&(!q||[c.case_number,c.title,c.business_domain].join(' ').toLowerCase().includes(q)));
  box.innerHTML=rows.map(c=>{
   const docs=(docsByCase.get(c.id)||[]).map(d=>'<div class="case-document-row"><div><b>'+escapeHTML(d.file_name)+'</b><small>'+escapeHTML(d.mime_type)+' · '+Math.ceil(d.file_size/1024)+' KB · '+escapeHTML(d.sha256||'未计算哈希')+'</small></div><span class="case-status">'+escapeHTML(d.review_status)+'</span><button type="button" data-case-doc-open="'+escapeHTML(d.id)+'">生成查看链接</button>'+(isPrivileged?'<label>材料审核<select data-doc-status="'+escapeHTML(d.id)+'">'+['pending','accepted','replace_requested','rejected'].map(x=>'<option value="'+x+'" '+(x===d.review_status?'selected':'')+'>'+x+'</option>').join('')+'</select></label><input data-doc-note="'+escapeHTML(d.id)+'" maxlength="2000" value="'+escapeHTML(d.review_note||'')+'" placeholder="材料审核意见"><button type="button" data-doc-save="'+escapeHTML(d.id)+'">保存材料审核</button>':'')+'<span id="case-doc-link-'+escapeHTML(d.id)+'"></span></div>').join('')||'<p class="muted">申请人尚未上传材料。</p>';
   const canManage=['owner','admin'].includes(currentRole)||c.assigned_to===currentUser?.id;
   const controls=canManage?'<div class="case-admin-edit"><label>办理状态<select data-case-status="'+escapeHTML(c.id)+'">'+['submitted','accepted','processing','need_materials','under_review','returned','rejected','completed','withdrawn','archived','cancelled'].map(s=>'<option value="'+s+'" '+(s===c.status?'selected':'')+'>'+caseStatusLabel(s)+'</option>').join('')+'</select></label><label>办理人 UUID<input data-case-assignee="'+escapeHTML(c.id)+'" value="'+escapeHTML(c.assigned_to||'')+'" placeholder="留空表示未分派"></label><button type="button" data-case-save-admin="'+escapeHTML(c.id)+'">保存办理状态</button>'+(isPrivileged?'<button type="button" data-case-task="'+escapeHTML(c.id)+'">转入审核</button>':'')+'</div>':'<p class="muted">您以审核身份查看此事项，不可直接修改办理状态。</p>';
   return '<article class="case-admin-row"><div class="case-admin-head"><div><small>'+escapeHTML(c.case_number)+' · '+escapeHTML(c.business_domain)+' / '+escapeHTML(c.case_type)+'</small><h3>'+escapeHTML(c.title)+'</h3></div><span class="case-status case-status-'+escapeHTML(c.status)+'">'+caseStatusLabel(c.status)+'</span></div><p>'+escapeHTML((c.description||'').slice(0,340))+(c.is_sensitive?' · 含敏感材料':'')+'</p>'+controls+'<section class="case-documents"><h4>申请材料（'+(docsByCase.get(c.id)||[]).length+'）</h4>'+docs+'</section></article>';
  }).join('')||'<p class="muted">没有符合条件的事项。</p>';
  box.querySelectorAll('[data-case-save-admin]').forEach(b=>b.onclick=async()=>{
   const id=b.dataset.caseSaveAdmin,status=box.querySelector('[data-case-status="'+id+'"]').value,assignee=box.querySelector('[data-case-assignee="'+id+'"]').value.trim()||null;
   if(assignee&&!/^[0-9a-f-]{36}$/i.test(assignee))return say('办理人 UUID 格式不正确。');
   b.disabled=true;const {error}=await db.from('service_cases').update({status,assigned_to:assignee}).eq('id',id);b.disabled=false;
   if(error)return say('保存失败：'+error.message);say('事项已更新，系统已记录状态变更');await renderAdminCases();
  });
  box.querySelectorAll('[data-case-task]').forEach(b=>b.onclick=()=>{try{sessionStorage.setItem('ulblog-review-case-id',b.dataset.caseTask);}catch(e){}location.href='./admin/reviews.html#oa';});
  box.querySelectorAll('[data-case-doc-open]').forEach(b=>b.onclick=async()=>{
   const doc=documents.find(d=>d.id===b.dataset.caseDocOpen);if(!doc)return;
   const target=$('#case-doc-link-'+doc.id);b.disabled=true;
   const {data:signed,error:signError}=await db.storage.from('case-documents').createSignedUrl(doc.storage_path,900);
   b.disabled=false;
   if(signError)return say('生成材料查看链接失败：'+signError.message);
   target.innerHTML='<a href="'+escapeHTML(signed.signedUrl)+'" target="_blank" rel="noopener noreferrer">打开（15 分钟有效）</a>';
  });
  box.querySelectorAll('[data-doc-save]').forEach(b=>b.onclick=async()=>{
   const id=b.dataset.docSave,review_status=box.querySelector('[data-doc-status="'+id+'"]').value,review_note=box.querySelector('[data-doc-note="'+id+'"]').value.trim();
   b.disabled=true;const {error}=await db.from('service_case_documents').update({review_status,review_note,reviewed_at:new Date().toISOString()}).eq('id',id);b.disabled=false;
   if(error)return say('材料审核保存失败：'+error.message);say('材料审核意见已保存');await renderAdminCases();
  });
 };
 $('#admin-case-search')?.addEventListener('input',draw);$('#admin-case-filter')?.addEventListener('change',draw);draw();
}
function reviewTaskAdminMarkup(){
 const canAssign=['owner','admin','section_manager'].includes(currentRole);
 return '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">REVIEW WORKFLOW</span><h2>审核任务</h2></div><button type="button" class="pill-outline" id="review-refresh">刷新</button></div>'+(canAssign?'<form id="review-task-form" class="social-editor hidden"><input type="hidden" id="review-case-id"><label>事项 UUID<input id="review-case-id-display" readonly placeholder="从事项中心自动带入"></label><label>审核人 UUID<input id="reviewer-id" required placeholder="已授权审核人员的用户 UUID"></label><label>审核说明<textarea id="review-instructions" rows="3" maxlength="3000"></textarea></label><label>截止日期<input id="review-due" type="date"></label><div class="form-actions"><button class="pill-white" type="submit">创建审核任务</button><button type="button" class="pill-outline" id="review-cancel">取消</button></div></form>':'<p class="muted">这里显示分派给您的审核任务。请按任务要求完成审核并填写意见。</p>')+'<div id="review-task-list"><p class="muted">正在读取审核任务…</p></div></section><section class="content-block"><div class="section-heading"><div><span class="eyebrow">TRUST & SAFETY</span><h2>内容举报与安全处置</h2></div><button type="button" class="pill-outline" id="reports-refresh">刷新举报</button></div><div id="content-report-list"><p class="muted">正在读取举报…</p></div></section>';
}
async function renderReviewTasks(){
 const box=$('#review-task-list');if(!box||!db)return;
 const query=db.from('review_tasks').select('id,case_id,reviewer_id,assigned_by,status,instructions,decision_note,due_at,created_at,completed_at').order('created_at',{ascending:false}).limit(100);
 const {data,error}=await query;if(error){box.innerHTML='<p class="error-text">'+escapeHTML(error.message)+'</p>';return;}
 box.innerHTML=(data||[]).map(t=>'<article class="case-admin-row"><div class="case-admin-head"><b>审核任务 · '+escapeHTML(t.id.slice(0,8))+'</b><span class="case-status">'+escapeHTML(t.status)+'</span></div><p>事项：'+escapeHTML(t.case_id)+' · 审核人：'+escapeHTML(t.reviewer_id||'未分派')+'</p><p>'+escapeHTML(t.instructions||'暂无审核说明')+'</p><label>处理意见<textarea data-review-note="'+t.id+'" rows="2" maxlength="4000">'+escapeHTML(t.decision_note||'')+'</textarea></label><div class="case-admin-edit"><select data-review-status="'+t.id+'">'+['pending','in_progress','approved','returned','rejected','cancelled'].map(s=>'<option value="'+s+'" '+(s===t.status?'selected':'')+'>'+s+'</option>').join('')+'</select><button type="button" data-review-save="'+t.id+'">保存审核结果</button></div></article>').join('')||'<p class="muted">目前没有审核任务。</p>';
 box.querySelectorAll('[data-review-save]').forEach(b=>b.onclick=async()=>{const id=b.dataset.reviewSave,decision_note=box.querySelector('[data-review-note="'+id+'"]').value,status=box.querySelector('[data-review-status="'+id+'"]').value;const {error}=await db.from('review_tasks').update({decision_note,status,completed_at:['approved','returned','rejected','cancelled'].includes(status)?new Date().toISOString():null}).eq('id',id);if(error)return say('审核结果保存失败：'+error.message);say('审核结果已保存');await renderReviewTasks();});
}
function adminUsersMarkup(){
 return '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">USER DIRECTORY</span><h2>账户与成员目录</h2></div><button class="pill-outline" id="oa-invite">邀请新成员</button></div><p>这里只显示已创建公开资料的账户。不会在此展示邮箱、证件或私密资料。Owner 负责最高权限分配；Admin 仅能按数据库规则调整普通编辑成员。停用会阻止后续登录与刷新，但已经签发的访问令牌可能持续有效至到期。</p><div id="admin-users-list"><p class="muted">正在读取账户目录…</p></div></section><section class="content-block"><h2>业务域授权</h2><p>Owner 可以为 Section Manager / Reviewer 赋予具体模块权限。授权范围与账户角色分开存储。</p><div id="admin-grants-list"><p class="muted">正在读取业务域授权…</p></div></section>';
}
function systemAdminMarkup(){return '<section class="admin-dashboard-welcome"><span class="eyebrow">SYSTEM & GOVERNANCE</span><h2>系统运行与安全治理</h2><p>GitHub Pages 承载前端，Supabase 提供身份认证、数据库和文件存储。敏感材料与会话附件保存在私有存储桶。</p></section><section class="admin-system-grid"><div><b>静态部署</b><p>GitHub Pages · GitHub Actions</p></div><div><b>身份与权限</b><p>Supabase Auth · site_roles · site_role_grants</p></div><div><b>文件隔离</b><p>私有事项材料、证书、文档、资源与会话附件</p></div><div><b>版本保护</b><p>页面修订记录 · 本地草稿 · 云端私有草稿</p></div></section><section class="content-block"><div class="section-heading"><div><span class="eyebrow">AUDIT TRAIL</span><h2>操作审计中心</h2></div><button type="button" class="pill-outline" id="audit-refresh">刷新审计记录</button></div><p>记录事项、审核、材料、角色授权、页面发布与版本操作。审计列表只读，不展示私信正文或文件内容。</p><div id="audit-log-list"><p class="muted">正在读取审计记录…</p></div></section><p class="form-note">安全提示：密码泄露保护仍需在 Supabase Auth 安全设置中启用；数据库备份与恢复演练也需要在项目控制台完成。</p>';}
async function renderAdminAudit(){
 const box=$('#audit-log-list');if(!box||!db)return;box.innerHTML='<p class="muted">正在读取审计记录…</p>';
 const {data,error}=await db.from('audit_logs').select('id,actor_id,action,target_table,target_id,metadata,created_at').order('created_at',{ascending:false}).limit(100);
 if(error){box.innerHTML='<p class="error-text">审计记录读取失败：'+escapeHTML(error.message)+'</p>';return;}
 const ids=[...new Set((data||[]).map(x=>x.actor_id).filter(Boolean))];let people=[];
 if(ids.length){const result=await db.from('profiles').select('id,display_name,username').in('id',ids);people=result.data||[];}
 const labels=new Map(people.map(x=>[x.id,x.display_name||x.username||x.id.slice(0,8)]));
 box.innerHTML=(data||[]).map(x=>'<article class="audit-log-row"><div class="audit-log-head"><b>'+escapeHTML(x.action)+'</b><time>'+escapeHTML(new Date(x.created_at).toLocaleString())+'</time></div><p>操作者：'+escapeHTML(labels.get(x.actor_id)||'系统 / 已删除账户')+' · 对象：'+escapeHTML(x.target_table||'—')+' · ID：'+escapeHTML((x.target_id||'—').slice(0,18))+'</p><small>'+escapeHTML(JSON.stringify(x.metadata||{}))+'</small></article>').join('')||'<p class="muted">暂无操作记录。</p>';
}
function wireAdminAudit(){if(!$('#audit-log-list')||!db)return;$('#audit-refresh')?.addEventListener('click',renderAdminAudit);renderAdminAudit();}
async function renderAdminUsers(){
 const box=$('#admin-users-list'),grantsBox=$('#admin-grants-list');if(!box||!db)return;
 const [profilesResult,rolesResult,grantsResult,authResult]=await Promise.all([
  db.from('profiles').select('id,display_name,username,bio,avatar_url').order('display_name').limit(250),
  db.from('site_roles').select('user_id,role').limit(250),
  db.from('site_role_grants').select('id,user_id,module_slug,can_create,can_edit,can_publish,can_review,granted_by').limit(500),
  db.functions.invoke('admin-user-management',{body:{action:'list',page:1,perPage:100}})
 ]);
 if(profilesResult.error||rolesResult.error){box.innerHTML='<p class="error-text">账户目录读取失败：'+escapeHTML((profilesResult.error||rolesResult.error).message)+'</p>';return;}
 const roles=new Map((rolesResult.data||[]).map(x=>[x.user_id,x.role]));
 const authUsers=new Map((authResult.data?.users||[]).map(x=>[x.id,x]));
 const options=currentRole==='owner'?['member','editor','reviewer','section_manager','auditor','admin']:['member','editor'];
 const authWarning=authResult.error?'<p class="form-note">认证账户状态暂不可读取：'+escapeHTML(authResult.error.message)+'。公开资料与角色仍可查看。</p>':'<p class="form-note">当前列出最近 100 个认证账户；停用采用可恢复的登录封禁，不删除历史业务记录。</p>';
 box.innerHTML=authWarning+((profilesResult.data||[]).map(u=>{
  const role=roles.get(u.id)||'member',locked=role==='owner'||u.id===currentUser.id,account=authUsers.get(u.id);
  const suspended=!!(account?.banned_until&&new Date(account.banned_until).getTime()>Date.now());
  const canManage=currentRole==='owner'?(role!=='owner'&&u.id!==currentUser.id):(['member','editor'].includes(role)&&u.id!==currentUser.id);
  return '<article class="user-admin-row"><div><b>'+escapeHTML(u.display_name||u.username||'未设置名称')+'</b><small>@'+escapeHTML(u.username||'未设置用户名')+' · '+escapeHTML(account?.email||'认证邮箱暂不可用')+'</small><small>状态：'+(account?(suspended?'已停用':'正常'):'未匹配认证账户')+' · 最近登录：'+escapeHTML(account?.last_sign_in_at?new Date(account.last_sign_in_at).toLocaleString():'暂无记录')+'</small><code class="user-uuid">'+escapeHTML(u.id)+'</code><button type="button" class="copy-user-id" data-copy-user-id="'+escapeHTML(u.id)+'">复制用户 UUID</button></div><select data-user-role="'+escapeHTML(u.id)+'" '+(locked?'disabled':'')+'>'+[...new Set([role,...options])].map(x=>'<option value="'+x+'" '+(x===role?'selected':'')+'>'+x+'</option>').join('')+'</select><button type="button" data-user-role-save="'+escapeHTML(u.id)+'" '+(locked?'disabled':'')+'>保存角色</button>'+(account&&canManage?'<button type="button" data-account-toggle="'+escapeHTML(u.id)+'" data-account-action="'+(suspended?'restore':'suspend')+'">'+(suspended?'恢复账户':'停用账户')+'</button>':'')+'</article>';
 }).join('')||'<p class="muted">还没有可显示的账户资料。</p>');
 box.querySelectorAll('[data-copy-user-id]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copyUserId);say('用户 UUID 已复制');}catch(e){window.prompt('复制用户 UUID',b.dataset.copyUserId);}});
 box.querySelectorAll('[data-user-role-save]').forEach(b=>b.onclick=async()=>{
  const id=b.dataset.userRoleSave,role=box.querySelector('[data-user-role="'+id+'"]').value;b.disabled=true;
  const {data,error}=await db.from('site_roles').update({role}).eq('user_id',id).select('user_id').maybeSingle();
  b.disabled=false;if(error)return say('角色调整失败：'+error.message);if(!data)return say('角色未变更：当前账户可能没有该项授权或角色记录不存在。');
  say('账户角色已更新');await renderAdminUsers();
 });
 box.querySelectorAll('[data-account-toggle]').forEach(b=>b.onclick=async()=>{
  const action=b.dataset.accountAction,userId=b.dataset.accountToggle;
  if(!confirm(action==='suspend'?'停用此账户？该用户将无法继续登录，但其历史事项、文件归属和审计记录会保留。':'恢复此账户的登录权限？'))return;
  b.disabled=true;const {data,error}=await db.functions.invoke('admin-user-management',{body:{action,userId}});
  b.disabled=false;if(error||!data?.ok)return say('账户状态调整失败：'+(error?.message||data?.error||'未知错误'));
  say(action==='suspend'?'账户已停用':'账户已恢复');await renderAdminUsers();
 });
 if(grantsBox){
  if(currentRole!=='owner'){grantsBox.innerHTML='<p class="muted">只有 Owner 可以新增、修改或撤销业务域授权。当前账户可以查看已授权范围。</p>'+(grantsResult.data||[]).map(g=>'<p>'+escapeHTML(g.user_id.slice(0,8))+' · '+escapeHTML(g.module_slug)+' · '+(g.can_edit?'编辑 ':'')+(g.can_publish?'发布 ':'')+(g.can_review?'审核':'')+'</p>').join('');}
  else{
   grantsBox.innerHTML=(grantsResult.data||[]).map(g=>'<article class="grant-admin-row"><span>'+escapeHTML(g.user_id.slice(0,8))+' · '+escapeHTML(g.module_slug)+'</span><span>'+(g.can_create?'新增 ':'')+(g.can_edit?'编辑 ':'')+(g.can_publish?'发布 ':'')+(g.can_review?'审核':'')+'</span><button type="button" data-grant-delete="'+g.id+'">撤销</button></article>').join('')+
   '<form id="grant-form" class="social-editor"><label>用户 UUID<input id="grant-user" required placeholder="用户 UUID"></label><label>业务栏目<select id="grant-module">'+['thoughts','education','culture','affairs','library','downloads','content','all'].map(x=>'<option value="'+x+'">'+x+'</option>').join('')+'</select></label><label class="inline-check"><input id="grant-create" type="checkbox">允许新增</label><label class="inline-check"><input id="grant-edit" type="checkbox">允许编辑</label><label class="inline-check"><input id="grant-publish" type="checkbox">允许发布</label><label class="inline-check"><input id="grant-review" type="checkbox">允许审核</label><button class="pill-white" type="submit">保存业务域授权</button></form>';
   grantsBox.querySelectorAll('[data-grant-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('确认撤销这条业务域授权？'))return;const {error}=await db.from('site_role_grants').delete().eq('id',b.dataset.grantDelete);if(error)return say(error.message);await renderAdminUsers();});
   $('#grant-form').onsubmit=async e=>{e.preventDefault();const payload={user_id:$('#grant-user').value.trim(),module_slug:$('#grant-module').value,granted_by:currentUser.id,can_create:$('#grant-create').checked,can_edit:$('#grant-edit').checked,can_publish:$('#grant-publish').checked,can_review:$('#grant-review').checked};const {error}=await db.from('site_role_grants').upsert(payload,{onConflict:'user_id,module_slug'});if(error)return say('授权失败：'+error.message);say('业务域权限已保存');await renderAdminUsers();};
  }
 }
}
function adminMessagesMarkup(){return '<section class="content-block"><h2>沟通系统状态</h2><p>站内私聊、群组和频道由用户端“消息”入口使用。管理员仅在依法处理举报或系统安全事件时，按权限访问必要记录。</p><p class="muted">本页面不提供管理员任意读取私人聊天内容的入口。</p></section>';}
function messageCenterMarkup(){
 if(!currentUser)return '<section class="content-block"><h2>消息中心</h2><p>登录后可使用私聊、群组和频道。</p><button class="pill-white" id="messages-login">登录 / 注册</button></section>';
 return '<header class="feed-header"><h1>消息</h1><p>私聊、群组和频道；消息与附件只对会话成员开放。</p></header><section class="content-block"><form id="new-conversation-form" class="chat-new-form"><label>会话类型<select id="chat-type"><option value="direct">私聊</option><option value="group">群组</option><option value="channel">频道</option></select></label><label>会话名称（群组 / 频道必填）<input id="chat-title" maxlength="160" placeholder="例如：制药工程学习小组"></label><label>参与者用户名（多个用逗号分隔）<input id="chat-usernames" required maxlength="800" placeholder="@username1, @username2"></label><button class="pill-white" type="submit">创建会话</button></form></section><section class="chat-shell"><aside class="chat-list-pane"><div class="section-heading"><h2>会话</h2><button type="button" id="chat-refresh" class="pill-outline">刷新</button></div><div id="conversation-list"><p class="muted">正在读取会话…</p></div></aside><section class="chat-thread-pane"><div id="message-thread"><p class="muted">选择左侧会话开始沟通。</p></div><form id="message-send-form" class="chat-send-form hidden"><textarea id="message-body" rows="2" maxlength="12000" placeholder="输入消息…"></textarea><label class="chat-file-pick">附件<input id="message-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.mp3,.mp4,.ogg,.webm,.txt,.docx,.xlsx"></label><button class="pill-white" type="submit">发送</button></form></section></section>';
}
async function renderConversationList(){
 const box=$('#conversation-list');if(!box||!currentUser)return;
 const {data:members,error}=await db.from('conversation_members').select('conversation_id,member_role,last_read_at').eq('user_id',currentUser.id).order('joined_at',{ascending:false}).limit(100);
 if(error){box.innerHTML='<p class="error-text">'+escapeHTML(error.message)+'</p>';return;}
 const ids=(members||[]).map(x=>x.conversation_id);
 if(!ids.length){box.innerHTML='<p class="muted">还没有会话。输入用户名创建私聊、群组或频道。</p>';return;}
 const {data:conversations,error:convError}=await db.from('conversations').select('id,conversation_type,title,updated_at,last_message_at').in('id',ids).order('updated_at',{ascending:false});
 if(convError){box.innerHTML='<p class="error-text">'+escapeHTML(convError.message)+'</p>';return;}
 const typeLabel={direct:'私聊',group:'群组',channel:'频道'};
 box.innerHTML=(conversations||[]).map(c=>'<button type="button" class="chat-conversation '+(c.id===activeConversationId?'active':'')+'" data-conversation="'+c.id+'"><b>'+escapeHTML(c.title||'未命名会话')+'</b><small>'+typeLabel[c.conversation_type]+' · '+dateText((c.last_message_at||c.updated_at||'').slice(0,10))+'</small></button>').join('');
 box.querySelectorAll('[data-conversation]').forEach(b=>b.onclick=async()=>{activeConversationId=b.dataset.conversation;await renderConversationList();await renderMessageThread(activeConversationId);});
}
async function renderMessageThread(id){
 const box=$('#message-thread'),form=$('#message-send-form');if(!box||!id)return;
 const [messageResult,membershipResult]=await Promise.all([db.from('messages').select('id,sender_id,body,created_at,attachment_path').eq('conversation_id',id).is('deleted_at',null).order('created_at',{ascending:true}).limit(150),db.from('conversation_members').select('member_role').eq('conversation_id',id).eq('user_id',currentUser.id).maybeSingle()]);
 const {data,error}=messageResult;const canSend=['owner','admin','member'].includes(membershipResult.data?.member_role);
 if(error){box.innerHTML='<p class="error-text">'+escapeHTML(error.message)+'</p>';return;}
 const rows=await Promise.all((data||[]).map(async m=>{
  let attachment='';
  if(m.attachment_path){
   const {data:signed,error:signError}=await db.storage.from('conversation-files').createSignedUrl(m.attachment_path,3600);
   if(!signError&&signed?.signedUrl)attachment='<p><a class="chat-attachment" href="'+escapeHTML(signed.signedUrl)+'" target="_blank" rel="noopener noreferrer">打开附件：'+escapeHTML(m.attachment_path.split('/').pop())+'</a></p>';
   else attachment='<p class="muted">附件暂不可用。</p>';
  }
  return '<article class="chat-message '+(m.sender_id===currentUser.id?'mine':'')+'"><p>'+escapeHTML(m.body||'')+'</p>'+attachment+'<small>'+postTimeLabel(m.created_at)+'</small></article>';
 }));
 box.innerHTML='<div class="chat-thread-heading"><b>会话</b><small>最近 150 条消息</small></div>'+(rows.join('')||'<p class="muted">这段会话还没有消息。</p>');
 form?.classList.remove('hidden');
 box.scrollTop=box.scrollHeight;
 await db.from('conversation_members').update({last_read_at:new Date().toISOString()}).eq('conversation_id',id).eq('user_id',currentUser.id);
 if(activeConversationChannel){await db.removeChannel(activeConversationChannel);activeConversationChannel=null;}
 activeConversationChannel=db.channel('ulblog-messages-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+id},async()=>{if(activeConversationId===id)await renderMessageThread(id);}).subscribe();
}
function wireMessageCenter(){
 const login=$('#messages-login');if(login)login.onclick=()=>open('#auth-dialog');
 const create=$('#new-conversation-form');if(create&&db&&currentUser){
  create.onsubmit=async e=>{
   e.preventDefault();
   const type=$('#chat-type').value,title=$('#chat-title').value.trim();
   const usernames=[...new Set($('#chat-usernames').value.split(',').map(x=>x.trim().replace(/^@/, '').toLowerCase()).filter(Boolean))];
   if(!usernames.length)return say('请至少填写一位参与者用户名。');
   if(type==='direct'&&usernames.length!==1)return say('私聊只能填写一位参与者；多人请选群组或频道。');
   if(type!=='direct'&&!title)return say('群组或频道需要填写名称。');
   const {data:people,error}=await db.from('profiles').select('id,display_name,username').in('username',usernames);
   if(error)return say('查找参与者失败：'+error.message);
   if(!people||people.length!==usernames.length)return say('有用户名未找到，请核对拼写。');
   if(people.some(x=>x.id===currentUser.id))return say('不要把自己重复添加为参与者。');
   const convTitle=type==='direct'?(people[0].display_name||people[0].username):title;
   const {data:conversationId,error:createError}=await db.rpc('create_conversation',{p_conversation_type:type,p_title:convTitle,p_member_ids:people.map(x=>x.id)});
   if(createError)return say('无法创建会话：'+createError.message);
   activeConversationId=conversationId;$('#chat-usernames').value='';$('#chat-title').value='';
   await renderConversationList();await renderMessageThread(conversationId);say('会话已创建');
  };
  $('#chat-refresh').onclick=renderConversationList;
  $('#message-send-form').onsubmit=async e=>{
   e.preventDefault();const body=$('#message-body').value.trim(),file=$('#message-file')?.files?.[0];if((!body&&!file)||!activeConversationId)return;
   let attachment_path=null;
   try{
    if(file){
     const allowed=['application/pdf','image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/ogg','video/mp4','video/webm','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
     if(!allowed.includes(file.type)||file.size>50*1024*1024)throw new Error('附件格式不支持或超过 50 MB。');
     const safe=file.name.replace(/[^\p{L}\p{N}._-]+/gu,'_').slice(-120)||'attachment';
     attachment_path=activeConversationId+'/'+currentUser.id+'/'+Date.now()+'-'+safe;
     const {error:uploadError}=await db.storage.from('conversation-files').upload(attachment_path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
     if(uploadError)throw uploadError;
    }
    const {error}=await db.from('messages').insert({conversation_id:activeConversationId,sender_id:currentUser.id,body,attachment_path});
    if(error){if(attachment_path)await db.storage.from('conversation-files').remove([attachment_path]);throw error;}
    $('#message-body').value='';if($('#message-file'))$('#message-file').value='';
    await renderMessageThread(activeConversationId);await renderConversationList();
   }catch(err){say('消息发送失败：'+err.message);}
  };
  renderConversationList();
 }
}
function wireServiceCaseRequest(){
 const login=$('#case-login');if(login)login.onclick=()=>open('#auth-dialog');
 const reload=$('#case-reload');if(reload)reload.onclick=renderMyServiceCases;
 const form=$('#service-case-form');if(!form||!db||!currentUser)return;
 form.onsubmit=async e=>{
  e.preventDefault();if(!$('#case-consent').checked)return say('请先确认个人信息处理说明。');
  const payload={requester_id:currentUser.id,business_domain:$('#case-domain').value,case_type:$('#case-type').value,title:$('#case-title').value.trim(),description:$('#case-description').value.trim(),is_sensitive:$('#case-sensitive').checked,status:'submitted',metadata:{consent_policy_version:'2026-12-25-v1'}};
  const submit=form.querySelector('button[type=submit]');submit.disabled=true;
  try{
   const {data,error}=await db.from('service_cases').insert(payload).select('id,case_number').single();if(error)throw error;
   const {error:consentError}=await db.from('consent_records').insert({user_id:currentUser.id,purpose:'service_case_personal_data',policy_version:'2026-12-25-v1',granted:true,metadata:{case_id:data.id}});
   form.reset();say('申请已提交：'+data.case_number+(consentError?'（同意记录待补录）':''));
   await renderMyServiceCases();
  }catch(err){say('提交失败：'+err.message);}finally{submit.disabled=false;}
 };
 renderMyServiceCases();
}
function wireAdminCases(){
 if(!$('#admin-case-list')||!db)return;
 $('#admin-cases-refresh')?.addEventListener('click',renderAdminCases);
 renderAdminCases();
}
async function renderContentReports(){
 const box=$('#content-report-list');if(!box||!db)return;
 box.innerHTML='<p class="muted">正在读取举报…</p>';
 const {data,error}=await db.from('content_reports').select('id,reporter_id,target_type,target_id,reason,details,status,assigned_to,resolution_note,created_at').order('created_at',{ascending:false}).limit(100);
 if(error){box.innerHTML='<p class="error-text">举报读取失败：'+escapeHTML(error.message)+'</p>';return;}
 const canModerate=['owner','admin','reviewer'].includes(currentRole);
 box.innerHTML=(data||[]).map(r=>'<article class="report-admin-row"><div><b>'+escapeHTML(r.target_type)+' · '+escapeHTML(r.reason)+'</b><small>举报人 '+escapeHTML(r.reporter_id.slice(0,8))+' · 目标 '+escapeHTML(r.target_id.slice(0,8))+' · '+escapeHTML(new Date(r.created_at).toLocaleString())+'</small><p>'+escapeHTML(r.details||'无补充说明')+'</p></div>'+(canModerate?'<div class="report-admin-controls"><select data-report-status="'+escapeHTML(r.id)+'">'+['pending','reviewing','actioned','dismissed','closed'].map(x=>'<option value="'+x+'" '+(x===r.status?'selected':'')+'>'+x+'</option>').join('')+'</select><textarea data-report-note="'+escapeHTML(r.id)+'" rows="2" maxlength="3000" placeholder="处理意见">'+escapeHTML(r.resolution_note||'')+'</textarea><button type="button" data-report-save="'+escapeHTML(r.id)+'">保存处理结果</button></div>':'<span class="report-status">'+escapeHTML(r.status)+'</span>')+'</article>').join('')||'<p class="muted">暂无举报记录。</p>';
 box.querySelectorAll('[data-report-save]').forEach(b=>b.onclick=async()=>{
  const id=b.dataset.reportSave,status=box.querySelector('[data-report-status="'+id+'"]').value,resolution_note=box.querySelector('[data-report-note="'+id+'"]').value.trim();
  const {error}=await db.from('content_reports').update({status,resolution_note,assigned_to:currentUser.id}).eq('id',id);
  if(error)return say('举报处理失败：'+error.message);say('举报处理状态已保存');await renderContentReports();
 });
}
function wireAdminReviews(){
 if(!$('#review-task-list')||!db)return;
 $('#review-refresh')?.addEventListener('click',renderReviewTasks);
 $('#review-cancel')?.addEventListener('click',()=>$('#review-task-form')?.classList.add('hidden'));
 const form=$('#review-task-form');
 if(form&&['owner','admin','section_manager'].includes(currentRole)){
  try{const pending=sessionStorage.getItem('ulblog-review-case-id');if(pending){$('#review-case-id').value=pending;$('#review-case-id-display').value=pending;form.classList.remove('hidden');sessionStorage.removeItem('ulblog-review-case-id');}}catch(e){}
  form.onsubmit=async e=>{e.preventDefault();const caseId=$('#review-case-id-display').value.trim()||$('#review-case-id').value.trim(),reviewerId=$('#reviewer-id').value.trim();if(!/^[0-9a-f-]{36}$/i.test(caseId)||!/^[0-9a-f-]{36}$/i.test(reviewerId))return say('事项 UUID 或审核人 UUID 格式不正确。');
   const {error}=await db.from('review_tasks').insert({case_id:caseId,reviewer_id:reviewerId,assigned_by:currentUser.id,instructions:$('#review-instructions').value.trim(),due_at:$('#review-due').value?new Date($('#review-due').value+'T23:59:59').toISOString():null});
   if(error)return say('创建审核任务失败：'+error.message);form.classList.add('hidden');say('审核任务已分派');await renderReviewTasks();
  };
 }
 renderReviewTasks();$('#reports-refresh')?.addEventListener('click',renderContentReports);renderContentReports();
}
function wireAdminUsers(){
 if(!$('#admin-users-list')||!db)return;
 $('#oa-invite')?.addEventListener('click',()=>open('#invite-dialog'));
 renderAdminUsers();
}
async function submitContentReport(targetType,targetId){
 if(!currentUser)return open('#auth-dialog');
 const reason=window.prompt('请简要填写举报原因（必填，2–120 字）');if(!reason||reason.trim().length<2)return;
 const details=window.prompt('补充说明（选填，最多 3000 字）')||'';
 const {error}=await db.from('content_reports').insert({reporter_id:currentUser.id,target_type:targetType,target_id:targetId,reason:reason.trim().slice(0,120),details:details.trim().slice(0,3000),status:'pending'});
 if(error)return say(error.code==='23505'?'该内容已有一条待处理举报。':'举报提交失败：'+error.message);
 say('举报已提交，平台审核人员会按流程处理。');
}
function wirePostInteractions(){
 const commentLogin=$('#comment-login');if(commentLogin)commentLogin.onclick=()=>open('#auth-dialog');
 const commentForm=$('#post-comment-form');if(commentForm&&currentUser){
  commentForm.onsubmit=async e=>{e.preventDefault();const body=$('#post-comment-body').value.trim(),postId=decodeURIComponent(location.hash.replace(/^#post-/,''));
   if(!body||!/^([0-9a-f-]{36})$/i.test(postId))return;
   const {error}=await db.from('post_comments').insert({post_id:postId,author_id:currentUser.id,body,status:'published'});
   if(error)return say('评论提交失败：'+error.message);await renderSharedPost(postId);
  };
 }
 document.querySelectorAll('[data-open-user]').forEach(b=>b.onclick=()=>setView('user-'+b.dataset.openUser));
 document.querySelectorAll('[data-follow-user]').forEach(b=>b.onclick=async()=>{
  if(!currentUser)return open('#auth-dialog');const target=b.dataset.followUser;if(target===currentUser.id)return;
  const {data:existing,error}=await db.from('user_follows').select('followed_id').eq('follower_id',currentUser.id).eq('followed_id',target).maybeSingle();if(error)return say(error.message);
  const result=existing?await db.from('user_follows').delete().eq('follower_id',currentUser.id).eq('followed_id',target):await db.from('user_follows').insert({follower_id:currentUser.id,followed_id:target});
  if(result.error)return say('关注操作失败：'+result.error.message);await renderSharedProfile(target);
 });
 document.querySelectorAll('[data-block-user]').forEach(b=>b.onclick=async()=>{
  if(!currentUser)return open('#auth-dialog');const target=b.dataset.blockUser;
  const {data:existing,error}=await db.from('user_blocks').select('blocked_id').eq('blocker_id',currentUser.id).eq('blocked_id',target).maybeSingle();if(error)return say(error.message);
  if(!existing&&!confirm('屏蔽此用户？系统将解除双方关注关系，并阻止新的私信、关注与互动。'))return;
  const result=existing?await db.from('user_blocks').delete().eq('blocker_id',currentUser.id).eq('blocked_id',target):await db.from('user_blocks').insert({blocker_id:currentUser.id,blocked_id:target});
  if(result.error)return say('屏蔽设置失败：'+result.error.message);say(existing?'已解除屏蔽':'已屏蔽该用户');await renderSharedProfile(target);
 });
 document.querySelectorAll('[data-report-user]').forEach(b=>b.onclick=()=>submitContentReport('user',b.dataset.reportUser));
 document.querySelectorAll('[data-report-post]').forEach(b=>b.onclick=()=>submitContentReport('post',b.dataset.reportPost));
 document.querySelectorAll('[data-report-comment]').forEach(b=>b.onclick=()=>submitContentReport('comment',b.dataset.reportComment));
 document.querySelectorAll('[data-reply-comment]').forEach(b=>b.onclick=()=>{
  if(!currentUser)return open('#auth-dialog');const id=b.dataset.replyComment,host=$('#comment-reply-'+id);if(!host)return;
  host.innerHTML='<form class="comment-form" data-reply-form="'+escapeHTML(id)+'"><textarea rows="2" maxlength="3000" required placeholder="写下回复…"></textarea><button type="submit" class="pill-outline">发送回复</button></form>';
  const form=host.querySelector('form');form.onsubmit=async e=>{e.preventDefault();const body=form.querySelector('textarea').value.trim();if(!body)return;const postId=decodeURIComponent(location.hash.replace(/^#post-/,''));
   const {error}=await db.from('post_comments').insert({post_id:postId,parent_id:id,author_id:currentUser.id,body,status:'published'});
   if(error)return say('回复失败：'+error.message);await renderSharedPost(postId);
  };
 });
 document.querySelectorAll('[data-like]').forEach(b=>b.onclick=async()=>{
  if(!currentUser)return open('#auth-dialog');
  const postId=b.dataset.like;const {data:existing,error}=await db.from('post_reactions').select('post_id').eq('user_id',currentUser.id).eq('post_id',postId).eq('reaction_type','like').maybeSingle();
  if(error)return say(error.message);
  const result=existing?await db.from('post_reactions').delete().eq('user_id',currentUser.id).eq('post_id',postId).eq('reaction_type','like'):await db.from('post_reactions').insert({user_id:currentUser.id,post_id:postId,reaction_type:'like'});
  if(result.error)return say('操作失败：'+result.error.message);const count=Math.max(0,(Number(b.dataset.count)||0)+(existing?-1:1));b.dataset.count=String(count);b.textContent=(existing?'赞 ':'已赞 ')+metricText(count);updatePostMetric(postId,'likes','喜欢',count);const local=posts.find(post=>post.id===postId);if(local)local.like_count=count;
 });
 document.querySelectorAll('[data-repost]').forEach(b=>b.onclick=async()=>{
  if(!currentUser)return open('#auth-dialog');
  const postId=b.dataset.repost;const {data:existing,error}=await db.from('post_reposts').select('id').eq('user_id',currentUser.id).eq('post_id',postId).maybeSingle();
  if(error)return say(error.message);
  let quoteBody='';if(!existing){const entered=window.prompt('可选：添加转发评论；留空即普通转发。','');if(entered===null)return;quoteBody=entered.trim().slice(0,6000);}const result=existing?await db.from('post_reposts').delete().eq('id',existing.id):await db.from('post_reposts').insert({user_id:currentUser.id,post_id:postId,quote_body:quoteBody});
  if(result.error)return say('转发失败：'+result.error.message);const count=Math.max(0,(Number(b.dataset.count)||0)+(existing?-1:1));b.dataset.count=String(count);b.textContent=(existing?'转发 ':'已转发 ')+metricText(count);updatePostMetric(postId,'reposts','转发',count);const local=posts.find(post=>post.id===postId);if(local)local.repost_count=count;
 });
 document.querySelectorAll('[data-bookmark]').forEach(b=>b.onclick=async()=>{
  if(!currentUser)return open('#auth-dialog');
  const postId=b.dataset.bookmark;const {data:existing,error}=await db.from('post_reactions').select('post_id').eq('user_id',currentUser.id).eq('post_id',postId).eq('reaction_type','bookmark').maybeSingle();
  if(error)return say(error.message);
  const result=existing?await db.from('post_reactions').delete().eq('user_id',currentUser.id).eq('post_id',postId).eq('reaction_type','bookmark'):await db.from('post_reactions').insert({user_id:currentUser.id,post_id:postId,reaction_type:'bookmark'});
  if(result.error)return say('操作失败：'+result.error.message);b.textContent=existing?'收藏':'已收藏';
 });
}

function wireNotifications(){
 const box=$('#notification-list');if(!box||!db||!currentUser)return;
 (async()=>{const {data,error}=await db.from('notifications').select('id,notification_type,title,body,href,read_at,created_at').order('created_at',{ascending:false}).limit(100);if(error){box.innerHTML='<p class="error-text">'+escapeHTML(error.message)+'</p>';return;}box.innerHTML=(data||[]).map(n=>'<article class="notification-row '+(n.read_at?'read':'unread')+'"><div><b>'+escapeHTML(n.title)+'</b><p>'+escapeHTML(n.body)+'</p><small>'+dateText((n.created_at||'').slice(0,10))+'</small><button type="button" class="notification-open" data-notification-href="'+escapeHTML(n.href||'#notifications')+'" data-notification-id="'+n.id+'">查看</button></div><button type="button" data-notification-read="'+n.id+'" '+(n.read_at?'disabled':'')+'>标为已读</button></article>').join('')||'<p class="muted">暂无通知。</p>';box.querySelectorAll('[data-notification-read]').forEach(b=>b.onclick=async()=>{const {error}=await db.from('notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.notificationRead);if(error)return say(error.message);wireNotifications();});box.querySelectorAll('[data-notification-href]').forEach(b=>b.onclick=async()=>{if(b.dataset.notificationId)await db.from('notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.notificationId);const target=(b.dataset.notificationHref||'#notifications').replace(/^#/,'');if(target) setView(target);});})();
}

async function render(){
 const timeline=$('#timeline');
 if(!db){timeline.innerHTML=currentView==='home'?homeMarkup():'<div class="empty-state"><h2>此页面暂时无法连接</h2><p>主页仍可浏览；账户、发布和实时数据服务暂不可用。</p></div>';return;}
 if(currentView.startsWith('media-')) await renderSharedMedia(currentView.slice(6));
 else if(currentView.startsWith('post-')) await renderSharedPost(currentView.slice(5));
 else if(currentView.startsWith('user-')) await renderSharedProfile(currentView.slice(5));
 else if(currentView==='home') timeline.innerHTML=homeMarkup();
 else if(currentView==='downloads') timeline.innerHTML=downloadsMarkup();
 else if(currentView==='messages') timeline.innerHTML=messageCenterMarkup();
 else if(currentView==='notifications') timeline.innerHTML=intro('notifications')+'<section class="content-block"><div id="notification-list"><p class="muted">正在读取通知…</p></div></section>';
 else if(currentView==='affairs'){const affairsPage=sitePages.find(p=>p.slug==='affairs'&&p.is_public&&p.status==='published'&&!p.deleted_at);timeline.innerHTML=(affairsPage?pageMarkup(affairsPage):intro('affairs'))+serviceCaseRequestMarkup();}
 else if(currentView==='oa'){
  if(!currentUser||!['owner','admin','section_manager','reviewer','auditor'].includes(currentRole)){timeline.innerHTML='<div class="empty-state"><h2>管理后台</h2><p>此区域仅对获授权管理员、栏目管理者和审核人员开放。</p><button class="pill-white" id="oa-login">登录 / 注册</button></div>';return;}
  timeline.innerHTML=renderAdminPageMarkup(document.body.dataset.adminPage||'dashboard');
 }
 else {
  const page=sitePages.find(p=>p.slug===currentView&&p.is_public&&p.status==='published'&&!p.deleted_at);
  const list=page?postsForPage(page):posts.filter(p=>p.section===currentView||p.category===currentView);
  timeline.innerHTML=page?pageMarkup(page):intro(currentView)+(list.length?list.map(postCard).join(''):'<div class="empty-state"><img class="empty-mark" src="./assets/ul-mark.svg?v=30" alt="UL"><h2>这里还没有公开记录。</h2><p>登录后可以在这个板块发布第一条内容。</p></div>');
 }
 wireButtons();
}

function postAdminMarkup(){
 return '<div class="post-manager-shell"><div class="post-manager-toolbar"><span id="post-manager-count" class="muted">正在读取内容…</span><button type="button" class="pill-outline" id="post-manager-reload">重新读取列表</button></div><div id="post-manager-list" class="post-manager-list"><p class="muted">正在读取文章与草稿…</p></div>'+
 '<form id="post-manager-form" class="social-editor hidden"><input type="hidden" id="managed-post-id"><label>文章标题<input id="managed-post-title" maxlength="180" placeholder="可留空"></label><label>所属栏目 / 分页<select id="managed-post-section" required>'+postSectionOptionsMarkup('education')+'</select></label><p class="form-note">选择具体栏目或子分页即可自动关联；文章会同步到所属分页及其上级目录。</p>'+
 '<label>正文编辑器</label>'+richEditorMarkup('managed')+
 '<label>发布状态<select id="managed-post-status"><option value="published">已发布</option><option value="draft">草稿 / 已撤回</option></select></label><label>可见范围<select id="managed-post-visibility"><option value="public">公开</option><option value="private">仅本人 / 管理员</option></select></label>'+
 '<div class="form-actions"><button class="pill-white" type="submit">保存修改</button><button class="pill-outline" type="button" id="managed-post-cancel">取消</button></div></form></div>';
}
async function renderPostAdminList(){
 const list=$('#post-manager-list'),count=$('#post-manager-count');
 if(!list||!db)return;
 list.innerHTML='<p class="muted">正在读取文章与草稿…</p>';
 try{
  const {data,error}=await db.from('posts').select('id,author_id,section,category,title,body,content_html,attachments,created_at,updated_at,published_at,visibility,status').order('updated_at',{ascending:false}).limit(150).abortSignal(AbortSignal.timeout(7000));
  if(error)throw error;
  managedPosts=data||[];
  if(count)count.textContent='共 '+managedPosts.length+' 条内容（最多显示最近 150 条）';
  list.innerHTML=managedPosts.length?managedPosts.map(p=>'<article class="post-manager-row"><div class="post-manager-copy"><b>'+escapeHTML(p.title||'无标题记录')+'</b><small>'+escapeHTML(names[p.section]||p.section)+' · '+(p.status==='published'?'已发布':'草稿 / 已撤回')+' · '+(p.visibility==='public'?'公开':'仅本人')+' · '+dateText((p.updated_at||p.created_at||'').slice(0,10))+'</small><p>'+escapeHTML((p.body||'').slice(0,110))+(p.body?.length>110?'…':'')+'</p></div><div class="post-manager-actions"><button type="button" data-post-edit="'+escapeHTML(p.id)+'">编辑</button><button type="button" data-post-toggle="'+escapeHTML(p.id)+'">'+(p.status==='published'?'撤回':'发布')+'</button><button type="button" data-post-delete="'+escapeHTML(p.id)+'">删除</button></div></article>').join(''):'<p class="muted">还没有文章或草稿。</p>';
 }catch(error){list.innerHTML='<p class="error-text">文章列表读取失败：'+escapeHTML(error.message||'未知错误')+'</p>';}
}
function wirePostManager(){
 const form=$('#post-manager-form');if(!form||!db)return;
 const list=$('#post-manager-list');
 $('#post-manager-reload').onclick=renderPostAdminList;
 $('#managed-post-cancel').onclick=()=>form.classList.add('hidden');
 if(list)list.onclick=async event=>{
  const edit=event.target.closest('[data-post-edit]'),toggle=event.target.closest('[data-post-toggle]'),del=event.target.closest('[data-post-delete]');
  const id=edit?.dataset.postEdit||toggle?.dataset.postToggle||del?.dataset.postDelete;
  const post=managedPosts.find(p=>p.id===id);if(!post)return;
  if(edit){
   $('#managed-post-id').value=post.id;$('#managed-post-title').value=post.title||'';$('#managed-post-section').innerHTML=postSectionOptionsMarkup(post.section||post.category||'education');$('#managed-post-section').value=post.section||post.category||'education';$('#managed-post-status').value=post.status||'draft';$('#managed-post-visibility').value=post.visibility||'public';postEditorAttachments.managed=Array.isArray(post.attachments)?post.attachments.slice():[];$('#managed-editor').innerHTML=sanitizeRichHtml(post.content_html||escapeHTML(post.body||'').replace(/\n/g,'<br>'));renderRichAttachmentList('managed');form.classList.remove('hidden');wireRichEditor('managed');form.scrollIntoView({behavior:'smooth',block:'center'});return;
  }
  if(toggle){
   const next=post.status==='published'?'draft':'published';
   if(!confirm(next==='draft'?'确定撤回这篇文章吗？撤回后访客将无法看到。':'确定重新发布这篇文章吗？'))return;
   try{const patch={status:next,published_at:next==='published'?(post.published_at||new Date().toISOString()):null,visibility:next==='published'?'public':post.visibility,updated_at:new Date().toISOString()};const {data:updated,error}=await db.from('posts').update(patch).eq('id',id).select('id').maybeSingle();if(error)throw error;if(!updated?.id)throw new Error('数据库未确认这条文章已更新，请检查账号权限或刷新后重试。');await fetchPosts();await renderPostAdminList();await render();say(next==='published'?'文章已重新发布':'文章已撤回');}catch(error){say('状态更新失败：'+error.message);}return;
  }
  if(del){
   if(!confirm('确定永久删除这篇文章吗？此操作无法撤销。'))return;
   try{const {data:deleted,error}=await db.from('posts').delete().eq('id',id).select('id').maybeSingle();if(error)throw error;if(!deleted?.id)throw new Error('数据库未确认删除成功，请检查账号权限或刷新后重试。');await fetchPosts();await renderPostAdminList();await render();say('文章已删除');}catch(error){say('删除失败：'+error.message);}
  }
 };
 form.onsubmit=async event=>{
  event.preventDefault();
  const id=$('#managed-post-id').value,section=$('#managed-post-section').value,editorHtml=sanitizeRichHtml($('#managed-editor').innerHTML),body=postPlainText(editorHtml),status=$('#managed-post-status').value,visibility=$('#managed-post-visibility').value;
  if(!section){say('请选择所属栏目或分页');return;}
  if(!body&&!postEditorAttachments.managed.length&&!editorHtml.includes('<img')){say('正文、图片或附件至少填写一项');return;}
  const submit=form.querySelector('button[type="submit"]');submit.disabled=true;
  try{
   const original=managedPosts.find(p=>p.id===id);
   const patch={title:$('#managed-post-title').value.trim(),section,category:section,body:body||'[含图片/附件]',content_html:editorHtml,attachments:postEditorAttachments.managed,status,visibility,published_at:status==='published'?(original?.published_at||new Date().toISOString()):null,updated_at:new Date().toISOString()};
   const {error}=await db.from('posts').update(patch).eq('id',id);if(error)throw error;
   form.classList.add('hidden');await fetchPosts();await renderPostAdminList();await render();say('文章修改已保存');
  }catch(error){say('保存失败：'+error.message);}finally{submit.disabled=false;}
 };
 wireRichEditor('managed');renderPostAdminList();
}
function profileAdminMarkup(){const e=(homeProfile.education||[]).map(x=>[x.period||'',x.school||'',x.detail||''].join(' | ')).join('\n');return '<form id="profile-admin-form" class="social-editor"><label>中文姓名<input id="profile-name" maxlength="40" required value="'+escapeHTML(homeProfile.name)+'"></label><label>英文名称<input id="profile-english" maxlength="60" value="'+escapeHTML(homeProfile.englishName)+'"></label><label>首页主题语<input id="profile-motto" maxlength="100" value="'+escapeHTML(homeProfile.motto)+'"></label><label>个人身份介绍<input id="profile-intro" maxlength="240" value="'+escapeHTML(homeProfile.intro)+'"></label><label>个人简介<textarea id="profile-bio" rows="3" maxlength="600">'+escapeHTML(homeProfile.bio)+'</textarea></label><label>个人格言<input id="profile-quote" maxlength="200" value="'+escapeHTML(homeProfile.quote)+'"></label><label class="education-field">教育经历（每行：时间 | 学校 | 说明）<textarea id="profile-education" rows="5">'+escapeHTML(e)+'</textarea></label><div class="form-actions"><button class="pill-white" type="submit">保存首页资料</button></div></form>';}
function dateAdminListMarkup(){return adminDates.map((d,i)=>'<div class="management-row"><div><b>'+escapeHTML(d.title)+'</b><small>'+dateText(d.event_date)+' · '+(d.is_public?'首页公开':'仅管理员可见')+'</small></div><div class="social-row-actions"><button type="button" data-date-edit="'+i+'">编辑</button><button type="button" data-date-delete="'+i+'">删除</button></div></div>').join('')||'<p class="muted">尚未添加重要日期。</p>';}
function dateEditorMarkup(){return '<form id="date-form" class="social-editor hidden"><input type="hidden" id="date-id"><label>日期名称<input id="date-title" required maxlength="100"></label><label>目标日期<input id="date-event" type="date" required></label><label>说明<input id="date-description" maxlength="300"></label><label class="inline-check"><input id="date-public" type="checkbox" checked> 首页公开显示</label><div class="form-actions"><button class="pill-white" type="submit">保存日期</button><button class="pill-outline" type="button" id="date-cancel">取消</button></div></form>';}
function awardAdminListMarkup(){return adminAwards.map((a,i)=>'<div class="management-row"><div><b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'未填写颁发单位')+' · '+(a.is_public?'首页公开':'仅管理员可见')+'</small></div><div class="social-row-actions"><button type="button" data-award-edit="'+i+'">编辑</button><button type="button" data-award-delete="'+i+'">删除</button></div></div>').join('')||'<p class="muted">尚未添加荣誉记录。</p>';}
function awardEditorMarkup(){return '<form id="award-form" class="social-editor hidden"><input type="hidden" id="award-id"><label>荣誉或证书名称<input id="award-title" required maxlength="160"></label><label>颁发单位<input id="award-issuer" maxlength="160"></label><label>获得日期<input id="award-date" type="date"></label><label>图片网址（可选）<input id="award-image" maxlength="600" placeholder="https://… 或 http://…"></label><label>或直接上传证书图片<input id="award-image-file" type="file" accept="image/jpeg,image/png,image/webp" ></label><div id="award-image-preview" class="oa-image-preview">尚未选择证书图片</div><label>说明<textarea id="award-description" rows="3" maxlength="1000"></textarea></label><label class="inline-check"><input id="award-public" type="checkbox" checked> 首页公开展示</label><div class="form-actions"><button class="pill-white" type="submit">保存荣誉</button><button class="pill-outline" type="button" id="award-cancel">取消</button></div><p class="form-note">公开荣誉图片会放入公开媒体空间；不公开的荣誉图片放入私有证书空间。</p></form>';}
function pageMarkup(p){
 const blocks=Array.isArray(p.blocks)?p.blocks:[];
 const children=sitePages.filter(x=>x.parent_id===p.id&&x.is_public&&x.status==='published'&&!x.deleted_at).sort((x,y)=>(x.sort_order||0)-(y.sort_order||0));
 const childMarkup=children.length?'<section class="content-block"><h2>下设页面</h2><div class="section-links">'+children.map(x=>'<a href="#'+escapeHTML(x.slug)+'" data-view="'+escapeHTML(x.slug)+'"><b>'+escapeHTML(x.title)+'</b><small>'+escapeHTML(x.summary||'打开分页')+'</small></a>').join('')+'</div></section>':'';
 const body=blocks.map(block=>{
  const text=escapeHTML(block.text||''),url=/^https?:\/\//i.test(block.url||'')?escapeHTML(block.url):'';
  if(block.type==='heading')return '<h2 class="page-block-heading">'+text+'</h2>';
  if(block.type==='quote')return '<blockquote class="page-quote">'+text.replace(/\n/g,'<br>')+'</blockquote>';
  if(block.type==='image'&&url)return '<figure class="page-media"><img loading="lazy" src="'+url+'" alt="'+escapeHTML(block.caption||'')+'"><figcaption>'+escapeHTML(block.caption||'')+'</figcaption></figure>';
  if(block.type==='gallery'&&Array.isArray(block.urls))return '<div class="page-gallery">'+block.urls.filter(x=>/^https?:\/\//i.test(x)).map(x=>'<img loading="lazy" src="'+escapeHTML(x)+'" alt="'+escapeHTML(block.caption||'')+'">').join('')+'</div>';
  if(block.type==='video'&&url)return '<figure class="page-media"><video controls preload="metadata" playsinline src="'+url+'"></video><figcaption>'+escapeHTML(block.caption||'')+'</figcaption></figure>';
  if(block.type==='audio'&&url)return '<figure class="page-media"><audio controls preload="metadata" src="'+url+'"></audio><figcaption>'+escapeHTML(block.caption||'')+'</figcaption></figure>';
  if(block.type==='link'&&url)return '<p><a class="page-link" href="'+url+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(block.label||'打开链接')+'</a></p>';
  if(block.type==='button'&&url)return '<p><a class="page-action-button" href="'+url+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(block.label||'打开网页')+'</a></p>';
  if(block.type==='download'&&url)return '<p class="page-download"><a class="page-action-button" href="'+url+'" target="_blank" rel="noopener noreferrer" download>'+escapeHTML(block.label||'下载文件')+'</a></p>';
  if(block.type==='card'&&url)return '<a class="page-resource-card" href="'+url+'" target="_blank" rel="noopener noreferrer">'+(block.image&&/^https?:\/\//i.test(block.image)?'<img src="'+escapeHTML(block.image)+'" alt="">':'')+'<span><b>'+escapeHTML(block.title||block.label||'资源入口')+'</b><small>'+escapeHTML(block.text||'打开资源详情')+'</small></span></a>';
  if(block.type==='divider')return '<hr class="page-divider">';
  return '<p class="page-paragraph">'+text.replace(/\n/g,'<br>')+'</p>';
 }).join('');
 const path=shareEndpoint('page',{slug:p.slug});
  const sectionPosts=postsForPage(p);
  const postFeed=sectionPosts.length?'<section class="content-block page-post-feed"><div class="section-heading"><div><span class="eyebrow">LATEST ARTICLES</span><h2>栏目文章</h2></div><span class="muted">'+sectionPosts.length+' 篇公开文章</span></div>'+sectionPosts.map(postCard).join('')+'</section>':'';
 return '<header class="feed-header"><h1>'+escapeHTML(p.title)+'</h1><p>'+escapeHTML(p.summary||'')+'</p><div class="page-header-actions"><button type="button" class="pill-outline" data-share-url="'+escapeHTML(path)+'" data-share-title="'+escapeHTML(p.title)+'">分享此页面</button></div></header><article class="content-block page-content">'+(p.cover_url&&/^https?:\/\//i.test(p.cover_url)?'<img class="page-cover" src="'+escapeHTML(p.cover_url)+'" alt="">':'')+(body||'<p class="muted">此页面暂时没有发布内容。</p>')+'</article>'+childMarkup+postFeed;
}
function renderPageAdminList(){
 const list=$('#page-admin-list');if(!list)return;
 const query=($('#page-search')?.value||'').trim().toLowerCase();
 const filtered=sitePages.filter(p=>!query||(p.title+' '+p.slug+' '+(p.summary||'')).toLowerCase().includes(query));
 const size=pageListSize==='all'?Math.max(filtered.length,1):Number(pageListSize)||5;
 const total=Math.max(1,Math.ceil(filtered.length/size));pageListPage=Math.min(Math.max(1,pageListPage),total);
 const start=(pageListPage-1)*size,rows=filtered.slice(start,start+size);
 list.innerHTML=rows.map(p=>'<article class="page-admin-card"><div class="page-admin-main"><span class="page-admin-kind">'+({page:'内容页',collection:'栏目',link:'外部链接'}[p.page_type]||'页面')+'</span><b>'+escapeHTML(p.title)+'</b><small>/'+escapeHTML(p.slug)+(p.parent_id?' · 子页面':' · 顶级栏目')+'</small><span class="page-admin-status '+(p.is_public?'is-published':'is-draft')+'">'+(p.is_public?'已公开':'草稿')+'</span></div><div class="social-row-actions"><button type="button" data-page-open="'+p.id+'">打开</button><button type="button" data-page-edit="'+p.id+'">编辑</button><button type="button" data-page-history="'+p.id+'">版本记录</button><button type="button" data-page-delete="'+p.id+'">移入回收站</button></div></article>').join('')||'<p class="muted">没有找到页面。您可以点击“新增栏目 / 分页”创建第一项。</p>';
 const info=$('#page-page-info');if(info)info.textContent=filtered.length?('第 '+pageListPage+' / '+total+' 页 · 共 '+filtered.length+' 项'):'共 0 项';
 const pager=$('#page-page-numbers');if(pager)pager.innerHTML=total<=1?'':'<button type="button" data-page-turn="'+Math.max(1,pageListPage-1)+'" '+(pageListPage===1?'disabled':'')+'>上一页</button>'+Array.from({length:total},(_,i)=>i+1).filter(n=>n===1||n===total||Math.abs(n-pageListPage)<=2).map((n,i,arr)=>'<button type="button" data-page-turn="'+n+'" class="'+(n===pageListPage?'selected':'')+'">'+n+'</button>').join('')+'<button type="button" data-page-turn="'+Math.min(total,pageListPage+1)+'" '+(pageListPage===total?'disabled':'')+'>下一页</button>';
 list.querySelectorAll('[data-page-edit]').forEach(btn=>btn.onclick=()=>editPage(btn.dataset.pageEdit));
 list.querySelectorAll('[data-page-history]').forEach(btn=>btn.onclick=()=>showPageRevisions(btn.dataset.pageHistory));
 list.querySelectorAll('[data-page-open]').forEach(btn=>btn.onclick=()=>{const p=sitePages.find(x=>x.id===btn.dataset.pageOpen);if(p?.is_public)setView(p.slug);else say('这是草稿页面，公开后才能预览。');});
 list.querySelectorAll('[data-page-delete]').forEach(btn=>btn.onclick=async()=>{
  const p=sitePages.find(x=>x.id===btn.dataset.pageDelete);if(!p||!confirm('将「'+p.title+'」移入回收站？不会立即删除数据库记录。'))return;
  try{const {error}=await db.from('site_pages').update({deleted_at:new Date().toISOString(),is_public:false,show_in_nav:false,status:'archived',updated_by:currentUser.id,updated_at:new Date().toISOString()}).eq('id',p.id);if(error)throw error;say('页面已移入回收站');await loadSideData();renderPageAdminList();await render();}catch(error){say('操作失败：'+error.message);}
 });
 pager?.querySelectorAll('[data-page-turn]').forEach(btn=>btn.onclick=()=>{pageListPage=Number(btn.dataset.pageTurn)||1;renderPageAdminList();});
}
async function showPageRevisions(pageId){
 const dialog=$('#page-revision-dialog'),box=$('#page-revision-list'),page=sitePages.find(x=>x.id===pageId);if(!dialog||!box||!page)return;
 box.innerHTML='<p class="muted">正在读取版本记录…</p>';dialog.showModal();
 const {data,error}=await db.from('site_page_revisions').select('id,page_id,page_slug,version_no,note,actor_id,created_at,snapshot').eq('page_id',pageId).order('version_no',{ascending:false}).limit(40);
 if(error){box.innerHTML='<p class="error-text">版本读取失败：'+escapeHTML(error.message)+'</p>';return;}
 box.innerHTML=(data||[]).map(v=>'<article class="page-revision-row"><div><b>版本 '+escapeHTML(v.version_no)+'</b><small>'+escapeHTML(v.note||'页面历史版本')+' · '+escapeHTML(new Date(v.created_at).toLocaleString())+'</small></div><button type="button" data-page-revision-restore="'+escapeHTML(v.id)+'">恢复此版本</button></article>').join('')||'<p class="muted">这个页面还没有历史版本。</p>';
 box.querySelectorAll('[data-page-revision-restore]').forEach(button=>button.onclick=async()=>{
  const revision=(data||[]).find(x=>x.id===button.dataset.pageRevisionRestore);if(!revision?.snapshot)return;
  if(!confirm('恢复到版本 '+revision.version_no+'？系统会先保存当前版本，恢复操作也会留下审计记录。'))return;
  try{
   const current=sitePages.find(x=>x.id===pageId);if(!current)throw new Error('页面已不存在');
   const {data:latest}=await db.from('site_page_revisions').select('version_no').eq('page_id',pageId).order('version_no',{ascending:false}).limit(1);
   const snapshot={title:current.title,slug:current.slug,parent_id:current.parent_id,summary:current.summary,page_type:current.page_type,external_url:current.external_url,cover_url:current.cover_url,blocks:current.blocks,sort_order:current.sort_order,show_in_nav:current.show_in_nav,is_public:current.is_public,status:current.status};
   const rev=await db.from('site_page_revisions').insert({page_id:pageId,page_slug:current.slug,version_no:(latest?.[0]?.version_no||0)+1,snapshot,note:'恢复前自动保存当前版本',actor_id:currentUser.id});if(rev.error)throw rev.error;
   const update=await db.from('site_pages').update({...revision.snapshot,updated_by:currentUser.id,updated_at:new Date().toISOString()}).eq('id',pageId).select('id').single();if(update.error)throw update.error;
   say('页面已恢复到版本 '+revision.version_no);dialog.close();await loadSideData();renderPageAdminList();await render();
  }catch(error){say('版本恢复失败：'+error.message);}
 });
}
function renderPageTrash(){
 const box=$('#page-trash-list');if(!box)return;
 box.innerHTML=trashedPages.map(p=>'<div class="management-row"><div><b>'+escapeHTML(p.title)+'</b><small>/'+escapeHTML(p.slug)+' · 已移入回收站</small></div><button type="button" data-page-restore="'+p.id+'">恢复页面</button></div>').join('')||'<p class="muted">回收站为空。</p>';
 box.querySelectorAll('[data-page-restore]').forEach(btn=>btn.onclick=async()=>{
  const page=trashedPages.find(x=>x.id===btn.dataset.pageRestore);if(!page)return;
  try{const {error}=await db.from('site_pages').update({deleted_at:null,status:'draft',is_public:false,show_in_nav:false,updated_by:currentUser.id,updated_at:new Date().toISOString()}).eq('id',page.id);if(error)throw error;
   say('页面已恢复为草稿');await loadSideData();renderPageAdminList();renderPageTrash();await render();
  }catch(error){say('恢复失败：'+error.message);}
 });
}
function pageBlockRowMarkup(block,index){
 const type=block.type||'text';
 const label=({heading:'标题',text:'正文',quote:'引用',image:'图片',gallery:'图片组',video:'视频',audio:'音频',link:'链接',download:'下载文件',button:'按钮',card:'资源卡片',divider:'分隔线'}[type]||type);
 let fields='';
 if(['heading','text','quote'].includes(type))fields='<label>'+label+'内容'+(type==='heading'?'<input data-field="text" maxlength="180" value="'+escapeHTML(block.text||'')+'">':'<textarea data-field="text" rows="'+(type==='text'?5:3)+'" maxlength="12000">'+escapeHTML(block.text||'')+'</textarea>')+'</label>';
 if(['image','video','audio'].includes(type))fields+='<label>媒体 HTTP/HTTPS 地址<input data-field="url" type="url" value="'+escapeHTML(block.url||'')+'" placeholder="上传后自动填写，也可以粘贴 HTTP/HTTPS 地址"></label><label>或直接上传文件<input data-block-file type="file" accept="'+(type==='image'?'image/jpeg,image/png,image/webp,image/gif':type==='video'?'video/mp4,video/webm':'audio/mpeg,audio/mp4,audio/ogg')+'"></label><label>说明文字<input data-field="caption" maxlength="300" value="'+escapeHTML(block.caption||'')+'"></label>';
 if(type==='gallery')fields+='<label>图片地址（每行一个 HTTP/HTTPS 地址）<textarea data-field="urls" rows="4" placeholder="上传多张图片或逐行粘贴地址">'+escapeHTML((block.urls||[]).join('\n'))+'</textarea></label><label>图片说明<input data-field="caption" maxlength="300" value="'+escapeHTML(block.caption||'')+'"></label><label>批量上传图片<input data-gallery-files type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple></label>';
 if(type==='download')fields+='<label>或直接上传下载文件<input data-block-file type="file" accept="application/pdf,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.ms-excel,application/vnd.ms-powerpoint,text/plain,text/csv"></label>';
 if(['link','download','button'].includes(type))fields+='<label>显示文字<input data-field="label" maxlength="160" value="'+escapeHTML(block.label||'')+'"></label><label>目标地址（HTTP/HTTPS）<input data-field="url" type="url" value="'+escapeHTML(block.url||'')+'" placeholder="https://… 或 http://…"></label>';
 if(type==='card')fields+='<label>卡片标题<input data-field="title" maxlength="160" value="'+escapeHTML(block.title||'')+'"></label><label>卡片说明<textarea data-field="text" rows="2" maxlength="600">'+escapeHTML(block.text||'')+'</textarea></label><label>跳转地址（HTTP/HTTPS）<input data-field="url" type="url" value="'+escapeHTML(block.url||'')+'" placeholder="https://… 或 http://…"></label><label>卡片图片地址（可选）<input data-field="image" type="url" value="'+escapeHTML(block.image||'')+'" placeholder="https://… 或 http://…"></label>';
 if(type==='divider')fields='<p class="form-note">用于在页面中插入一条视觉分隔线。</p>';
 return '<article class="page-block-row" data-block-row data-block-type="'+type+'"><div class="page-block-row-head"><b>'+index+'. '+label+'</b><button type="button" data-block-remove>移除区块</button></div><div class="page-block-fields">'+fields+'</div></article>';
}
function pageBlockEditorMarkup(){return '<div id="page-block-editor" class="page-block-editor">'+pageEditorBlocks.map((block,i)=>pageBlockRowMarkup(block,i+1)).join('')+'</div><div class="page-block-add-row"><select id="page-block-new-type"><option value="text">正文段落</option><option value="heading">标题</option><option value="quote">引用</option><option value="image">单张图片</option><option value="gallery">图片组</option><option value="video">视频</option><option value="audio">音频</option><option value="link">文字链接</option><option value="button">按钮链接</option><option value="card">资源卡片</option><option value="download">下载文件</option><option value="divider">分隔线</option></select><button type="button" class="pill-outline" id="page-block-add">添加内容区块</button></div>';}
function pageAdminMarkup(){
 const roots=sitePages.filter(p=>!p.deleted_at&&!p.parent_id),parentOptions=roots.map(root=>'<optgroup label="'+escapeHTML(root.title)+'"><option value="'+root.id+'">'+escapeHTML(root.title)+'（一级）</option>'+sitePages.filter(p=>p.parent_id===root.id&&!p.deleted_at).map(p=>'<option value="'+p.id+'">'+escapeHTML(p.title)+'（二级）</option>').join('')+'</optgroup>').join('')||'<option value="">暂无一级栏目，请先创建栏目</option>';
 return `<div class="page-manager-shell">
  <div class="page-manager-toolbar">
   <input id="page-search" type="search" placeholder="搜索标题、路径或简介">
   <label>每页显示<select id="page-page-size"><option value="3">3 个</option><option value="5" selected>5 个</option><option value="8">8 个</option><option value="10">10 个</option><option value="all">全部展开</option></select></label>
   <span id="page-page-info" class="muted"></span>
  </div>
  <div id="page-admin-list" class="page-admin-list"></div>
  <div id="page-page-numbers" class="page-pagination"></div>
  <form id="page-form" class="social-editor hidden">
   <input type="hidden" id="page-id">
   <label>页面标题<input id="page-title-input" maxlength="120" required></label>
   <label>系统自动编号<input id="page-slug" pattern="[a-z0-9][a-z0-9-]{1,79}" maxlength="80" required readonly></label><p class="form-note">编号按父级栏目自动生成；编辑已有页面时保留原编号，避免旧链接失效。</p>
   <label>父级页面检索<input id="page-parent-search" type="search" placeholder="搜索一级、二级栏目名称或路径"></label><label>父级页面<select id="page-parent"><option value="">顶级栏目（无父级）</option>${parentOptions}</select></label><p class="form-note">按一级栏目分组，最多选择到二级栏目；可先检索，再选择目标目录。</p>
   <label>页面类型<select id="page-type"><option value="collection">栏目 / 目录页</option><option value="page">内容页</option><option value="link">外部链接直达页</option></select></label>
   <label>页面简介<input id="page-summary" maxlength="500"></label><label>导航图标 HTTP/HTTPS 地址（可选）<input id="page-icon" type="url" placeholder="可以留空，系统会使用栏目首字"></label><label>或上传导航图标<input id="page-icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
   <label>外部链接（HTTP/HTTPS）<input id="page-url" type="url" placeholder="https://"></label>
   <label>封面图地址（HTTP/HTTPS，可选）<input id="page-cover" type="url" placeholder="上传后粘贴媒体库链接"></label>
   <label>或上传封面图<input id="page-cover-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label>
   <div class="form-note">页面内容使用下方区块搭建器。不执行自定义 HTML/JavaScript，避免内容注入。</div><p class="form-note http-resource-note">安全提示：HTTP 资源不加密；在本站 HTTPS 页面内嵌加载时，浏览器可能按混合内容规则阻止。敏感信息请只使用 HTTPS。</p><p id="page-draft-status" class="form-note" aria-live="polite">编辑时自动保存到本机，并同步到 Supabase 私有草稿区。</p>
   <div id="page-blocks-host">${pageBlockEditorMarkup()}</div>
   <div class="form-actions"><label class="inline-check"><input id="page-nav" type="checkbox" checked> 显示在主导航</label><label class="inline-check"><input id="page-public" type="checkbox"> 保存并公开发布</label></div>
   <div class="form-actions"><button class="pill-white" type="submit">保存页面</button><button class="pill-outline" type="button" id="page-cancel">取消</button></div>
  </form>
  <details class="page-trash-panel"><summary>回收站 · ${trashedPages.length} 项</summary><div id="page-trash-list"></div></details>
  <button class="pill-white" type="button" id="page-add">新增栏目 / 分页</button>
  <dialog id="page-revision-dialog" class="page-revision-dialog"><div class="section-heading"><div><span class="eyebrow">VERSION HISTORY</span><h2>页面版本记录</h2></div><button type="button" class="pill-outline" id="page-revision-close">关闭</button></div><div id="page-revision-list"><p class="muted">正在读取版本…</p></div></dialog>
 </div>`;
}
async function editPage(id){
 const p=sitePages.find(x=>x.id===id);if(!p)return;
 const form=$('#page-form');form.reset();$('#page-id').value=p.id;$('#page-title-input').value=p.title;$('#page-slug').value=p.slug;$('#page-slug').readOnly=true;
 $('#page-parent').value=p.parent_id||'';$('#page-type').value=p.page_type;$('#page-summary').value=p.summary||'';
 $('#page-url').value=p.external_url||'';$('#page-cover').value=p.cover_url||'';$('#page-icon').value=p.icon_url||'';$('#page-order')?.remove();
 $('#page-nav').checked=!!p.show_in_nav;$('#page-public').checked=!!p.is_public;
 pageEditorBlocks=Array.isArray(p.blocks)?JSON.parse(JSON.stringify(p.blocks)):[];
 $('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');form.scrollIntoView({behavior:'smooth',block:'start'});wirePageBlockEditor();await restorePageDraft();
}
function readPageBlocks(){
 return [...document.querySelectorAll('[data-block-row]')].map(row=>{
  const type=row.dataset.blockType,block={type};
  row.querySelectorAll('[data-field]').forEach(field=>{const key=field.dataset.field;block[key]=field.value.trim();});
  if(type==='gallery')block.urls=(block.urls||'').split('\n').map(x=>x.trim()).filter(Boolean);
  return block;
 });
}
async function uploadPageMedia(file,folder='pages'){
 if(!file)throw new Error('请先选择文件');
 if(file.size>100*1024*1024)throw new Error('文件不能超过 100 MB');
 const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/ogg','application/pdf','application/zip','application/x-zip-compressed','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint','text/plain','text/csv'];
 if(!allowed.includes(file.type))throw new Error('文件格式暂不支持');
 const ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'')||'bin';
 const path=currentUser.id+'/'+folder+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
 const {error}=await db.storage.from('site-media').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
 if(error)throw error;
 const publicUrl=db.storage.from('site-media').getPublicUrl(path).data.publicUrl;
 const kind=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':(['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint'].includes(file.type))?'document':'other';
 const {error:rowError}=await db.from('media_assets').insert({owner_id:currentUser.id,title:file.name,original_name:file.name,storage_path:path,public_url:publicUrl,mime_type:file.type,file_size:file.size,media_kind:kind,is_public:true,folder});
 if(rowError)throw rowError;
 return publicUrl;
}
function wirePageBlockEditor(){
 const host=$('#page-blocks-host');if(!host)return;
 host.querySelectorAll('[data-block-remove]').forEach(btn=>btn.onclick=()=>{btn.closest('[data-block-row]').remove();});
 host.querySelectorAll('[data-block-file]').forEach(input=>input.onchange=async()=>{
  const file=input.files?.[0];if(!file)return;const row=input.closest('[data-block-row]');const url=row.querySelector('[data-field="url"]');
  try{url.value=await uploadPageMedia(file,'pages');say('媒体已上传，链接已写入区块');}catch(error){say('上传失败：'+error.message);}finally{input.value='';}
 });
 host.querySelectorAll('[data-gallery-files]').forEach(input=>input.onchange=async()=>{
  const row=input.closest('[data-block-row]'),field=row.querySelector('[data-field="urls"]');const urls=field.value.split('\n').map(x=>x.trim()).filter(Boolean);
  try{for(const file of [...input.files])urls.push(await uploadPageMedia(file,'gallery'));field.value=urls.join('\n');say('图片组上传完成');}catch(error){say('批量上传失败：'+error.message);}finally{input.value='';}
 });
 $('#page-block-add').onclick=()=>{
  const type=$('#page-block-new-type').value;pageEditorBlocks.push({type,text:'',url:'',label:'',caption:''});
  host.insertAdjacentHTML('beforeend',pageBlockRowMarkup(pageEditorBlocks[pageEditorBlocks.length-1],host.querySelectorAll('[data-block-row]').length+1));
  wirePageBlockEditor();
 };
}

let pageDraftTimer=null,pageDraftLatest=null,pageDraftCloudBusy=false,pageDraftCloudPromise=Promise.resolve();
function pageDraftKey(){return 'site-page:'+($('#page-id')?.value||'new');}
function pageDraftLocalKey(key){return 'ulblog:'+String(currentUser?.id||'guest')+':'+key;}
function readPageDraftSnapshot(){
 const form=$('#page-form');if(!form)return null;
 const fields={};form.querySelectorAll('input:not([type=file]),textarea,select').forEach(el=>{if(el.id)fields[el.id]=el.type==='checkbox'?el.checked:el.value;});
 return {draftKey:pageDraftKey(),entityId:$('#page-id')?.value||null,fields,blocks:readPageBlocks(),updatedAt:new Date().toISOString()};
}
function persistPageDraftLocal(snapshot){
 if(!snapshot)return;
 try{localStorage.setItem(pageDraftLocalKey(snapshot.draftKey),JSON.stringify(snapshot));}catch(error){console.warn('Local page draft unavailable:',error);}
 const status=$('#page-draft-status');if(status)status.textContent='本地草稿已保存 · 云端同步中…';
}
async function persistPageDraftCloud(snapshot){
 if(!snapshot||!db||!currentUser)return false;
 if(!['owner','admin'].includes(currentRole))return false;
 pageDraftCloudBusy=true;
 try{
  const {error}=await db.from('site_editor_drafts').upsert({user_id:currentUser.id,draft_key:snapshot.draftKey,entity_type:'site_page',entity_id:snapshot.entityId,payload:{fields:snapshot.fields,blocks:snapshot.blocks},updated_at:snapshot.updatedAt},{onConflict:'user_id,draft_key'});
  if(error)throw error;
  const status=$('#page-draft-status');if(status)status.textContent='本地与云端草稿均已保存 · '+new Date(snapshot.updatedAt).toLocaleTimeString();
  return true;
 }catch(error){
  console.warn('Cloud page draft sync failed:',error);
  const status=$('#page-draft-status');if(status)status.textContent='本地草稿已保存 · 云端暂未同步（可稍后重试）';
  return false;
 }finally{pageDraftCloudBusy=false;}
}
function schedulePageDraftSave(){
 const form=$('#page-form');if(!form||form.classList.contains('hidden'))return;
 const snapshot=readPageDraftSnapshot();pageDraftLatest=snapshot;persistPageDraftLocal(snapshot);
 clearTimeout(pageDraftTimer);pageDraftTimer=setTimeout(()=>{pageDraftCloudPromise=persistPageDraftCloud(pageDraftLatest);},1200);
}
function flushPageDraft(){
 const form=$('#page-form');if(!form||form.classList.contains('hidden'))return;
 const snapshot=readPageDraftSnapshot();pageDraftLatest=snapshot;persistPageDraftLocal(snapshot);clearTimeout(pageDraftTimer);
 pageDraftCloudPromise=persistPageDraftCloud(snapshot);
}
window.__ulBlogFlushPageDraft=flushPageDraft;
async function restorePageDraft(){
 const form=$('#page-form');if(!form||form.classList.contains('hidden'))return;
 const key=pageDraftKey(),localKey=pageDraftLocalKey(key);
 let local=null,cloud=null;
 try{local=JSON.parse(localStorage.getItem(localKey)||'null');}catch{}
 if(db&&currentUser&&['owner','admin'].includes(currentRole)){
  try{const {data,error}=await db.from('site_editor_drafts').select('payload,updated_at,entity_id').eq('user_id',currentUser.id).eq('draft_key',key).maybeSingle();if(!error&&data)cloud={draftKey:key,entityId:data.entity_id,fields:data.payload?.fields||{},blocks:data.payload?.blocks||[],updatedAt:data.updated_at};}catch(error){console.warn('Cloud draft restore unavailable:',error);}
 }
 const saved=cloud&&(!local||new Date(cloud.updatedAt)>new Date(local.updatedAt))?cloud:local;
 if(!saved?.fields)return;
 if(!confirm('发现页面「'+(saved.fields['page-title-input']||'未命名页面')+'」的未完成草稿，保存时间：'+new Date(saved.updatedAt).toLocaleString()+'。是否恢复？'))return;
 Object.entries(saved.fields).forEach(([id,value])=>{const el=$('#'+id);if(el){if(el.type==='checkbox')el.checked=!!value;else el.value=value;}});
 pageEditorBlocks=Array.isArray(saved.blocks)?saved.blocks:[];
 $('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');wirePageBlockEditor();
 const status=$('#page-draft-status');if(status)status.textContent=cloud&&saved===cloud?'已从 Supabase 云端恢复草稿':'已从本机恢复草稿';
}
async function clearPageDraft(key){
 const draftKey=key||pageDraftKey();try{localStorage.removeItem(pageDraftLocalKey(draftKey));}catch{}
 clearTimeout(pageDraftTimer);pageDraftLatest=null;try{await pageDraftCloudPromise;}catch{}
 if(db&&currentUser){const {error}=await db.from('site_editor_drafts').delete().eq('user_id',currentUser.id).eq('draft_key',draftKey);if(error)console.warn('Cloud draft cleanup failed:',error);}
}
function wirePageDraftPersistence(){
 const form=$('#page-form');if(!form||form.dataset.draftWired==='yes')return;form.dataset.draftWired='yes';
 form.addEventListener('input',schedulePageDraftSave);form.addEventListener('change',schedulePageDraftSave);
 if(!window.__ulBlogDraftLifecycleWired){window.__ulBlogDraftLifecycleWired=true;document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPageDraft();});window.addEventListener('pagehide',flushPageDraft);}
}
function wireSitePageManager(){
 const form=$('#page-form');if(!form)return;
 $('#page-revision-close')?.addEventListener('click',()=>$('#page-revision-dialog')?.close());
 const search=$('#page-search'),size=$('#page-page-size');
 if(search)search.oninput=()=>{pageListPage=1;renderPageAdminList();};
 if(size)size.onchange=()=>{pageListSize=size.value;pageListPage=1;renderPageAdminList();};
  const parentSearch=$('#page-parent-search'),parentSelect=$('#page-parent');
  if(parentSearch&&parentSelect)parentSearch.oninput=()=>{const q=parentSearch.value.trim().toLowerCase();[...parentSelect.options].forEach(o=>{if(!o.value)return;o.hidden=!!q&&!o.textContent.toLowerCase().includes(q)&&!o.parentElement.label.toLowerCase().includes(q);});[...parentSelect.querySelectorAll('optgroup')].forEach(g=>{g.hidden=[...g.options].every(o=>o.hidden);});};
 $('#page-add').onclick=async()=>{form.reset();$('#page-id').value='';$('#page-cover').value='';$('#page-icon').value='';$('#page-public').checked=false;$('#page-slug').readOnly=true;$('#page-slug').value=nextPageSlug($('#page-parent').value||null);pageEditorBlocks=[];$('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');wirePageBlockEditor();form.scrollIntoView({behavior:'smooth',block:'start'});await restorePageDraft();};$('#page-parent').onchange=()=>{if(!$('#page-id').value)$('#page-slug').value=nextPageSlug($('#page-parent').value||null);};
 $('#page-cancel').onclick=()=>{flushPageDraft();form.classList.add('hidden');say('编辑已收起，未完成内容保留为草稿。');};
 $('#page-icon-file').onchange=async()=>{
  const file=$('#page-icon-file').files?.[0];if(!file)return;
  if(file.size>2*1024*1024){say('导航图标最大 2 MB');$('#page-icon-file').value='';return;}
  try{$('#page-icon').value=await uploadPageMedia(file,'icons');say('导航图标已上传');}catch(error){say('图标上传失败：'+error.message);}finally{$('#page-icon-file').value='';}
 };
 $('#page-cover-file').onchange=async()=>{
  const file=$('#page-cover-file').files?.[0];if(!file)return;
  try{$('#page-cover').value=await uploadPageMedia(file,'covers');say('封面图已上传');}catch(error){say('封面上传失败：'+error.message);}finally{$('#page-cover-file').value='';}
 };
 wirePageBlockEditor();wirePageDraftPersistence();renderPageAdminList();renderPageTrash();
 form.onsubmit=async event=>{
  event.preventDefault();
  try{
   const id=$('#page-id').value,parent=$('#page-parent').value||null,slug=id?$('#page-slug').value.trim().toLowerCase():nextPageSlug(parent);$('#page-slug').value=slug;
   if(parent&&($('#page-id').value===parent||sitePages.some(p=>p.id===parent&&p.parent_id===$('#page-id').value)))throw new Error('页面不能选择自身或自身子页面作为父级');
   const blocks=readPageBlocks();if(blocks.length>100)throw new Error('一个页面最多可添加 100 个内容区块');
   const allowed=['heading','text','quote','image','gallery','video','audio','link','download','button','card','divider'];
   for(const block of blocks){
    if(!allowed.includes(block.type))throw new Error('存在不支持的内容区块');
    const urls=block.type==='gallery'?(block.urls||[]):['image','video','audio','link','download','button','card'].includes(block.type)?[block.url,block.image].filter(Boolean):[];
    if(urls.some(url=>!/^https?:\/\//i.test(url)))throw new Error('媒体及跳转地址必须使用 HTTP 或 HTTPS');
    if(urls.some(url=>url.startsWith('http:'))&&!warnIfHttpUrl(urls.find(url=>url.startsWith('http:')),'页面媒体或跳转资源'))throw new Error('已取消 HTTP 资源发布');
    if((block.text||'').length>12000)throw new Error('单个正文区块不能超过 12000 字符');
   }
   const isPublic=$('#page-public').checked;
   const value={title:$('#page-title-input').value.trim(),slug,parent_id:parent,page_type:$('#page-type').value,summary:$('#page-summary').value.trim(),external_url:$('#page-url').value.trim()||null,icon_url:$('#page-icon').value.trim()||null,cover_url:$('#page-cover').value.trim()||null,blocks,sort_order:id?(sitePages.find(p=>p.id===id)?.sort_order||100):nextPageSortOrder(parent),show_in_nav:$('#page-nav').checked,is_public:isPublic,status:isPublic?'published':'draft',updated_by:currentUser.id,updated_at:new Date().toISOString()};
   if(value.page_type==='link'&&!/^https?:\/\//i.test(value.external_url||''))throw new Error('外部链接类型必须填写 HTTP 或 HTTPS 地址');
    if(value.page_type==='link'&&value.external_url?.startsWith('http:')&&!warnIfHttpUrl(value.external_url,'外部页面'))throw new Error('已取消 HTTP 外部页面');
   if(value.page_type!=='link')value.external_url=null;
   if(id){
    const old=sitePages.find(p=>p.id===id);
    if(old){const {data:versions}=await db.from('site_page_revisions').select('version_no').eq('page_id',id).order('version_no',{ascending:false}).limit(1);const version=(versions?.[0]?.version_no||0)+1;const snapshot={title:old.title,slug:old.slug,parent_id:old.parent_id,summary:old.summary,page_type:old.page_type,external_url:old.external_url,cover_url:old.cover_url,blocks:old.blocks,sort_order:old.sort_order,show_in_nav:old.show_in_nav,is_public:old.is_public,status:old.status};const rev=await db.from('site_page_revisions').insert({page_id:id,page_slug:old.slug,version_no:version,snapshot,note:'自动保存修改前版本',actor_id:currentUser.id});if(rev.error)console.warn('Page revision was not saved:',rev.error);}
   }
   const result=id?await db.from('site_pages').update(value).eq('id',id).select('id').single():await db.from('site_pages').insert({...value,created_by:currentUser.id}).select('id').single();
   if(result.error)throw result.error;if(!result.data)throw new Error('数据库没有返回页面保存结果');
   say(isPublic?'页面已发布并同步到网站':'页面草稿已保存');
   await clearPageDraft(id?'site-page:'+id:'site-page:new');form.classList.add('hidden');await loadSideData();renderPageAdminList();await render();
  }catch(error){say('保存失败：'+error.message);}
 };
 renderPageAdminList();
}function brandAdminMarkup(){return '<form id="brand-form" class="social-editor"><div class="brand-logo-lock" style="display:flex;align-items:center;gap:18px;padding:16px;border:1px solid var(--line);border-radius:14px;background:#101010;color:#fff"><div style="flex:1"><b>站点 LOGO（固定保护）</b><p>当前 LOGO 沿用现有配置，仅供预览。本页面不提供替换、上传或修改入口。</p><small>图形、颜色、比例、图片文件与当前图片地址均保持原样。</small></div><img src="./assets/ul-mark.svg?v=30" alt="当前 UL LOGO" style="width:88px;height:88px;object-fit:contain"></div><label>网站名称<input id="brand-name" maxlength="80" value="'+escapeHTML(siteBrand.name||'UL’s Blog')+'"></label><label>网站简介 / 分享摘要<input id="brand-description" maxlength="240" value="'+escapeHTML(siteBrand.description||'个人综合数字门户，记录学习、文化、项目与知识资源。')+'"></label><label>启动动画放大倍率<select id="brand-splash-scale"><option value="1.5">150%</option><option value="2">200%</option><option value="2.5">250%</option><option value="3">300%</option></select></label><label>启动动画总时长<select id="brand-splash-duration"><option value="1.5">1.5 秒</option><option value="2">2 秒（停留约 1 秒 + 放大约 1 秒）</option><option value="2.5">2.5 秒</option><option value="3">3 秒</option></select></label><div class="form-actions"><button class="pill-white" type="submit">保存品牌设置</button></div><p class="form-note">LOGO 已锁定保护。这里只维护站点文字与启动动画参数，不会更改现有 LOGO 配置。</p></form>';}function mediaAdminMarkup(){return '<form id="media-upload-form" class="social-editor"><label>资源名称<input id="media-title" maxlength="160" required placeholder="例如：项目封面图"></label><label>资源说明（可选）<textarea id="media-caption" rows="2" maxlength="500" placeholder="简单介绍文件内容、版本或来源"></textarea></label><label>选择文件<input id="media-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/mp4,audio/ogg,application/pdf,application/zip,application/x-zip-compressed"></label><label class="inline-check"><input id="media-public" type="checkbox" checked> 生成公开分享链接</label><div class="form-actions"><button class="pill-white" type="submit">上传并生成链接</button></div></form><div id="media-admin-list"></div>';}
async function mediaAdminMarkup(){return '<form id="media-upload-form" class="social-editor"><label>资源名称<input id="media-title" maxlength="160" required placeholder="例如：项目封面图"></label><label>选择文件<input id="media-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/mp4,audio/ogg,application/pdf,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.ms-excel,application/vnd.ms-powerpoint,text/plain,text/csv"></label><label>资源说明<input id="media-caption" maxlength="300" placeholder="可选说明"></label><label class="inline-check"><input id="media-public" type="checkbox" checked> 生成公开分享短链接（任何获得链接的人都可访问）</label><div class="form-actions"><button class="pill-white" type="submit">上传并生成分享链接</button></div></form><div id="media-admin-list"></div>'; }
async function wireMediaManager(){
 const form=$('#media-upload-form');if(!form)return;const list=$('#media-admin-list');
 const refresh=async()=>{
  let data,error;
  try{({data,error}=await db.from('media_assets').select('id,title,public_url,storage_path,mime_type,file_size,media_kind,is_public,share_code,created_at,deleted_at').is('deleted_at',null).order('created_at',{ascending:false}).limit(150).abortSignal(AbortSignal.timeout(7000)));}
  catch(loadError){list.textContent='媒体列表读取超时或网络不可用：'+(loadError.message||'请稍后重试');return;}
  if(error){list.textContent='媒体列表读取失败：'+error.message;return;}
  list.innerHTML=(data||[]).map(x=>'<div class="management-row"><div><b>'+escapeHTML(x.title)+'</b><small>'+escapeHTML(x.mime_type)+' · '+Math.ceil(x.file_size/1024)+' KB · '+(x.is_public?'可公开分享':'未公开')+'</small></div><div class="social-row-actions"><button type="button" data-media-share="'+escapeHTML(x.id)+'">复制分享链接</button><button type="button" data-media-copy="'+escapeHTML(x.id)+'">复制原文件链接</button><button type="button" data-media-delete="'+escapeHTML(x.id)+'">撤回 / 删除</button></div></div>').join('')||'<p class="muted">媒体库暂时为空。</p>';
  list.querySelectorAll('[data-media-copy]').forEach(btn=>btn.onclick=async()=>{const x=data.find(y=>y.id===btn.dataset.mediaCopy);if(x)await copyLink(x.public_url);});
  list.querySelectorAll('[data-media-share]').forEach(btn=>btn.onclick=async()=>{const x=data.find(y=>y.id===btn.dataset.mediaShare);if(x?.share_code)await shareLink(x.title,shareEndpoint('media',{code:x.share_code}));});
  list.querySelectorAll('[data-media-delete]').forEach(btn=>btn.onclick=async()=>{
   const x=data.find(y=>y.id===btn.dataset.mediaDelete);if(!x||!confirm('撤回并删除「'+x.title+'」？该文件的公开直链也会失效。'))return;
   try{
    const {error:storageError}=await db.storage.from('site-media').remove([x.storage_path]);if(storageError)throw storageError;
    const {error:rowError}=await db.from('media_assets').update({deleted_at:new Date().toISOString(),is_public:false}).eq('id',x.id);if(rowError)throw rowError;
    say('资源已撤回');await refresh();
   }catch(error){say('删除失败：'+error.message);}
  });
 };
 await refresh();
 form.onsubmit=async event=>{event.preventDefault();const file=$('#media-file').files?.[0];if(!file)return say('请先选择文件');if(!$('#media-public').checked)return say('当前媒体库只生成公开链接；私密资料请使用私有文件存储，不要上传到公开媒体库。');if(file.size>100*1024*1024)return say('单个文件不能超过 100 MB');const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/ogg','application/pdf','application/zip','application/x-zip-compressed','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint','text/plain','text/csv'];if(!allowed.includes(file.type))return say('暂不支持该文件格式');try{const resourceTitle=$('#media-title').value.trim()||file.name;const kind=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':file.type==='application/pdf'?'document':'other';const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-').slice(-90);const path=currentUser.id+'/library/'+Date.now()+'-'+safe;const {error:upErr}=await db.storage.from('site-media').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});if(upErr)throw upErr;const publicUrl=db.storage.from('site-media').getPublicUrl(path).data.publicUrl;const {data:row,error:rowErr}=await db.from('media_assets').insert({owner_id:currentUser.id,title:resourceTitle,caption:$('#media-caption').value.trim(),original_name:file.name,folder:'library',storage_path:path,public_url:publicUrl,mime_type:file.type,file_size:file.size,media_kind:kind,is_public:true}).select('share_code').single();if(rowErr)throw rowErr;if(!row?.share_code)throw new Error('文件已上传，但短链接编号未返回。');const shortUrl=shareEndpoint('media',{code:row.share_code});form.reset();await refresh();say('上传成功，短链接已生成');await shareLink(resourceTitle,shortUrl);}catch(error){say('上传失败：'+error.message);}};
}
function wireBrandManager(){
 const form=$('#brand-form');if(!form)return;
 $('#brand-splash-scale').value=String(siteBrand.splashScale||2);$('#brand-splash-duration').value=String(siteBrand.splashDuration||2);
 form.onsubmit=async event=>{
  event.preventDefault();
  try{
   // Preserve the existing LOGO URL/configuration exactly; only text and splash settings are editable.
   const next={...siteBrand,name:$('#brand-name').value.trim()||'UL’s Blog',description:$('#brand-description').value.trim(),splashScale:Number($('#brand-splash-scale').value)||2,splashDuration:Number($('#brand-splash-duration').value)||2};
   const {error}=await db.from('site_settings').upsert({key:'site_brand',value:next,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;
   siteBrand=next;document.title=siteBrand.name;document.querySelector('meta[name="description"]')?.setAttribute('content',siteBrand.description);
   document.querySelector('meta[property="og:title"]')?.setAttribute('content',siteBrand.name);
   document.querySelector('meta[property="og:description"]')?.setAttribute('content',siteBrand.description);
   document.documentElement.style.setProperty('--splash-scale',String(siteBrand.splashScale));
   document.documentElement.style.setProperty('--splash-duration',siteBrand.splashDuration+'s');
   say('品牌文字与启动动画设置已保存；LOGO 未作任何修改');await loadSideData();
  }catch(error){say('品牌设置失败：'+error.message);}
 };
}
function wireHomepageManager(){
 const pf=$('#profile-admin-form');if(pf)pf.onsubmit=async e=>{e.preventDefault();const education=$('#profile-education').value.split('\n').map(line=>line.split('|').map(x=>x.trim())).filter(a=>a.some(Boolean)).map(a=>({period:a[0]||'',school:a[1]||'',detail:a[2]||''}));const next={name:$('#profile-name').value.trim(),englishName:$('#profile-english').value.trim(),motto:$('#profile-motto').value.trim(),intro:$('#profile-intro').value.trim(),bio:$('#profile-bio').value.trim(),quote:$('#profile-quote').value.trim(),education};try{const {error}=await db.from('site_settings').upsert({key:'home_profile',value:next,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;homeProfile=next;say('首页个人资料已保存');await render();}catch(err){say('保存失败：'+err.message);}};
 const df=$('#date-form');if(df){$('#date-add').onclick=()=>{df.reset();$('#date-id').value='';df.classList.remove('hidden');};$('#date-cancel').onclick=()=>df.classList.add('hidden');document.querySelectorAll('[data-date-edit]').forEach(b=>b.onclick=()=>{const d=adminDates[Number(b.dataset.dateEdit)];if(!d)return;$('#date-id').value=d.id;$('#date-title').value=d.title;$('#date-event').value=d.event_date;$('#date-description').value=d.description||'';$('#date-public').checked=!!d.is_public;df.classList.remove('hidden');});document.querySelectorAll('[data-date-delete]').forEach(b=>b.onclick=async()=>{const d=adminDates[Number(b.dataset.dateDelete)];if(!d||!confirm('确定删除这条重要日期吗？'))return;const {error}=await db.from('important_dates').delete().eq('id',d.id);if(error){say('删除失败：'+error.message);return;}say('日期已删除');await loadSideData();await render();});df.onsubmit=async e=>{e.preventDefault();const id=$('#date-id').value;const value={title:$('#date-title').value.trim(),event_date:$('#date-event').value,description:$('#date-description').value.trim(),is_public:$('#date-public').checked};try{let result;if(id)result=await db.from('important_dates').update(value).eq('id',id);else result=await db.from('important_dates').insert({...value,owner_id:currentUser.id});if(result.error)throw result.error;say('重要日期已保存');await loadSideData();await render();}catch(err){say('保存失败：'+err.message);}};}
 const af=$('#award-form');if(af){
  const resetAward=()=>{af.reset();$('#award-id').value='';$('#award-image-preview').textContent='尚未选择证书图片';af.classList.remove('hidden');};
  $('#award-add').onclick=resetAward;
  $('#award-cancel').onclick=()=>af.classList.add('hidden');
  const previewAward=async(url)=>{const box=$('#award-image-preview');if(!box)return;if(url&&/^https?:\/\//i.test(url))box.innerHTML='<img src="'+escapeHTML(url)+'" alt="证书预览">';else box.textContent=url?'私有证书已保存（仅管理员可访问）':'尚未选择证书图片';};
  document.querySelectorAll('[data-award-edit]').forEach(btn=>btn.onclick=async()=>{
   const award=adminAwards[Number(btn.dataset.awardEdit)];if(!award)return;
   $('#award-id').value=award.id;$('#award-title').value=award.title;$('#award-issuer').value=award.issuer||'';
   $('#award-date').value=award.awarded_on||'';$('#award-image').value=award.image_path||'';
   $('#award-description').value=award.description||'';$('#award-public').checked=!!award.is_public;
   await previewAward(award.image_path);af.classList.remove('hidden');
  });
  document.querySelectorAll('[data-award-delete]').forEach(btn=>btn.onclick=async()=>{
   const award=adminAwards[Number(btn.dataset.awardDelete)];if(!award||!confirm('确定删除这项荣誉吗？'))return;
   const {error}=await db.from('awards').delete().eq('id',award.id);
   if(error){say('删除失败：'+error.message);return;}
   say('荣誉已删除');await loadSideData();await render();
  });
  $('#award-image-file').onchange=async()=>{
   const file=$('#award-image-file').files?.[0];if(!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){say('证书图片仅支持 JPG、PNG、WebP，最大 12 MB');$('#award-image-file').value='';return;}
   const isPublic=$('#award-public').checked;
   const bucket=isPublic?'site-media':'certificates';
   const ext=file.type.split('/')[1].replace('jpeg','jpg');
   const path=currentUser.id+'/awards/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
   try{
    const {error}=await db.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
    if(error)throw error;
    if(isPublic){
     const publicUrl=db.storage.from(bucket).getPublicUrl(path).data.publicUrl;
     $('#award-image').value=publicUrl;await previewAward(publicUrl);
    }else{
     $('#award-image').value='storage:certificates/'+path;await previewAward($('#award-image').value);
    }
    say('证书图片上传完成');
   }catch(error){say('图片上传失败：'+error.message);}
   finally{$('#award-image-file').value='';}
  };
  af.onsubmit=async event=>{
   event.preventDefault();
   const id=$('#award-id').value,isPublic=$('#award-public').checked,imagePath=$('#award-image').value.trim()||null;
   const value={title:$('#award-title').value.trim(),issuer:$('#award-issuer').value.trim()||null,awarded_on:$('#award-date').value||null,image_path:imagePath,description:$('#award-description').value.trim(),is_public:isPublic};
   try{
    if(imagePath&&!/^https?:\/\//i.test(imagePath)&&!imagePath.startsWith('storage:certificates/'))throw new Error('图片请使用 HTTP/HTTPS 地址或通过本地上传按钮添加。');
    if(imagePath?.startsWith('http:')&&!warnIfHttpUrl(imagePath,'证书图片'))throw new Error('已取消 HTTP 图片地址');
    if(isPublic&&imagePath?.startsWith('storage:certificates/'))throw new Error('这张图片在私有证书空间；若要公开，请重新上传图片或填写公开图片链接。');
    const result=id?await db.from('awards').update(value).eq('id',id).select('id').single():await db.from('awards').insert({...value,owner_id:currentUser.id}).select('id').single();
    if(result.error)throw result.error;
    if(!result.data)throw new Error('数据库没有返回保存结果，请检查权限后重试。');
    say('荣誉记录已保存');await loadSideData();await render();
   }catch(error){say('保存失败：'+error.message);}
  };
 }
}
function socialAdminListMarkup(){return socialLinks.map((x,i)=>'<div class="social-admin-row"><div class="social-admin-identity">'+(x.icon_url?'<img src="'+escapeHTML(x.icon_url)+'" alt="">':'<span class="social-initial">'+escapeHTML((x.name||x.platform||'U').slice(0,1))+'</span>')+'<div><b>'+escapeHTML(x.name||x.platform)+'</b><small>'+escapeHTML(x.url||'')+'</small></div></div><span class="social-state">'+(x.is_public===false?'仅后台':'首页公开')+'</span><div class="social-row-actions"><button type="button" data-social-edit="'+i+'">编辑</button><button type="button" data-social-delete="'+i+'">删除</button></div></div>').join('')||'<p class="muted">还没有社交账号。点击“添加账号”开始配置。</p>';}
async function saveSocialLinks(){const updated_at=new Date().toISOString();const {error}=await db.from('site_settings').upsert({key:'social_links',value:socialLinks,updated_at},{onConflict:'key'});if(error)throw error;const {error:publicError}=await db.from('site_settings').upsert({key:'social_links_public',value:socialLinks.filter(x=>x.is_public!==false),updated_at},{onConflict:'key'});if(publicError)throw publicError;await loadSideData();say('社交账号已保存');render();}
function wireSocialManager(){const form=$('#social-form');if(!form)return;const iconFile=$('#social-icon-file');if(iconFile)iconFile.onchange=async()=>{const file=iconFile.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以上传图标。');return;}if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)){say('图标须为 PNG、JPG、WebP 或 SVG，且不超过 2 MB。');iconFile.value='';return;}try{const ext=file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'')||'png';const path=currentUser.id+'/social/'+Date.now()+'.'+ext;const {error}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(error)throw error;$('#social-icon').value=db.storage.from('banners').getPublicUrl(path).data.publicUrl;say('平台图标已上传');}catch(err){say('图标上传失败：'+err.message);}finally{iconFile.value='';}};$('#social-add').onclick=()=>{form.classList.remove('hidden');$('#social-index').value='';$('#social-platform').value='github';$('#social-name').value='';$('#social-url').value='';$('#social-icon').value='';$('#social-order').value='10';$('#social-public').checked=true;};$('#social-cancel').onclick=()=>form.classList.add('hidden');document.querySelectorAll('[data-social-edit]').forEach(b=>b.onclick=()=>{const x=socialLinks[Number(b.dataset.socialEdit)];if(!x)return;form.classList.remove('hidden');$('#social-index').value=b.dataset.socialEdit;$('#social-platform').value=x.platform||'github';$('#social-name').value=x.name||'';$('#social-url').value=x.url||'';$('#social-icon').value=x.icon_url||'';$('#social-order').value=x.sort_order??10;$('#social-public').checked=x.is_public!==false;});document.querySelectorAll('[data-social-delete]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.socialDelete);if(!Number.isInteger(i)||!socialLinks[i])return;if(!confirm('确定删除这个社交账号吗？'))return;socialLinks.splice(i,1);try{await saveSocialLinks();}catch(e){say('保存失败：'+e.message);}});form.onsubmit=async e=>{e.preventDefault();const i=$('#social-index').value;const item={platform:$('#social-platform').value,name:$('#social-name').value.trim(),url:$('#social-url').value.trim(),icon_url:$('#social-icon').value.trim(),sort_order:Number($('#social-order').value)||0,is_public:$('#social-public').checked};try{const target=new URL(item.url);if(!['https:','http:'].includes(target.protocol))throw new Error('社交主页链接必须使用 HTTP 或 HTTPS 地址。');if(target.protocol==='http:'&&!warnIfHttpUrl(item.url,'社交主页链接'))return;if(item.icon_url&&!['https:','http:'].includes(new URL(item.icon_url).protocol))throw new Error('图标图片地址必须使用 HTTP 或 HTTPS 地址。');if(i==='')socialLinks.push(item);else socialLinks[Number(i)]=item;await saveSocialLinks();}catch(err){say('保存失败：'+err.message);}};}
function updatePostMetric(postId,key,label,count){
 const selector='[data-post-card="'+postId+'"] [data-post-metric="'+key+'"]';
 document.querySelectorAll(selector).forEach(node=>{node.textContent=label+' '+metricText(count);});
}
function wireButtons(){document.querySelectorAll('[data-view]').forEach(a=>a.onclick=e=>{e.preventDefault();setView(a.dataset.view)});document.querySelectorAll('[data-open-post]').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();setView('post-'+a.dataset.openPost);});document.querySelectorAll('[data-post-card]').forEach(card=>card.onclick=e=>{if(e.target.closest('a,button,input,textarea'))return;setView('post-'+card.dataset.postCard);});document.querySelectorAll('[data-share]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const post=posts.find(x=>x.id===b.dataset.share);await shareLink(post?.title||'UL’s Blog',shareEndpoint('post',{id:b.dataset.share}));});document.querySelectorAll('[data-share-url]').forEach(b=>b.onclick=()=>shareLink(b.dataset.shareTitle||siteBrand.name,b.dataset.shareUrl));$('#home-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-compose')?.addEventListener('click',()=>open('#compose-dialog'));$('#oa-security')?.addEventListener('click',()=>open('#settings-dialog'));$('#oa-invite')?.addEventListener('click',()=>open('#invite-dialog'));if($('#share-site'))$('#share-site').onclick=()=>shareLink(siteBrand.name,CONFIG.siteUrl+'#home');wireHomepageManager();wireSitePageManager();wireBrandManager();wireMediaManager();wirePostManager();wireServiceCaseRequest();wireAdminCases();wireAdminReviews();wireAdminUsers();wireAdminAudit();wireMessageCenter();wirePostInteractions();wireNotifications();const preview=$('#home-photo-preview');if(preview)preview.innerHTML=homePhotoUrl?'<img src="'+escapeHTML(homePhotoUrl)+'" alt="当前首页照片">':'<span>尚未上传首页照片</span>';const photoInput=$('#home-photo-upload');if(photoInput)photoInput.onchange=async()=>{const file=photoInput.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以管理首页照片。');return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){say('请选择 JPG、PNG 或 WebP 图片，且不超过 5 MB。');photoInput.value='';return;}try{const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];const path=currentUser.id+'/homepage/family-'+Date.now()+'.'+ext;const {error:uploadError}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(uploadError)throw uploadError;const {data:urlData}=db.storage.from('banners').getPublicUrl(path);const {error:saveError}=await db.from('site_settings').upsert({key:'home_photo_url',value:urlData.publicUrl,updated_at:new Date().toISOString()},{onConflict:'key'});if(saveError)throw saveError;homePhotoUrl=urlData.publicUrl;say('首页照片已更新并公开展示');await render();}catch(err){say('照片上传失败：'+err.message);}finally{photoInput.value='';}};wireSocialManager();observePostImpressions();}
async function loadSideData(){
 if(!db)return;
 const timed=()=>AbortSignal.timeout(6500);
 const read=async(query,label)=>{try{const {data,error}=await query.abortSignal(timed());if(error)throw error;return data;}catch(error){console.warn('UL Blog '+label+' unavailable:',error);return null;}};
 const [photo,social,allPages,brand,profile,dates,awards]=await Promise.all([
  read(db.from('site_settings').select('value').eq('key','home_photo_url').maybeSingle(),'homepage photo'),
  read(db.from('site_settings').select('value').eq('key',currentUser&&['owner','admin'].includes(currentRole)?'social_links':'social_links_public').maybeSingle(),'social links'),
  read(db.from('site_pages').select('id,parent_id,slug,title,summary,page_type,external_url,icon_url,cover_url,blocks,sort_order,show_in_nav,is_public,status,deleted_at,created_by,updated_by,created_at,updated_at,seo_title,seo_description').is('deleted_at',null).order('sort_order').order('created_at',{ascending:false}).limit(250),'pages'),
  read(db.from('site_settings').select('value').eq('key','site_brand').maybeSingle(),'brand'),
  read(db.from('site_settings').select('value').eq('key','home_profile').maybeSingle(),'profile'),
  read(db.from('important_dates').select('id,owner_id,title,event_date,description,is_public,created_at').order('event_date').limit(60),'important dates'),
  read(db.from('awards').select('id,owner_id,title,issuer,awarded_on,image_path,description,is_public,created_at').order('awarded_on',{ascending:false}).limit(60),'awards')
 ]);
 if(typeof photo?.value==='string')homePhotoUrl=photo.value;
 if(Array.isArray(social?.value))socialLinks=social.value;
 const footer=$('#footer-socials');
 if(footer)footer.innerHTML=socialLinks.filter(x=>x.is_public&&/^https?:\/\//i.test(x.url||'')).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(x=>'<a href="'+escapeHTML(x.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(x.name||x.platform)+'</a>').join(' · ');
 if(Array.isArray(allPages)){
  sitePages=allPages.filter(p=>p.status!=='archived'&&!p.deleted_at);
  const select=$('#post-section');
  if(select){const keep=select.value,base=[['thoughts','思想'],['education','教育'],['culture','文化'],['affairs','综合事务'],['downloads','下载中心'],['library','图书馆']],dynamic=sitePages.filter(p=>p.is_public&&p.status==='published').map(p=>[p.slug,(p.parent_id?'　└ ':'')+p.title]),merged=new Map([...base,...dynamic]);select.innerHTML=[...merged.entries()].map(([v,l])=>'<option value="'+escapeHTML(v)+'">'+escapeHTML(l)+'</option>').join('');if(merged.has(keep))select.value=keep;}
  const nav=$('.primary-nav');
  if(nav){nav.querySelectorAll('[data-dynamic-page]').forEach(n=>n.remove());sitePages.filter(p=>p.show_in_nav&&p.is_public&&!p.parent_id&&p.status==='published').forEach(p=>{const link=document.createElement('a');link.href='#'+p.slug;link.dataset.view=p.slug;link.dataset.dynamicPage='1';link.className='nav-link';link.title=p.title;link.setAttribute('aria-label',p.title);const glyph=p.icon_url&&/^https?:\/\//i.test(p.icon_url)?'<img src="'+escapeHTML(p.icon_url)+'" alt="">':'<span class="dynamic-nav-glyph">'+escapeHTML((p.title||'•').slice(0,1))+'</span>';link.innerHTML='<span class="nav-icon">'+glyph+'</span><span class="nav-label">'+escapeHTML(p.title)+'</span>';nav.appendChild(link);});}
 }
 if(brand?.value&&typeof brand.value==='object'){
  siteBrand={...siteBrand,...brand.value};document.title=siteBrand.name||'UL’s Blog';
  const desc=siteBrand.description||'个人综合数字门户，记录学习、文化、项目与知识资源。';
  document.querySelector('meta[name="description"]')?.setAttribute('content',desc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',siteBrand.name||'UL’s Blog');
  document.querySelector('meta[property="og:description"]')?.setAttribute('content',desc);
  siteBrand.logoUrl='./assets/ul-mark.svg?v=30';
  document.documentElement.style.setProperty('--splash-scale',String(Math.min(4,Math.max(1,Number(siteBrand.splashScale)||2))));
  document.documentElement.style.setProperty('--splash-duration',Math.min(5,Math.max(1,Number(siteBrand.splashDuration)||2))+'s');
 }
 if(profile?.value&&typeof profile.value==='object')homeProfile={...homeProfile,...profile.value};
 if(Array.isArray(dates)){adminDates=dates;publicDates=dates.filter(d=>d.is_public===true);$('#date-list').innerHTML=publicDates.slice(0,4).map(d=>'<div class="mini-record"><div><b>'+escapeHTML(d.title)+'</b><small>'+escapeHTML(d.description||'')+'</small></div><time>'+dateText(d.event_date)+'</time></div>').join('')||'<p class="muted">重要日期尚未添加。</p>';}
 if(Array.isArray(awards)){adminAwards=awards;publicAwards=awards.filter(a=>a.is_public===true);$('#award-list').innerHTML=publicAwards.slice(0,4).map(a=>'<div class="mini-record"><div><b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+'</small></div><time>'+dateText(a.awarded_on)+'</time></div>').join('')||'<p class="muted">荣誉记录将在这里展示。</p>';}
 if(currentUser&&['owner','admin'].includes(currentRole)){
  const trash=await read(db.from('site_pages').select('id,slug,title,deleted_at,page_type').not('deleted_at','is',null).order('deleted_at',{ascending:false}).limit(100),'page recycle bin');
  if(Array.isArray(trash))trashedPages=trash;
 }
 const current=sitePages.find(p=>p.slug===currentView&&p.is_public);
 $('#page-title').textContent=names[currentView]||current?.title||(currentView.startsWith('media-')?'分享资源':currentView.startsWith('post-')?'分享记录':'首页');
}

function setAuthTab(tab){
 authTab=tab;magicSent=false;$('#auth-otp').value='';
 document.querySelectorAll('[data-auth-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.authTab===tab));
 $('#password-label').classList.toggle('hidden',tab==='magic'||tab==='reset');
 $('#otp-label').classList.add('hidden');$('#auth-otp').required=false;
 $('#auth-password').required=tab==='signin'||tab==='signup';
 $('#auth-submit').textContent=({signin:'登录',signup:'创建账户',magic:'发送登录链接',reset:'发送重置邮件'})[tab];
 $('#auth-note').textContent=({signin:'使用邮箱和密码登录。',signup:'注册后需要确认邮箱，确认链接会返回本站。',magic:'登录链接会发送到邮箱。打开邮件中的确认按钮即可登录，不需要输入验证码。',reset:'我们会向你的邮箱发送密码重置链接。'})[tab];
 $('#auth-status').textContent='';
}
async function authSubmit(e){
 e.preventDefault();if(!db)return;
 const email=$('#auth-email').value.trim(),password=$('#auth-password').value;
 $('#auth-submit').disabled=true;
 try{
  let result;
  if(authTab==='signup'){
   result=await db.auth.signUp({email,password,options:{emailRedirectTo:CONFIG.siteUrl}});
   if(!result.error)$('#auth-status').textContent='注册请求已提交。请检查邮箱并确认地址，再返回本站登录。';
  }else if(authTab==='signin'){
   result=await db.auth.signInWithPassword({email,password});
  }else if(authTab==='magic'){
   result=await db.auth.signInWithOtp({email,options:{emailRedirectTo:CONFIG.siteUrl,shouldCreateUser:false}});
   if(!result.error)$('#auth-status').textContent='登录链接已发送。请打开邮件中的确认按钮，即可安全登录本站；此流程不需要输入验证码。';
  }else{
   result=await db.auth.resetPasswordForEmail(email,{redirectTo:CONFIG.siteUrl+'?flow=recovery'});
   if(!result.error)$('#auth-status').textContent='密码重置邮件已发送，请打开邮件中的链接后设置新密码。';
  }
  if(result?.error)throw result.error;
  if(result?.data?.session){close('#auth-dialog');say('登录成功');await refreshSession();}
 }catch(err){$('#auth-status').textContent=err.message||'操作失败，请稍后重试。';}
 finally{$('#auth-submit').disabled=false;}
}
let splashHasStarted=false;
function startSplashAnimation(){
 if(splashHasStarted)return;
 splashHasStarted=true;
 const mark=$('#splash .splash-mark');
 if(mark)mark.style.animationPlayState='running';
 const duration=Math.min(5,Math.max(1,Number(siteBrand.splashDuration)||2))*1000;
 setTimeout(()=>$('#app').classList.remove('is-hidden'),duration+180);
}
let sessionRefreshInFlight=false;
async function refreshSession(){
 if(!db||sessionRefreshInFlight)return;
 sessionRefreshInFlight=true;
 try{
  const sessionResult=await Promise.race([db.auth.getSession(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('账户状态查询超时')),5000))]);
  currentUser=sessionResult.data?.session?.user||null;currentRole='guest';
  if(currentUser){
   try{const {data:role,error}=await db.from('site_roles').select('role').eq('user_id',currentUser.id).maybeSingle().abortSignal(AbortSignal.timeout(5000));if(error)throw error;currentRole=role?.role||'member';}
   catch(error){console.warn('Role lookup deferred:',error);currentRole='member';}
  }
  $('#auth-open').textContent=currentUser?'账户设置':'登录 / 注册';
  $('#admin-open').hidden=!(currentUser&&['owner','admin','section_manager','reviewer','auditor'].includes(currentRole));
  $('#rail-account .account-copy b').textContent=currentUser?.email||siteBrand.name||'UL’s Blog';
  $('#rail-account .account-copy small').textContent=currentUser?'已登录':'个人数字空间';
 }catch(error){console.warn('Session lookup deferred:',error);}
 finally{sessionRefreshInFlight=false;}
 const hash=decodeURIComponent(location.hash.replace(/^#/,''));if(hash==='profile'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}else if(hash.startsWith('media-')||hash.startsWith('post-')||hash.startsWith('user-'))currentView=hash;else if(names[hash])currentView=hash;
 startSplashAnimation();
 const results=await Promise.allSettled([fetchPosts(),loadSideData()]);
 if(results.some(x=>x.status==='rejected'))console.warn('Some initial data sources were unavailable.');
 await render();subscribeContentChanges();
 const flow=new URLSearchParams(location.search).get('flow');if(currentUser&&['recovery','invite'].includes(flow)&&!recoveryDialogOpened){recoveryMode=flow;$('#reset-complete-dialog h2').textContent=flow==='invite'?'设置账户密码':'重置账户密码';$('#reset-complete-form .form-note').textContent=flow==='invite'?'邀请已确认。请设置一个只有您自己知道的密码，完成账户启用。':'请设置新的登录密码。';recoveryDialogOpened=true;setTimeout(()=>open('#reset-complete-dialog'),120);}
}

async function reauth(){
 if(!currentUser)throw new Error('请先登录。');
 const {error}=await db.auth.reauthenticate();if(error)throw error;
 reauthPending=true;reauthNonce='';reauthenticatedAt=0;
 $('#reauth-code-label').classList.remove('hidden');$('#reauth-code').value='';
 $('#security-status').textContent='验证码已发送到当前邮箱。请输入验证码，再点击“发送 / 验证”完成身份确认。';
}
async function requireRecentReauth(){
 if(reauthNonce&&Date.now()-reauthenticatedAt<5*60*1000)return true;
 if(!reauthPending){await reauth();throw new Error('验证码已发送。请在“身份重新验证”区域输入验证码并确认，再重新提交操作。');}
 const code=$('#reauth-code').value.trim();
 if(!code)throw new Error('请先在“身份重新验证”区域输入邮件验证码并确认。');
 reauthNonce=code;reauthenticatedAt=Date.now();reauthPending=false;
 return true;
}
async function securityHandlers(){
 $('#reauth-form').onsubmit=async e=>{
  e.preventDefault();
  try{
   if(!reauthPending){await reauth();return;}
   const code=$('#reauth-code').value.trim();if(!code)throw new Error('请输入邮件验证码。');
   reauthNonce=code;reauthenticatedAt=Date.now();reauthPending=false;
   $('#security-status').textContent='身份验证已就绪。请在 5 分钟内重新提交刚才的敏感操作。';
  }catch(err){$('#security-status').textContent=err.message;}
 };
 $('#change-email-form').onsubmit=async e=>{
  e.preventDefault();
  try{
   await requireRecentReauth();
   const email=$('#new-email').value.trim();
   const {error}=await db.auth.updateUser({email,nonce:reauthNonce},{emailRedirectTo:CONFIG.siteUrl});
   if(error)throw error;
   reauthNonce='';reauthenticatedAt=0;
   $('#security-status').textContent='邮箱变更验证邮件已发送。请按项目的邮箱变更确认设置完成验证。';
  }catch(err){$('#security-status').textContent=err.message;}
 };
 $('#change-password-form').onsubmit=async e=>{
  e.preventDefault();
  try{
   const p=$('#new-password').value;
   if(p!==$('#new-password-confirm').value)throw new Error('两次输入的密码不一致。');
   await requireRecentReauth();
   const {error}=await db.auth.updateUser({password:p,nonce:reauthNonce});
   if(error)throw error;
   reauthNonce='';reauthenticatedAt=0;
   $('#security-status').textContent='密码已更新。';
   $('#new-password').value='';$('#new-password-confirm').value='';
  }catch(err){$('#security-status').textContent=err.message;}
 };
 $('#signout-button').onclick=async()=>{
  const {error}=await db.auth.signOut();if(error)return say(error.message);
  close('#settings-dialog');say('已退出登录');await refreshSession();
 };
}
async function composeSubmit(e){
 e.preventDefault();if(!currentUser){open('#auth-dialog');return;}
 const section=$('#post-section').value,title=$('#post-title').value.trim();
 const contentHtml=sanitizeRichHtml($('#compose-editor').innerHTML),body=postPlainText(contentHtml),attachments=postEditorAttachments.compose||[];
 if(!body&&!attachments.length&&!contentHtml.includes('<img')){say('请先填写正文、插入图片或添加附件');return;}
 const submit=$('#compose-form button[type="submit"]');submit.disabled=true;
 try{
  const {data:created,error}=await db.from('posts').insert({
   author_id:currentUser.id,section,category:section,title,body:body||'[含图片/附件]',content_html:contentHtml,attachments,
   visibility:'public',status:'published',published_at:new Date().toISOString()
  }).select('id,author_id,section,title,body,content_html,attachments,created_at,published_at,visibility,status').single();
  if(error)throw error;
  if(!created?.id)throw new Error('数据库没有返回新记录，暂时无法确认发布成功。');
  $('#compose-editor').innerHTML='';$('#post-title').value='';postEditorAttachments.compose=[];renderRichAttachmentList('compose');close('#compose-dialog');
  await fetchPosts();if(!posts.some(post=>post.id===created.id))posts.unshift(created);
  currentView=section;location.hash=section;$('#page-title').textContent=names[section]||'内容';
  await render();window.scrollTo({top:0,behavior:'smooth'});say('发布成功，正文和附件已一并保存');
 }catch(error){console.error('Post publish failed:',error);say('发布失败：'+(error.message||'请稍后重试'));}
 finally{submit.disabled=false;}
}
async function inviteSubmit(e){e.preventDefault();if(!currentUser)return;const {data:{session}}=await db.auth.getSession();try{const res=await fetch(CONFIG.url+'/functions/v1/invite-user',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':CONFIG.key},body:JSON.stringify({email:$('#invite-email').value.trim(),redirectTo:CONFIG.siteUrl+'?flow=invite'})});const body=await res.json();if(!res.ok)throw new Error(body.error||'邀请失败');$('#invite-status').textContent='邀请邮件已发送。';$('#invite-email').value='';}catch(err){$('#invite-status').textContent=err.message;}}
function initSearch(){const run=q=>{const term=q.trim().toLowerCase();if(!term)return;const results=posts.filter(p=>((p.title||'')+' '+p.body).toLowerCase().includes(term));currentView='search';$('#page-title').textContent='搜索';$('#timeline').innerHTML='<header class="feed-header"><h1>搜索结果</h1><p>关键词：'+escapeHTML(q)+'</p></header>'+(results.length?results.map(postCard).join(''):'<div class="empty-state">没有找到匹配的公开记录。</div>');wireButtons();};$('#search-toggle').onclick=()=>$('#search-form').classList.toggle('hidden');$('#search-close').onclick=()=>$('#search-form').classList.add('hidden');$('#search-form').onsubmit=e=>{e.preventDefault();run($('#search-input').value)};$('#side-search-form').onsubmit=e=>{e.preventDefault();run($('#side-search').value)};}
async function recoverySubmit(e){
 e.preventDefault();
 const p=$('#recovery-password').value;
 if(p!==$('#recovery-password-confirm').value){$('#recovery-status').textContent='两次输入的密码不一致。';return;}
 try{
  const {error}=await db.auth.updateUser({password:p});if(error)throw error;
  $('#recovery-status').textContent=recoveryMode==='invite'?'账户已启用，密码设置成功。请使用新密码登录。':'密码已更新，请使用新密码登录。';
  history.replaceState({},document.title,location.pathname+location.hash);recoveryDialogOpened=false;recoveryMode='recovery';
  $('#recovery-password').value='';$('#recovery-password-confirm').value='';
  setTimeout(()=>close('#reset-complete-dialog'),900);
 }catch(err){$('#recovery-status').textContent=err.message||'密码更新失败。';}
}
function registerPwaWorker(){
 if(!('serviceWorker' in navigator))return;
 window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(error=>console.warn('UL Blog offline app registration failed:',error)));
}
function init(){
 document.addEventListener('contextmenu',event=>{if(event.target.closest?.('.award-image-guard'))event.preventDefault();});document.addEventListener('dragstart',event=>{if(event.target.closest?.('.award-image-guard'))event.preventDefault();});
 const splash=$('#splash');splash?.addEventListener('animationend',()=>$('#app')?.classList.remove('is-hidden'),{once:true});startSplashAnimation();render();
 setTimeout(()=>$('#app')?.classList.remove('is-hidden'),2600);
 document.querySelectorAll('[data-auth-tab]').forEach(b=>b.onclick=()=>setAuthTab(b.dataset.authTab));
 $('#auth-open').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');$('#admin-open').onclick=()=>{location.href='./admin/index.html#oa';};
 $('#auth-form').onsubmit=authSubmit;$('#compose-open').onclick=()=>currentUser?open('#compose-dialog'):open('#auth-dialog');
 $('#compose-form').onsubmit=composeSubmit;wireRichEditor('compose');$('#invite-form').onsubmit=inviteSubmit;$('#reset-complete-form').onsubmit=recoverySubmit;
 $('#rail-account').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');initSearch();securityHandlers();
 const hash=decodeURIComponent(location.hash.replace(/^#/,''));
 if(hash==='profile'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}
 else if(hash.startsWith('media-')||hash.startsWith('post-')||hash.startsWith('user-')||names[hash])currentView=hash;
 setAuthTab('signin');registerPwaWorker();
 ensureSupabaseClient().then(client=>{
  client.auth.onAuthStateChange(()=>{refreshSession();});
  refreshSession();
 }).catch(error=>{
  console.warn('UL Blog data service unavailable:',error);
  say('数据服务暂不可用，已进入离线浏览模式');
  render();
 });
 window.addEventListener('hashchange',()=>{const v=decodeURIComponent(location.hash.replace(/^#/,''));
  if(names[v]||v.startsWith('media-')||v.startsWith('post-')||v.startsWith('user-')||sitePages.some(p=>p.slug===v&&p.is_public&&p.status==='published'&&!p.deleted_at))setView(v);
 });
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastContentSync>15000)refreshSiteContent({keepView:true});});
 window.addEventListener('focus',()=>{if(Date.now()-lastContentSync>15000)refreshSiteContent({keepView:true});});
}
document.addEventListener('DOMContentLoaded',init);
})();