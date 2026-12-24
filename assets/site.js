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
const names={home:'首页',thoughts:'思想',education:'教育',culture:'文化',affairs:'综合事务',library:'图书馆',oa:'管理后台',downloads:'下载中心'};
let managedPosts=[],sitePages=[],trashedPages=[],siteBrand={name:'UL’s Blog',logoUrl:'',splashScale:2,splashDuration:2},currentPage=null,pageListPage=1,pageListSize=5,pageEditorBlocks=[],contentChannel=null,lastContentSync=0,contentRefreshPromise=null;let currentView='home',currentUser=null,currentRole='guest',posts=[],publicDates=[],publicAwards=[],adminDates=[],adminAwards=[],homePhotoUrl='',homeProfile={name:'吴兆宇',englishName:'Untholion Leen',motto:'一份爱，一生情',intro:'文名言自才，号玉兰居士，广东南澳人。',bio:'关注细胞生物学、合成生物学与制药工程相关学习，也持续整理传统文化、科研资料与个人项目。',quote:'学道知山泮水，惟以知为先，方从归之道。',education:[{period:'2025.09 — 至今',school:'天津仁爱学院',detail:'能源与化工学院 · 制药工程'},{period:'2022.09 — 2025.06',school:'汕头金南实验学校',detail:'中学阶段'},{period:'2019.09 — 2022.06',school:'汕头市广大实验学校',detail:'中学阶段'},{period:'2013.09 — 2019.06',school:'后宅镇中心小学',detail:'小学阶段'}]},socialLinks=[{platform:'github',name:'GitHub',url:'https://github.com/untholionleen',icon_url:'',is_public:true}],toastTimer,authTab='signin',reauthenticatedAt=0,reauthNonce='',reauthPending=false,magicSent=false,recoveryDialogOpened=false,recoveryMode='recovery';
const say=(msg)=>{const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return Number.isNaN(d.getTime())?s:new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d)};
const open=(id)=>$(id).showModal();
const close=(id)=>$(id).close();
function setView(view){if(view==='profile'||view==='thoughts')view='home';if(/^media-[a-z0-9]{6,20}$/i.test(view)||/^post-[0-9a-f-]{36}$/i.test(view)){currentView=view;location.hash=view;$('#page-title').textContent=view.startsWith('media-')?'分享资源':'分享记录';render();window.scrollTo({top:0,behavior:'smooth'});return;}const page=sitePages.find(p=>p.slug===view&&p.is_public&&p.status!=='archived'&&!p.deleted_at);if(!names[view]&&!page)view='home';if(page&&page.page_type==='link'&&page.external_url){window.open(page.external_url,'_blank','noopener,noreferrer');return;}currentView=view;currentPage=page||null;location.hash=view;$('#page-title').textContent=names[view]||page?.title||'页面';document.querySelectorAll('[data-view]').forEach(a=>a.classList.toggle('active',a.dataset.view===view));render();window.scrollTo({top:0,behavior:'smooth'});}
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
 const {data,error}=await db.from('posts').select('id,author_id,section,category,title,body,content_html,attachments,created_at,published_at,visibility,status').eq('id',id).maybeSingle();
 if(error||!data){box.innerHTML='<div class="empty-state"><h2>这篇文章暂时无法访问</h2><p>文章可能已撤回，或当前账户没有查看权限。</p><button type="button" class="pill-outline" data-view="home">返回首页</button></div>';wireButtons();return;}
 const section=data.section||data.category||'home',sectionName=postSectionName(section),isPrivate=data.status!=='published'||data.visibility!=='public',html=renderPostContent(data);
 box.innerHTML='<header class="feed-header post-detail-header"><button type="button" class="pill-outline" data-view="'+escapeHTML(section)+'">← 返回'+escapeHTML(sectionName)+'</button><p class="post-category">'+escapeHTML(sectionName)+(isPrivate?' · 管理预览':'')+'</p><h1>'+escapeHTML(data.title||'无标题文章')+'</h1><p>Untholion Leen · '+(isPrivate?'尚未公开':'发布于')+' '+dateText((data.published_at||data.created_at||'').slice(0,10))+'</p><button type="button" class="pill-outline" data-share-url="'+escapeHTML(shareEndpoint('post',{id:data.id}))+'" data-share-title="'+escapeHTML(data.title||'UL’s Blog')+'">分享文章</button></header><article class="content-block post-detail-content"><div class="post-body">'+html+'</div></article>';
 typesetPostMath();wireButtons();
}

async function renderSharedMedia(code){const box=$('#timeline');box.innerHTML='<div class="loading-state">正在读取分享资源…</div>';const {data,error}=await db.from('media_assets').select('id,title,public_url,mime_type,file_size,media_kind,share_code,caption').eq('share_code',code).eq('is_public',true).is('deleted_at',null).maybeSingle();if(error||!data){box.innerHTML='<div class="empty-state"><h2>分享资源不存在或已撤回</h2><p>请确认链接是否完整。</p></div>';return;}let preview='';if(data.media_kind==='image')preview='<img class="shared-media-preview" src="'+escapeHTML(data.public_url)+'" alt="'+escapeHTML(data.title)+'">';else if(data.media_kind==='video')preview='<video class="shared-media-preview" controls playsinline preload="metadata" src="'+escapeHTML(data.public_url)+'"></video>';else if(data.media_kind==='audio')preview='<audio controls src="'+escapeHTML(data.public_url)+'"></audio>';else preview='<a class="page-action-button" href="'+escapeHTML(data.public_url)+'" target="_blank" rel="noopener noreferrer" download>下载 / 打开文件</a>';box.innerHTML='<header class="feed-header"><span class="eyebrow">UL’S BLOG · SHARED RESOURCE</span><h1>'+escapeHTML(data.title)+'</h1><p>'+escapeHTML(data.caption||data.mime_type)+' · '+Math.ceil(data.file_size/1024)+' KB</p><div class="page-header-actions"><button class="pill-outline" data-share-url="'+escapeHTML(shareEndpoint('media',{code:data.share_code}))+'" data-share-title="'+escapeHTML(data.title)+'">分享短链接</button><a class="pill-outline" href="'+escapeHTML(data.public_url)+'" target="_blank" rel="noopener noreferrer">打开原文件</a></div></header><section class="content-block shared-media-view">'+preview+'</section>';wireButtons();}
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
     if(!/^https:\/\//i.test(value))node.removeAttribute(attr.name);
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
 try{const u=new URL(url);if(u.protocol!=='https:')return '';u.searchParams.set('download',name||'attachment');return u.href;}catch{return '';}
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
 const safeName=file.name.replace(/[^\w.\-\u4e00-\u9fff]/g,'_').slice(-100)||'file';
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
  if(action==='link'){const url=prompt('请输入 HTTPS 链接：','https://');if(url&&/^https:\/\//i.test(url)){editor.focus();document.execCommand('createLink',false,url);}else if(url)say('链接必须以 HTTPS 开头');return;}
  if(action==='math'){const formula=prompt('输入 LaTeX 公式内容（不需要输入美元符号）：','E=mc^2');if(formula){editor.focus();document.execCommand('insertText',false,'\\('+formula+'\\)');}return;}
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

function postCard(p){
 const slug=p.section||p.category||'home',section=postSectionName(slug);
 const source=postPlainText(p.content_html||p.body||''),excerpt=source.length>260?source.slice(0,260).trim()+'…':source;
 const mediaCount=(Array.isArray(p.attachments)?p.attachments.length:0)+(p.content_html?.match(/<img\\b/gi)||[]).length;
 return '<article class="post post-clickable" data-post-card="'+escapeHTML(p.id)+'"><img class="avatar" src="./assets/ul-mark.svg?v=7" alt="UL"><div class="post-content"><div class="post-meta"><strong>UL’s Blog</strong><small>@untholionleen · '+dateText((p.published_at||p.created_at||'').slice(0,10))+'</small></div><div class="post-category">'+escapeHTML(section)+'</div>'+(p.title?'<h3><a class="post-title-link" href="#post-'+escapeHTML(p.id)+'" data-open-post="'+escapeHTML(p.id)+'">'+escapeHTML(p.title)+'</a></h3>':'')+'<div class="post-excerpt">'+escapeHTML(excerpt||'打开文章查看完整内容。')+'</div>'+(mediaCount?'<small class="post-media-count">含 '+mediaCount+' 个图片或附件</small>':'')+'<div class="post-foot"><button type="button" data-open-post="'+escapeHTML(p.id)+'">阅读全文 →</button><button type="button" data-share="'+escapeHTML(p.id)+'">分享链接</button></div></div></article>';
}

function pageDescendantSlugs(page){
 const slugs=new Set([page.slug]),seen=new Set([page.id]),queue=[page.id];
 while(queue.length){const parentId=queue.shift();sitePages.filter(item=>item.parent_id===parentId&&!item.deleted_at&&item.status!=='archived').forEach(child=>{if(!seen.has(child.id)){seen.add(child.id);slugs.add(child.slug);queue.push(child.id);}});}
 return slugs;
}
function postsForPage(page){const slugs=pageDescendantSlugs(page);return posts.filter(post=>slugs.has(post.section)||slugs.has(post.category));}
function postSectionName(slug){return names[slug]||sitePages.find(page=>page.slug===slug)?.title||slug||'未分类';}
function postSectionOptionsMarkup(selected='education'){
 const rows=new Map([['thoughts','思想'],['education','教育'],['culture','文化'],['affairs','综合事务'],['downloads','下载中心'],['library','图书馆']]);
 const depthOf=page=>{let depth=0,parentId=page.parent_id,guard=0;while(parentId&&guard++<10){const parent=sitePages.find(p=>p.id===parentId);if(!parent)break;depth++;parentId=parent.parent_id;}return depth;};
 sitePages.filter(p=>p.is_public&&p.status==='published'&&!p.deleted_at).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).forEach(p=>rows.set(p.slug,('　'.repeat(depthOf(p))+(depthOf(p)?'└ ':'')+p.title)));
 if(selected&&!rows.has(selected))rows.set(selected,postSectionName(selected)+'（当前文章栏目）');
 return [...rows.entries()].map(([value,label])=>'<option value="'+escapeHTML(value)+'" '+(value===selected?'selected':'')+'>'+escapeHTML(label)+'</option>').join('');
}
function intro(view){const info={education:['教育','保存课程笔记、学习方法、科研训练与成长轨迹。'],culture:['文化','整理阅读、古文、潮汕文化、艺术与创作。'],affairs:['综合事务','管理项目进展、计划安排、生活事务与工作记录。'],library:['图书馆','收纳文献、书籍、资料、链接与个人知识索引。']}[view];return '<header class="feed-header"><h1>'+info[0]+'</h1><p>'+info[1]+'</p></header>';}
async function fetchPosts(){
 if(!db){posts=[];return posts;}
 const columns='id,author_id,section,category,title,body,content_html,attachments,cover_url,created_at,published_at,visibility,status';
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
  '<article class="award-card">'+(a.image_path&&/^https:\/\//i.test(a.image_path)?'<div class="award-image-guard" aria-label="证书图片受保护展示"><img src="'+escapeHTML(a.image_path)+'" alt="'+escapeHTML(a.title)+'" draggable="false" loading="lazy"><span class="award-watermark" aria-hidden="true">UL’s Blog · Untholion Leen</span></div>':'')+
  '<b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+(a.awarded_on?' · '+dateText(a.awarded_on):'')+'</small>'+(a.description?'<p>'+escapeHTML(a.description)+'</p>':'')+'</article>'
 ).join('');
 const sections=[['教育','课程学习、科研训练与竞赛规划','education'],['文化','潮汕文化、阅读与创作','culture'],['综合事务','个人发展、项目与综合服务','affairs'],['下载中心','办公软件、科研工具与授权资源','downloads'],['图书馆','文献、知识数据库与个人资料','library']];
 sitePages.filter(p=>p.is_public&&p.show_in_nav&&!p.parent_id).forEach(p=>sections.push([p.title,p.summary||'更多内容',p.slug]));
 const timeline=education.map(x=>'<div class="timeline-item"><time>'+escapeHTML(x.period||'')+'</time><b>'+escapeHTML(x.school||'')+'</b><span>'+escapeHTML(x.detail||'')+'</span></div>').join('');
 const sitemap=sections.map(s=>'<a href="#'+escapeHTML(s[2])+'" data-view="'+escapeHTML(s[2])+'"><b>'+escapeHTML(s[0])+'</b><small>'+escapeHTML(s[1])+'</small></a>').join('');
 const recent=posts.slice(0,8).map(postCard).join('');
 const profile='<section class="home-profile"><div class="home-profile-copy"><h1>'+escapeHTML(homeProfile.name||'吴兆宇')+'</h1><h2>'+escapeHTML(homeProfile.englishName||'Untholion Leen')+'</h2><p class="home-motto">“'+escapeHTML(homeProfile.motto||'')+'”</p><p>'+escapeHTML(homeProfile.intro||'')+'</p><p class="muted">'+escapeHTML(homeProfile.bio||'')+'</p></div>'+(homePhotoUrl?'<div class="home-profile-photo" aria-label="首页家庭合照"><img src="'+escapeHTML(homePhotoUrl)+'" alt="首页家庭合照"></div>':'<div class="home-profile-photo" aria-label="首页合照位置"><div class="photo-placeholder"><span>HOME · FAMILY</span><b>家庭影像</b></div></div>')+'</section>';
 const left='<div class="home-main-stack"><section class="content-block"><div class="section-heading"><div><span class="eyebrow">PERSONAL JOURNEY</span><h2>个人经历</h2></div></div><div class="home-education">'+timeline+'</div><p class="home-motto-line">'+escapeHTML(homeProfile.quote||'')+'</p></section>'+
 '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉与成长</h2></div></div><div class="awards-gallery">'+(awards||'<p class="muted">暂无公开荣誉记录。</p>')+'</div></section>'+
 '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期 · 倒计时</h2></div><span class="muted">动态更新</span></div><div class="countdown-grid">'+(dates||'<p class="muted">暂无公开日期。</p>')+'</div></section>'+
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

async function render(){const timeline=$('#timeline');if(!db){timeline.innerHTML=currentView==='home'?homeMarkup():'<div class="empty-state"><h2>此页面暂时无法连接</h2><p>主页仍可浏览；账户、发布和实时数据服务暂不可用。</p></div>';return}
if(currentView.startsWith('media-')){await renderSharedMedia(currentView.slice(6));}
else if(currentView.startsWith('post-')){await renderSharedPost(currentView.slice(5));}
else if(currentView==='home'){timeline.innerHTML=homeMarkup();}
else if(currentView==='downloads'){timeline.innerHTML=downloadsMarkup();}
else if(currentView==='oa'){if(!currentUser||!['owner','admin'].includes(currentRole)){timeline.innerHTML='<div class="empty-state"><h2>管理后台</h2><p>此区域仅对站点所有者和获授权管理员开放。</p><button class="pill-white" id="oa-login">登录 / 注册</button></div>';return}timeline.innerHTML='<header class="feed-header"><h1>管理后台</h1><p>所有修改均通过表单完成，不需要编辑代码。</p></header>'+
'<section class="content-block"><h2>首页个人资料</h2><p>修改首页姓名、介绍、个人格言和教育经历。</p>'+profileAdminMarkup()+'</section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HOMEPAGE MEDIA</span><h2>首页照片管理</h2></div></div><div class="oa-photo-preview" id="home-photo-preview"><span>尚未上传首页照片</span></div><label class="upload-control">选择首页合照<input id="home-photo-upload" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="form-note">JPG / PNG / WebP，最大 5 MB。上传到公开空间后，所有访客都可看到。</p></section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期与倒计时</h2></div><button class="pill-outline" id="date-add">新增日期</button></div><div id="date-admin-list">'+dateAdminListMarkup()+'</div>'+dateEditorMarkup()+'</section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉证书与成长记录</h2></div><button class="pill-outline" id="award-add">新增荣誉</button></div><div id="award-admin-list">'+awardAdminListMarkup()+'</div>'+awardEditorMarkup()+'</section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">SOCIAL PROFILES</span><h2>社交平台管理</h2></div><button class="pill-outline" id="social-add">添加账号</button></div><div id="social-admin-list">'+socialAdminListMarkup()+'</div><form id="social-form" class="social-editor hidden"><input type="hidden" id="social-index"><label>平台<select id="social-platform"><option value="github">GitHub</option><option value="telegram">Telegram</option><option value="wechat">WeChat</option><option value="weibo">Weibo</option><option value="douyin">抖音 / TikTok</option><option value="bilibili">Bilibili</option><option value="xiaohongshu">小红书</option></select></label><label>显示名称<input id="social-name" required maxlength="40" placeholder="例如：GitHub · Untholionleen"></label><label>主页链接 / 联系地址<input id="social-url" required maxlength="500" placeholder="https://…"></label><label>图标图片地址（可留空）<input id="social-icon" maxlength="500" placeholder="https://…/icon.png"></label><label>或上传平台图标<input id="social-icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/avif"></label><label>排序数字<input id="social-order" type="number" value="10" min="0" max="999"></label><label class="inline-check"><input id="social-public" type="checkbox" checked> 在首页公开展示</label><div class="form-actions"><button class="pill-white" type="submit">保存账号</button><button class="pill-outline" type="button" id="social-cancel">取消</button></div></form></section>'+
'<section class="content-block"><h2>网站结构与分页管理</h2><p>新增栏目、嵌套子页面、内部页面、外部链接和内容区块；公开后自动出现在导航与网站地图。</p>'+pageAdminMarkup()+'</section>'+'<section class="content-block"><h2>站点品牌设置</h2>'+brandAdminMarkup()+'</section>'+'<section class="content-block"><h2>媒体资源库</h2><p>上传图片、视频、音频、PDF、压缩包等文件，生成可嵌入页面的 HTTPS 地址。</p>'+mediaAdminMarkup()+'</section>'+'<section class="content-block"><h2>文章与发布内容管理</h2><p>集中查看已发布文章和草稿，可编辑正文、调整栏目、切换公开状态、撤回或删除。</p>'+postAdminMarkup()+'</section>'+'<section class="content-block"><h2>内容与账户</h2><button class="pill-white" id="oa-compose">新建记录</button> <button class="pill-outline" id="oa-security">账户安全</button> <button class="pill-outline" id="oa-invite">邀请成员</button></section>';}
else if(sitePages.some(p=>p.slug===currentView&&p.is_public)){const page=sitePages.find(p=>p.slug===currentView&&p.is_public);currentPage=page;timeline.innerHTML=pageMarkup(page);}
else{const page=sitePages.find(p=>p.slug===currentView&&p.is_public&&p.status==='published'&&!p.deleted_at);const list=page?postsForPage(page):posts.filter(p=>p.section===currentView||p.category===currentView);timeline.innerHTML=page?pageMarkup(page):intro(currentView)+(list.length?list.map(postCard).join(''):'<div class="empty-state"><img class="empty-mark" src="./assets/ul-mark.svg?v=7" alt="UL"><h2>这里还没有公开记录。</h2><p>登录后可以在这个板块发布第一条内容。</p></div>');}
wireButtons();}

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
function awardEditorMarkup(){return '<form id="award-form" class="social-editor hidden"><input type="hidden" id="award-id"><label>荣誉或证书名称<input id="award-title" required maxlength="160"></label><label>颁发单位<input id="award-issuer" maxlength="160"></label><label>获得日期<input id="award-date" type="date"></label><label>图片网址（可选）<input id="award-image" maxlength="600" placeholder="https://…"></label><label>或直接上传证书图片<input id="award-image-file" type="file" accept="image/jpeg,image/png,image/webp" ></label><div id="award-image-preview" class="oa-image-preview">尚未选择证书图片</div><label>说明<textarea id="award-description" rows="3" maxlength="1000"></textarea></label><label class="inline-check"><input id="award-public" type="checkbox" checked> 首页公开展示</label><div class="form-actions"><button class="pill-white" type="submit">保存荣誉</button><button class="pill-outline" type="button" id="award-cancel">取消</button></div><p class="form-note">公开荣誉图片会放入公开媒体空间；不公开的荣誉图片放入私有证书空间。</p></form>';}
function pageMarkup(p){
 const blocks=Array.isArray(p.blocks)?p.blocks:[];
 const children=sitePages.filter(x=>x.parent_id===p.id&&x.is_public&&x.status==='published'&&!x.deleted_at).sort((x,y)=>(x.sort_order||0)-(y.sort_order||0));
 const childMarkup=children.length?'<section class="content-block"><h2>下设页面</h2><div class="section-links">'+children.map(x=>'<a href="#'+escapeHTML(x.slug)+'" data-view="'+escapeHTML(x.slug)+'"><b>'+escapeHTML(x.title)+'</b><small>'+escapeHTML(x.summary||'打开分页')+'</small></a>').join('')+'</div></section>':'';
 const body=blocks.map(block=>{
  const text=escapeHTML(block.text||''),url=/^https:\/\//i.test(block.url||'')?escapeHTML(block.url):'';
  if(block.type==='heading')return '<h2 class="page-block-heading">'+text+'</h2>';
  if(block.type==='quote')return '<blockquote class="page-quote">'+text.replace(/\n/g,'<br>')+'</blockquote>';
  if(block.type==='image'&&url)return '<figure class="page-media"><img loading="lazy" src="'+url+'" alt="'+escapeHTML(block.caption||'')+'"><figcaption>'+escapeHTML(block.caption||'')+'</figcaption></figure>';
  if(block.type==='gallery'&&Array.isArray(block.urls))return '<div class="page-gallery">'+block.urls.filter(x=>/^https:\/\//i.test(x)).map(x=>'<img loading="lazy" src="'+escapeHTML(x)+'" alt="'+escapeHTML(block.caption||'')+'">').join('')+'</div>';
  if(block.type==='video'&&url)return '<figure class="page-media"><video controls preload="metadata" playsinline src="'+url+'"></video><figcaption>'+escapeHTML(block.caption||'')+'</figcaption></figure>';
  if(block.type==='audio'&&url)return '<figure class="page-media"><audio controls preload="metadata" src="'+url+'"></audio><figcaption>'+escapeHTML(block.caption||'')+'</figcaption></figure>';
  if(block.type==='link'&&url)return '<p><a class="page-link" href="'+url+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(block.label||'打开链接')+'</a></p>';
  if(block.type==='button'&&url)return '<p><a class="page-action-button" href="'+url+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(block.label||'打开网页')+'</a></p>';
  if(block.type==='download'&&url)return '<p class="page-download"><a class="page-action-button" href="'+url+'" target="_blank" rel="noopener noreferrer" download>'+escapeHTML(block.label||'下载文件')+'</a></p>';
  if(block.type==='card'&&url)return '<a class="page-resource-card" href="'+url+'" target="_blank" rel="noopener noreferrer">'+(block.image&&/^https:\/\//i.test(block.image)?'<img src="'+escapeHTML(block.image)+'" alt="">':'')+'<span><b>'+escapeHTML(block.title||block.label||'资源入口')+'</b><small>'+escapeHTML(block.text||'打开资源详情')+'</small></span></a>';
  if(block.type==='divider')return '<hr class="page-divider">';
  return '<p class="page-paragraph">'+text.replace(/\n/g,'<br>')+'</p>';
 }).join('');
 const path=shareEndpoint('page',{slug:p.slug});
  const sectionPosts=postsForPage(p);
  const postFeed=sectionPosts.length?'<section class="content-block page-post-feed"><div class="section-heading"><div><span class="eyebrow">LATEST ARTICLES</span><h2>栏目文章</h2></div><span class="muted">'+sectionPosts.length+' 篇公开文章</span></div>'+sectionPosts.map(postCard).join('')+'</section>':'';
 return '<header class="feed-header"><h1>'+escapeHTML(p.title)+'</h1><p>'+escapeHTML(p.summary||'')+'</p><div class="page-header-actions"><button type="button" class="pill-outline" data-share-url="'+escapeHTML(path)+'" data-share-title="'+escapeHTML(p.title)+'">分享此页面</button></div></header><article class="content-block page-content">'+(p.cover_url&&/^https:\/\//i.test(p.cover_url)?'<img class="page-cover" src="'+escapeHTML(p.cover_url)+'" alt="">':'')+(body||'<p class="muted">此页面暂时没有发布内容。</p>')+'</article>'+childMarkup+postFeed;
}
function renderPageAdminList(){
 const list=$('#page-admin-list');if(!list)return;
 const query=($('#page-search')?.value||'').trim().toLowerCase();
 const filtered=sitePages.filter(p=>!query||(p.title+' '+p.slug+' '+(p.summary||'')).toLowerCase().includes(query));
 const size=pageListSize==='all'?Math.max(filtered.length,1):Number(pageListSize)||5;
 const total=Math.max(1,Math.ceil(filtered.length/size));pageListPage=Math.min(Math.max(1,pageListPage),total);
 const start=(pageListPage-1)*size,rows=filtered.slice(start,start+size);
 list.innerHTML=rows.map(p=>'<article class="page-admin-card"><div class="page-admin-main"><span class="page-admin-kind">'+({page:'内容页',collection:'栏目',link:'外部链接'}[p.page_type]||'页面')+'</span><b>'+escapeHTML(p.title)+'</b><small>/'+escapeHTML(p.slug)+(p.parent_id?' · 子页面':' · 顶级栏目')+'</small><span class="page-admin-status '+(p.is_public?'is-published':'is-draft')+'">'+(p.is_public?'已公开':'草稿')+'</span></div><div class="social-row-actions"><button type="button" data-page-open="'+p.id+'">打开</button><button type="button" data-page-edit="'+p.id+'">编辑</button><button type="button" data-page-delete="'+p.id+'">移入回收站</button></div></article>').join('')||'<p class="muted">没有找到页面。您可以点击“新增栏目 / 分页”创建第一项。</p>';
 const info=$('#page-page-info');if(info)info.textContent=filtered.length?('第 '+pageListPage+' / '+total+' 页 · 共 '+filtered.length+' 项'):'共 0 项';
 const pager=$('#page-page-numbers');if(pager)pager.innerHTML=total<=1?'':'<button type="button" data-page-turn="'+Math.max(1,pageListPage-1)+'" '+(pageListPage===1?'disabled':'')+'>上一页</button>'+Array.from({length:total},(_,i)=>i+1).filter(n=>n===1||n===total||Math.abs(n-pageListPage)<=2).map((n,i,arr)=>'<button type="button" data-page-turn="'+n+'" class="'+(n===pageListPage?'selected':'')+'">'+n+'</button>').join('')+'<button type="button" data-page-turn="'+Math.min(total,pageListPage+1)+'" '+(pageListPage===total?'disabled':'')+'>下一页</button>';
 list.querySelectorAll('[data-page-edit]').forEach(btn=>btn.onclick=()=>editPage(btn.dataset.pageEdit));
 list.querySelectorAll('[data-page-open]').forEach(btn=>btn.onclick=()=>{const p=sitePages.find(x=>x.id===btn.dataset.pageOpen);if(p?.is_public)setView(p.slug);else say('这是草稿页面，公开后才能预览。');});
 list.querySelectorAll('[data-page-delete]').forEach(btn=>btn.onclick=async()=>{
  const p=sitePages.find(x=>x.id===btn.dataset.pageDelete);if(!p||!confirm('将「'+p.title+'」移入回收站？不会立即删除数据库记录。'))return;
  try{const {error}=await db.from('site_pages').update({deleted_at:new Date().toISOString(),is_public:false,show_in_nav:false,status:'archived',updated_by:currentUser.id,updated_at:new Date().toISOString()}).eq('id',p.id);if(error)throw error;say('页面已移入回收站');await loadSideData();renderPageAdminList();await render();}catch(error){say('操作失败：'+error.message);}
 });
 pager?.querySelectorAll('[data-page-turn]').forEach(btn=>btn.onclick=()=>{pageListPage=Number(btn.dataset.pageTurn)||1;renderPageAdminList();});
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
 if(['image','video','audio'].includes(type))fields+='<label>媒体 HTTPS 地址<input data-field="url" type="url" value="'+escapeHTML(block.url||'')+'" placeholder="上传后自动填写，也可以粘贴 HTTPS 地址"></label><label>或直接上传文件<input data-block-file type="file" accept="'+(type==='image'?'image/jpeg,image/png,image/webp,image/gif':type==='video'?'video/mp4,video/webm':'audio/mpeg,audio/mp4,audio/ogg')+'"></label><label>说明文字<input data-field="caption" maxlength="300" value="'+escapeHTML(block.caption||'')+'"></label>';
 if(type==='gallery')fields+='<label>图片地址（每行一个 HTTPS 地址）<textarea data-field="urls" rows="4" placeholder="上传多张图片或逐行粘贴地址">'+escapeHTML((block.urls||[]).join('\n'))+'</textarea></label><label>图片说明<input data-field="caption" maxlength="300" value="'+escapeHTML(block.caption||'')+'"></label><label>批量上传图片<input data-gallery-files type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple></label>';
 if(type==='download')fields+='<label>或直接上传下载文件<input data-block-file type="file" accept="application/pdf,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.ms-excel,application/vnd.ms-powerpoint,text/plain,text/csv"></label>';
 if(['link','download','button'].includes(type))fields+='<label>显示文字<input data-field="label" maxlength="160" value="'+escapeHTML(block.label||'')+'"></label><label>目标地址（HTTPS）<input data-field="url" type="url" value="'+escapeHTML(block.url||'')+'" placeholder="https://…"></label>';
 if(type==='card')fields+='<label>卡片标题<input data-field="title" maxlength="160" value="'+escapeHTML(block.title||'')+'"></label><label>卡片说明<textarea data-field="text" rows="2" maxlength="600">'+escapeHTML(block.text||'')+'</textarea></label><label>跳转地址（HTTPS）<input data-field="url" type="url" value="'+escapeHTML(block.url||'')+'" placeholder="https://…"></label><label>卡片图片地址（可选）<input data-field="image" type="url" value="'+escapeHTML(block.image||'')+'" placeholder="https://…"></label>';
 if(type==='divider')fields='<p class="form-note">用于在页面中插入一条视觉分隔线。</p>';
 return '<article class="page-block-row" data-block-row data-block-type="'+type+'"><div class="page-block-row-head"><b>'+index+'. '+label+'</b><button type="button" data-block-remove>移除区块</button></div><div class="page-block-fields">'+fields+'</div></article>';
}
function pageBlockEditorMarkup(){return '<div id="page-block-editor" class="page-block-editor">'+pageEditorBlocks.map((block,i)=>pageBlockRowMarkup(block,i+1)).join('')+'</div><div class="page-block-add-row"><select id="page-block-new-type"><option value="text">正文段落</option><option value="heading">标题</option><option value="quote">引用</option><option value="image">单张图片</option><option value="gallery">图片组</option><option value="video">视频</option><option value="audio">音频</option><option value="link">文字链接</option><option value="button">按钮链接</option><option value="card">资源卡片</option><option value="download">下载文件</option><option value="divider">分隔线</option></select><button type="button" class="pill-outline" id="page-block-add">添加内容区块</button></div>';}
function pageSlugPrefix(parentId){
 let node=sitePages.find(p=>p.id===parentId),guard=0;
 while(node?.parent_id&&guard++<12){const parent=sitePages.find(p=>p.id===node.parent_id);if(!parent)break;node=parent;}
 const rootSlug=node?.slug||'';
 return ({education:'edu',culture:'culture',affairs:'affairs',downloads:'download',library:'library',thoughts:'thoughts'})[rootSlug]||'page';
}
function nextPageSlug(parentId){
 const prefix=pageSlugPrefix(parentId),marker=prefix+'-';
 let max=0;
 sitePages.forEach(p=>{const slug=String(p.slug||'');if(slug.startsWith(marker)){const n=Number(slug.slice(marker.length));if(Number.isInteger(n))max=Math.max(max,n);}});
 return prefix+'-'+String(max+1).padStart(2,'0');
}
function nextPageSortOrder(parentId){
 const siblings=sitePages.filter(p=>(p.parent_id||null)===(parentId||null)&&!p.deleted_at);
 const max=siblings.reduce((n,p)=>Math.max(n,Number(p.sort_order)||0),parentId?90:-10);
 return max+10;
}
const parentOptions=sitePages.filter(p=>!p.deleted_at).map(p=>'<option value="'+p.id+'">'+escapeHTML(p.title)+' /'+escapeHTML(p.slug)+'</option>').join('');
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
   <label>系统自动编号（根据父级栏目分配，无需手动记号）<input id="page-slug" pattern="[a-z0-9][a-z0-9-]{1,79}" maxlength="80" required readonly placeholder="选择父级栏目后自动生成"></label><p class="form-note">例如：下载中心下的分页会自动编号为 download-69、download-70……；修改已有页面时保留原编号，避免旧链接失效。</p>
   <label>父级页面<select id="page-parent"><option value="">顶级栏目</option>${parentOptions}</select></label>
   <label>页面类型<select id="page-type"><option value="collection">栏目 / 目录页</option><option value="page">内容页</option><option value="link">外部链接直达页</option></select></label>
   <label>页面简介<input id="page-summary" maxlength="500"></label><label>导航图标 HTTPS 地址（可选）<input id="page-icon" type="url" placeholder="可以留空，系统会使用栏目首字"></label><label>或上传导航图标<input id="page-icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
   <label>外部链接（HTTPS）<input id="page-url" type="url" placeholder="https://"></label>
   <label>封面图地址（HTTPS，可选）<input id="page-cover" type="url" placeholder="上传后粘贴媒体库链接"></label>
   <label>或上传封面图<input id="page-cover-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label>
   <div class="form-note">页面内容使用下方区块搭建器。不执行自定义 HTML/JavaScript，避免内容注入。</div>
   <div id="page-blocks-host">${pageBlockEditorMarkup()}</div>
   <div class="form-actions"><label class="inline-check"><input id="page-nav" type="checkbox" checked> 显示在主导航</label><label class="inline-check"><input id="page-public" type="checkbox"> 保存并公开发布</label></div>
   <div class="form-actions"><button class="pill-white" type="submit">保存页面</button><button class="pill-outline" type="button" id="page-cancel">取消</button></div>
  </form>
  <details class="page-trash-panel"><summary>回收站 · ${trashedPages.length} 项</summary><div id="page-trash-list"></div></details>
  <button class="pill-white" type="button" id="page-add">新增栏目 / 分页</button>
 </div>`;
}
function editPage(id){
 const p=sitePages.find(x=>x.id===id);if(!p)return;
 const form=$('#page-form');form.reset();$('#page-id').value=p.id;$('#page-title-input').value=p.title;$('#page-slug').value=p.slug;$('#page-slug').readOnly=true;
 $('#page-parent').value=p.parent_id||'';$('#page-type').value=p.page_type;$('#page-summary').value=p.summary||'';
 $('#page-url').value=p.external_url||'';$('#page-cover').value=p.cover_url||'';$('#page-icon').value=p.icon_url||'';$('#page-order')?.remove();
 $('#page-nav').checked=!!p.show_in_nav;$('#page-public').checked=!!p.is_public;
 pageEditorBlocks=Array.isArray(p.blocks)?JSON.parse(JSON.stringify(p.blocks)):[];
 $('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');form.scrollIntoView({behavior:'smooth',block:'start'});wirePageBlockEditor();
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
function wireSitePageManager(){
 const form=$('#page-form');if(!form)return;
 const search=$('#page-search'),size=$('#page-page-size');
 if(search)search.oninput=()=>{pageListPage=1;renderPageAdminList();};
 if(size)size.onchange=()=>{pageListSize=size.value;pageListPage=1;renderPageAdminList();};
 $('#page-add').onclick=()=>{form.reset();$('#page-id').value='';$('#page-cover').value='';$('#page-icon').value='';$('#page-public').checked=false;$('#page-slug').readOnly=true;$('#page-slug').value=nextPageSlug($('#page-parent').value||null);pageEditorBlocks=[];$('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');wirePageBlockEditor();form.scrollIntoView({behavior:'smooth',block:'start'});};$('#page-parent').onchange=()=>{if(!$('#page-id').value)$('#page-slug').value=nextPageSlug($('#page-parent').value||null);};
 $('#page-cancel').onclick=()=>form.classList.add('hidden');
 $('#page-icon-file').onchange=async()=>{
  const file=$('#page-icon-file').files?.[0];if(!file)return;
  if(file.size>2*1024*1024){say('导航图标最大 2 MB');$('#page-icon-file').value='';return;}
  try{$('#page-icon').value=await uploadPageMedia(file,'icons');say('导航图标已上传');}catch(error){say('图标上传失败：'+error.message);}finally{$('#page-icon-file').value='';}
 };
 $('#page-cover-file').onchange=async()=>{
  const file=$('#page-cover-file').files?.[0];if(!file)return;
  try{$('#page-cover').value=await uploadPageMedia(file,'covers');say('封面图已上传');}catch(error){say('封面上传失败：'+error.message);}finally{$('#page-cover-file').value='';}
 };
 wirePageBlockEditor();renderPageAdminList();renderPageTrash();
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
    if(urls.some(url=>!/^https:\/\//i.test(url)))throw new Error('媒体及跳转地址必须使用 HTTPS');
    if((block.text||'').length>12000)throw new Error('单个正文区块不能超过 12000 字符');
   }
   const isPublic=$('#page-public').checked;
   const value={title:$('#page-title-input').value.trim(),slug,parent_id:parent,page_type:$('#page-type').value,summary:$('#page-summary').value.trim(),external_url:$('#page-url').value.trim()||null,icon_url:$('#page-icon').value.trim()||null,cover_url:$('#page-cover').value.trim()||null,blocks,sort_order:id?(sitePages.find(p=>p.id===id)?.sort_order||100):nextPageSortOrder(parent),show_in_nav:$('#page-nav').checked,is_public:isPublic,status:isPublic?'published':'draft',updated_by:currentUser.id,updated_at:new Date().toISOString()};
   if(value.page_type==='link'&&!/^https:\/\//i.test(value.external_url||''))throw new Error('外部链接类型必须填写 HTTPS 地址');
   if(value.page_type!=='link')value.external_url=null;
   if(id){
    const old=sitePages.find(p=>p.id===id);
    if(old){const {data:versions}=await db.from('site_page_revisions').select('version_no').eq('page_id',id).order('version_no',{ascending:false}).limit(1);const version=(versions?.[0]?.version_no||0)+1;const snapshot={title:old.title,slug:old.slug,parent_id:old.parent_id,summary:old.summary,page_type:old.page_type,external_url:old.external_url,cover_url:old.cover_url,blocks:old.blocks,sort_order:old.sort_order,show_in_nav:old.show_in_nav,is_public:old.is_public,status:old.status};const rev=await db.from('site_page_revisions').insert({page_id:id,page_slug:old.slug,version_no:version,snapshot,note:'自动保存修改前版本',actor_id:currentUser.id});if(rev.error)console.warn('Page revision was not saved:',rev.error);}
   }
   const result=id?await db.from('site_pages').update(value).eq('id',id).select('id').single():await db.from('site_pages').insert({...value,created_by:currentUser.id}).select('id').single();
   if(result.error)throw result.error;if(!result.data)throw new Error('数据库没有返回页面保存结果');
   say(isPublic?'页面已发布并同步到网站':'页面草稿已保存');
   form.classList.add('hidden');await loadSideData();renderPageAdminList();await render();
  }catch(error){say('保存失败：'+error.message);}
 };
 renderPageAdminList();
}function brandAdminMarkup(){return '<form id="brand-form" class="social-editor"><label>网站名称<input id="brand-name" maxlength="80" value="'+escapeHTML(siteBrand.name||'UL’s Blog')+'"></label><label>网站简介 / 分享摘要<input id="brand-description" maxlength="240" value="'+escapeHTML(siteBrand.description||'个人综合数字门户，记录学习、文化、项目与知识资源。')+'"></label><label>Logo 图片 HTTPS 地址<input id="brand-logo-url" type="url" value="'+escapeHTML(siteBrand.logoUrl||'')+'" placeholder="留空使用默认 UL 标志"></label><label>或上传 Logo 图片<input id="brand-logo-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label>启动动画放大倍率<select id="brand-splash-scale"><option value="1.5">150%</option><option value="2">200%</option><option value="2.5">250%</option><option value="3">300%</option></select></label><label>启动动画总时长<select id="brand-splash-duration"><option value="1.5">1.5 秒</option><option value="2">2 秒（停留约 1 秒 + 放大约 1 秒）</option><option value="2.5">2.5 秒</option><option value="3">3 秒</option></select></label><div class="form-actions"><button class="pill-white" type="submit">保存品牌设置</button></div><p class="form-note">Logo、网页标题、分享摘要与启动动画均通过安全的固定参数配置，不允许注入任意 CSS / JavaScript。</p></form>';}function mediaAdminMarkup(){return '<form id="media-upload-form" class="social-editor"><label>资源名称<input id="media-title" maxlength="160" required placeholder="例如：项目封面图"></label><label>资源说明（可选）<textarea id="media-caption" rows="2" maxlength="500" placeholder="简单介绍文件内容、版本或来源"></textarea></label><label>选择文件<input id="media-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/mp4,audio/ogg,application/pdf,application/zip,application/x-zip-compressed"></label><label class="inline-check"><input id="media-public" type="checkbox" checked> 生成公开分享链接</label><div class="form-actions"><button class="pill-white" type="submit">上传并生成链接</button></div></form><div id="media-admin-list"></div>';}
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
   const next={...siteBrand,name:$('#brand-name').value.trim()||'UL’s Blog',description:$('#brand-description').value.trim(),logoUrl:$('#brand-logo-url').value.trim(),splashScale:Number($('#brand-splash-scale').value)||2,splashDuration:Number($('#brand-splash-duration').value)||2};
   const file=$('#brand-logo-file').files?.[0];
   if(file){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024)throw new Error('Logo 仅支持 PNG/JPG/WebP，最大 2 MB');
    const ext=file.type.split('/')[1].replace('jpeg','jpg'),path=currentUser.id+'/brand/logo-'+Date.now()+'.'+ext;
    const {error}=await db.storage.from('site-media').upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;
    next.logoUrl=db.storage.from('site-media').getPublicUrl(path).data.publicUrl;
   }
   const {error}=await db.from('site_settings').upsert({key:'site_brand',value:next,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;
   siteBrand=next;document.title=siteBrand.name;document.querySelector('meta[name="description"]')?.setAttribute('content',siteBrand.description);
   document.querySelector('meta[property="og:title"]')?.setAttribute('content',siteBrand.name);
   document.querySelector('meta[property="og:description"]')?.setAttribute('content',siteBrand.description);
   document.querySelectorAll('.brand-mark,.splash-mark,.empty-mark').forEach(img=>img.src=siteBrand.logoUrl||'./assets/ul-mark.svg?v=7');
   document.documentElement.style.setProperty('--splash-scale',String(siteBrand.splashScale));
   document.documentElement.style.setProperty('--splash-duration',siteBrand.splashDuration+'s');
   say('品牌设置已保存');await loadSideData();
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
  const previewAward=async(url)=>{const box=$('#award-image-preview');if(!box)return;if(url&&/^https:\/\//i.test(url))box.innerHTML='<img src="'+escapeHTML(url)+'" alt="证书预览">';else box.textContent=url?'私有证书已保存（仅管理员可访问）':'尚未选择证书图片';};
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
    if(imagePath&&!/^https:\/\//i.test(imagePath)&&!imagePath.startsWith('storage:certificates/'))throw new Error('图片请使用 HTTPS 地址或通过本地上传按钮添加。');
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
async function saveSocialLinks(){const {error}=await db.from('site_settings').upsert({key:'social_links',value:socialLinks,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;await loadSideData();say('社交账号已保存');render();}
function wireSocialManager(){const form=$('#social-form');if(!form)return;const iconFile=$('#social-icon-file');if(iconFile)iconFile.onchange=async()=>{const file=iconFile.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以上传图标。');return;}if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)){say('图标须为 PNG、JPG、WebP 或 SVG，且不超过 2 MB。');iconFile.value='';return;}try{const ext=file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'')||'png';const path=currentUser.id+'/social/'+Date.now()+'.'+ext;const {error}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(error)throw error;$('#social-icon').value=db.storage.from('banners').getPublicUrl(path).data.publicUrl;say('平台图标已上传');}catch(err){say('图标上传失败：'+err.message);}finally{iconFile.value='';}};$('#social-add').onclick=()=>{form.classList.remove('hidden');$('#social-index').value='';$('#social-platform').value='github';$('#social-name').value='';$('#social-url').value='';$('#social-icon').value='';$('#social-order').value='10';$('#social-public').checked=true;};$('#social-cancel').onclick=()=>form.classList.add('hidden');document.querySelectorAll('[data-social-edit]').forEach(b=>b.onclick=()=>{const x=socialLinks[Number(b.dataset.socialEdit)];if(!x)return;form.classList.remove('hidden');$('#social-index').value=b.dataset.socialEdit;$('#social-platform').value=x.platform||'github';$('#social-name').value=x.name||'';$('#social-url').value=x.url||'';$('#social-icon').value=x.icon_url||'';$('#social-order').value=x.sort_order??10;$('#social-public').checked=x.is_public!==false;});document.querySelectorAll('[data-social-delete]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.socialDelete);if(!Number.isInteger(i)||!socialLinks[i])return;if(!confirm('确定删除这个社交账号吗？'))return;socialLinks.splice(i,1);try{await saveSocialLinks();}catch(e){say('保存失败：'+e.message);}});form.onsubmit=async e=>{e.preventDefault();const i=$('#social-index').value;const item={platform:$('#social-platform').value,name:$('#social-name').value.trim(),url:$('#social-url').value.trim(),icon_url:$('#social-icon').value.trim(),sort_order:Number($('#social-order').value)||0,is_public:$('#social-public').checked};try{const target=new URL(item.url);if(target.protocol!=='https:')throw new Error('社交主页链接必须使用 HTTPS 地址。');if(item.icon_url&&new URL(item.icon_url).protocol!=='https:')throw new Error('图标图片地址必须使用 HTTPS 地址。');if(i==='')socialLinks.push(item);else socialLinks[Number(i)]=item;await saveSocialLinks();}catch(err){say('保存失败：'+err.message);}};}
function wireButtons(){document.querySelectorAll('[data-view]').forEach(a=>a.onclick=e=>{e.preventDefault();setView(a.dataset.view)});document.querySelectorAll('[data-open-post]').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();setView('post-'+a.dataset.openPost);});document.querySelectorAll('[data-post-card]').forEach(card=>card.onclick=e=>{if(e.target.closest('a,button,input,textarea'))return;setView('post-'+card.dataset.postCard);});document.querySelectorAll('[data-share]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const post=posts.find(x=>x.id===b.dataset.share);await shareLink(post?.title||'UL’s Blog',shareEndpoint('post',{id:b.dataset.share}));});document.querySelectorAll('[data-share-url]').forEach(b=>b.onclick=()=>shareLink(b.dataset.shareTitle||siteBrand.name,b.dataset.shareUrl));$('#home-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-compose')?.addEventListener('click',()=>open('#compose-dialog'));$('#oa-security')?.addEventListener('click',()=>open('#settings-dialog'));$('#oa-invite')?.addEventListener('click',()=>open('#invite-dialog'));if($('#share-site'))$('#share-site').onclick=()=>shareLink(siteBrand.name,CONFIG.siteUrl+'#home');wireHomepageManager();wireSitePageManager();wireBrandManager();wireMediaManager();wirePostManager();const preview=$('#home-photo-preview');if(preview)preview.innerHTML=homePhotoUrl?'<img src="'+escapeHTML(homePhotoUrl)+'" alt="当前首页照片">':'<span>尚未上传首页照片</span>';const photoInput=$('#home-photo-upload');if(photoInput)photoInput.onchange=async()=>{const file=photoInput.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以管理首页照片。');return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){say('请选择 JPG、PNG 或 WebP 图片，且不超过 5 MB。');photoInput.value='';return;}try{const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];const path=currentUser.id+'/homepage/family-'+Date.now()+'.'+ext;const {error:uploadError}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(uploadError)throw uploadError;const {data:urlData}=db.storage.from('banners').getPublicUrl(path);const {error:saveError}=await db.from('site_settings').upsert({key:'home_photo_url',value:urlData.publicUrl,updated_at:new Date().toISOString()},{onConflict:'key'});if(saveError)throw saveError;homePhotoUrl=urlData.publicUrl;say('首页照片已更新并公开展示');await render();}catch(err){say('照片上传失败：'+err.message);}finally{photoInput.value='';}};wireSocialManager();}
async function loadSideData(){
 if(!db)return;
 const timed=()=>AbortSignal.timeout(6500);
 const read=async(query,label)=>{try{const {data,error}=await query.abortSignal(timed());if(error)throw error;return data;}catch(error){console.warn('UL Blog '+label+' unavailable:',error);return null;}};
 const [photo,social,allPages,brand,profile,dates,awards]=await Promise.all([
  read(db.from('site_settings').select('value').eq('key','home_photo_url').maybeSingle(),'homepage photo'),
  read(db.from('site_settings').select('value').eq('key','social_links').maybeSingle(),'social links'),
  read(db.from('site_pages').select('id,parent_id,slug,title,summary,page_type,external_url,icon_url,cover_url,blocks,sort_order,show_in_nav,is_public,status,deleted_at,created_by,updated_by,created_at,updated_at,seo_title,seo_description').is('deleted_at',null).order('sort_order').order('created_at',{ascending:false}).limit(250),'pages'),
  read(db.from('site_settings').select('value').eq('key','site_brand').maybeSingle(),'brand'),
  read(db.from('site_settings').select('value').eq('key','home_profile').maybeSingle(),'profile'),
  read(db.from('important_dates').select('id,owner_id,title,event_date,description,is_public,created_at').order('event_date').limit(60),'important dates'),
  read(db.from('awards').select('id,owner_id,title,issuer,awarded_on,image_path,description,is_public,created_at').order('awarded_on',{ascending:false}).limit(60),'awards')
 ]);
 if(typeof photo?.value==='string')homePhotoUrl=photo.value;
 if(Array.isArray(social?.value))socialLinks=social.value;
 const footer=$('#footer-socials');
 if(footer)footer.innerHTML=socialLinks.filter(x=>x.is_public&&/^https:\/\//i.test(x.url||'')).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(x=>'<a href="'+escapeHTML(x.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(x.name||x.platform)+'</a>').join(' · ');
 if(Array.isArray(allPages)){
  sitePages=allPages.filter(p=>p.status!=='archived'&&!p.deleted_at);
  const select=$('#post-section');
  if(select){const keep=select.value,base=[['thoughts','思想'],['education','教育'],['culture','文化'],['affairs','综合事务'],['downloads','下载中心'],['library','图书馆']],dynamic=sitePages.filter(p=>p.is_public&&p.status==='published').map(p=>[p.slug,(p.parent_id?'　└ ':'')+p.title]),merged=new Map([...base,...dynamic]);select.innerHTML=[...merged.entries()].map(([v,l])=>'<option value="'+escapeHTML(v)+'">'+escapeHTML(l)+'</option>').join('');if(merged.has(keep))select.value=keep;}
  const nav=$('.primary-nav');
  if(nav){nav.querySelectorAll('[data-dynamic-page]').forEach(n=>n.remove());sitePages.filter(p=>p.show_in_nav&&p.is_public&&!p.parent_id&&p.status==='published').forEach(p=>{const link=document.createElement('a');link.href='#'+p.slug;link.dataset.view=p.slug;link.dataset.dynamicPage='1';link.className='nav-link';link.title=p.title;link.setAttribute('aria-label',p.title);const glyph=p.icon_url&&/^https:\/\//i.test(p.icon_url)?'<img src="'+escapeHTML(p.icon_url)+'" alt="">':'<span class="dynamic-nav-glyph">'+escapeHTML((p.title||'•').slice(0,1))+'</span>';link.innerHTML='<span class="nav-icon">'+glyph+'</span><span class="nav-label">'+escapeHTML(p.title)+'</span>';nav.appendChild(link);});}
 }
 if(brand?.value&&typeof brand.value==='object'){
  siteBrand={...siteBrand,...brand.value};document.title=siteBrand.name||'UL’s Blog';
  const desc=siteBrand.description||'个人综合数字门户，记录学习、文化、项目与知识资源。';
  document.querySelector('meta[name="description"]')?.setAttribute('content',desc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',siteBrand.name||'UL’s Blog');
  document.querySelector('meta[property="og:description"]')?.setAttribute('content',desc);
  if(siteBrand.logoUrl)document.querySelector('meta[property="og:image"]')?.setAttribute('content',siteBrand.logoUrl);
  document.documentElement.style.setProperty('--splash-scale',String(Math.min(4,Math.max(1,Number(siteBrand.splashScale)||2))));
  document.documentElement.style.setProperty('--splash-duration',Math.min(5,Math.max(1,Number(siteBrand.splashDuration)||2))+'s');
  document.querySelectorAll('.brand-mark,.splash-mark,.empty-mark').forEach(img=>{if(siteBrand.logoUrl)img.src=siteBrand.logoUrl;});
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
  $('#admin-open').hidden=!(currentUser&&['owner','admin'].includes(currentRole));
  $('#rail-account .account-copy b').textContent=currentUser?.email||siteBrand.name||'UL’s Blog';
  $('#rail-account .account-copy small').textContent=currentUser?'已登录':'个人数字空间';
 }catch(error){console.warn('Session lookup deferred:',error);}
 finally{sessionRefreshInFlight=false;}
 const hash=decodeURIComponent(location.hash.replace(/^#/,''));if(hash==='profile'||hash==='thoughts'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}else if(hash.startsWith('media-')||hash.startsWith('post-'))currentView=hash;else if(names[hash])currentView=hash;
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
function init(){
 document.addEventListener('contextmenu',event=>{if(event.target.closest?.('.award-image-guard'))event.preventDefault();});document.addEventListener('dragstart',event=>{if(event.target.closest?.('.award-image-guard'))event.preventDefault();});
 const splash=$('#splash');splash?.addEventListener('animationend',()=>$('#app')?.classList.remove('is-hidden'),{once:true});startSplashAnimation();render();
 setTimeout(()=>$('#app')?.classList.remove('is-hidden'),2600);
 document.querySelectorAll('[data-auth-tab]').forEach(b=>b.onclick=()=>setAuthTab(b.dataset.authTab));
 $('#auth-open').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');$('#admin-open').onclick=()=>setView('oa');
 $('#auth-form').onsubmit=authSubmit;$('#compose-open').onclick=()=>currentUser?open('#compose-dialog'):open('#auth-dialog');
 $('#compose-form').onsubmit=composeSubmit;wireRichEditor('compose');$('#invite-form').onsubmit=inviteSubmit;$('#reset-complete-form').onsubmit=recoverySubmit;
 $('#rail-account').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');initSearch();securityHandlers();
 const hash=decodeURIComponent(location.hash.replace(/^#/,''));
 if(hash==='profile'||hash==='thoughts'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}
 else if(hash.startsWith('media-')||hash.startsWith('post-')||names[hash])currentView=hash;
 setAuthTab('signin');
 ensureSupabaseClient().then(client=>{
  client.auth.onAuthStateChange(()=>{refreshSession();});
  refreshSession();
 }).catch(error=>{
  console.warn('UL Blog data service unavailable:',error);
  say('数据服务暂不可用，已进入离线浏览模式');
  render();
 });
 window.addEventListener('hashchange',()=>{const v=decodeURIComponent(location.hash.replace(/^#/,''));
  if(names[v]||v.startsWith('media-')||v.startsWith('post-')||sitePages.some(p=>p.slug===v&&p.is_public&&p.status!=='archived'))setView(v);
 });
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastContentSync>15000)refreshSiteContent({keepView:true});});
 window.addEventListener('focus',()=>{if(Date.now()-lastContentSync>15000)refreshSiteContent({keepView:true});});
}
document.addEventListener('DOMContentLoaded',init);
})(););
 let max=0;
 sitePages.forEach(p=>{const m=String(p.slug||'').match(pattern);if(m)max=Math.max(max,Number(m[1])||0);});
 return prefix+'-'+String(max+1).padStart(2,'0');
}
function nextPageSortOrder(parentId){
 const siblings=sitePages.filter(p=>(p.parent_id||null)===(parentId||null)&&!p.deleted_at);
 const max=siblings.reduce((n,p)=>Math.max(n,Number(p.sort_order)||0),parentId?90:-10);
 return max+10;
}
function pageAdminMarkup(){
 const parentOptions=sitePages.filter(p=>!p.deleted_at).map(p=>'<option value="'+p.id+'">'+escapeHTML(p.title)+' /'+escapeHTML(p.slug)+'</option>').join('');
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
   <label>URL 标识（小写英文、数字和连字符）<input id="page-slug" pattern="[a-z0-9][a-z0-9-]{1,79}" maxlength="80" required placeholder="例如：thoughts"></label>
   <label>父级页面<select id="page-parent"><option value="">顶级栏目</option>${parentOptions}</select></label>
   <label>页面类型<select id="page-type"><option value="collection">栏目 / 目录页</option><option value="page">内容页</option><option value="link">外部链接直达页</option></select></label>
   <label>页面简介<input id="page-summary" maxlength="500"></label><label>导航图标 HTTPS 地址（可选）<input id="page-icon" type="url" placeholder="可以留空，系统会使用栏目首字"></label><label>或上传导航图标<input id="page-icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
   <label>外部链接（HTTPS）<input id="page-url" type="url" placeholder="https://"></label>
   <label>封面图地址（HTTPS，可选）<input id="page-cover" type="url" placeholder="上传后粘贴媒体库链接"></label>
   <label>或上传封面图<input id="page-cover-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label>
   <div class="form-note">页面内容使用下方区块搭建器。不执行自定义 HTML/JavaScript，避免内容注入。</div>
   <div id="page-blocks-host">${pageBlockEditorMarkup()}</div>
   <div class="form-actions"><label class="inline-check"><input id="page-nav" type="checkbox" checked> 显示在主导航</label><label class="inline-check"><input id="page-public" type="checkbox"> 保存并公开发布</label></div>
   <div class="form-actions"><button class="pill-white" type="submit">保存页面</button><button class="pill-outline" type="button" id="page-cancel">取消</button></div>
  </form>
  <details class="page-trash-panel"><summary>回收站 · ${trashedPages.length} 项</summary><div id="page-trash-list"></div></details>
  <button class="pill-white" type="button" id="page-add">新增栏目 / 分页</button>
 </div>`;
}
function editPage(id){
 const p=sitePages.find(x=>x.id===id);if(!p)return;
 const form=$('#page-form');form.reset();$('#page-id').value=p.id;$('#page-title-input').value=p.title;$('#page-slug').value=p.slug;
 $('#page-parent').value=p.parent_id||'';$('#page-type').value=p.page_type;$('#page-summary').value=p.summary||'';
 $('#page-url').value=p.external_url||'';$('#page-cover').value=p.cover_url||'';$('#page-icon').value=p.icon_url||'';$('#page-order')?.remove();
 $('#page-nav').checked=!!p.show_in_nav;$('#page-public').checked=!!p.is_public;
 pageEditorBlocks=Array.isArray(p.blocks)?JSON.parse(JSON.stringify(p.blocks)):[];
 $('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');form.scrollIntoView({behavior:'smooth',block:'start'});wirePageBlockEditor();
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
function wireSitePageManager(){
 const form=$('#page-form');if(!form)return;
 const search=$('#page-search'),size=$('#page-page-size');
 if(search)search.oninput=()=>{pageListPage=1;renderPageAdminList();};
 if(size)size.onchange=()=>{pageListSize=size.value;pageListPage=1;renderPageAdminList();};
 $('#page-add').onclick=()=>{form.reset();$('#page-id').value='';$('#page-cover').value='';$('#page-icon').value='';$('#page-public').checked=false;pageEditorBlocks=[];$('#page-blocks-host').innerHTML=pageBlockEditorMarkup();form.classList.remove('hidden');wirePageBlockEditor();form.scrollIntoView({behavior:'smooth',block:'start'});};
 $('#page-cancel').onclick=()=>form.classList.add('hidden');
 $('#page-icon-file').onchange=async()=>{
  const file=$('#page-icon-file').files?.[0];if(!file)return;
  if(file.size>2*1024*1024){say('导航图标最大 2 MB');$('#page-icon-file').value='';return;}
  try{$('#page-icon').value=await uploadPageMedia(file,'icons');say('导航图标已上传');}catch(error){say('图标上传失败：'+error.message);}finally{$('#page-icon-file').value='';}
 };
 $('#page-cover-file').onchange=async()=>{
  const file=$('#page-cover-file').files?.[0];if(!file)return;
  try{$('#page-cover').value=await uploadPageMedia(file,'covers');say('封面图已上传');}catch(error){say('封面上传失败：'+error.message);}finally{$('#page-cover-file').value='';}
 };
 wirePageBlockEditor();renderPageAdminList();renderPageTrash();
 form.onsubmit=async event=>{
  event.preventDefault();
  try{
   const slug=$('#page-slug').value.trim().toLowerCase(),parent=$('#page-parent').value||null;
   if(parent&&($('#page-id').value===parent||sitePages.some(p=>p.id===parent&&p.parent_id===$('#page-id').value)))throw new Error('页面不能选择自身或自身子页面作为父级');
   const blocks=readPageBlocks();if(blocks.length>100)throw new Error('一个页面最多可添加 100 个内容区块');
   const allowed=['heading','text','quote','image','gallery','video','audio','link','download','button','card','divider'];
   for(const block of blocks){
    if(!allowed.includes(block.type))throw new Error('存在不支持的内容区块');
    const urls=block.type==='gallery'?(block.urls||[]):['image','video','audio','link','download','button','card'].includes(block.type)?[block.url,block.image].filter(Boolean):[];
    if(urls.some(url=>!/^https:\/\//i.test(url)))throw new Error('媒体及跳转地址必须使用 HTTPS');
    if((block.text||'').length>12000)throw new Error('单个正文区块不能超过 12000 字符');
   }
   const isPublic=$('#page-public').checked;
   const value={title:$('#page-title-input').value.trim(),slug,parent_id:parent,page_type:$('#page-type').value,summary:$('#page-summary').value.trim(),external_url:$('#page-url').value.trim()||null,icon_url:$('#page-icon').value.trim()||null,cover_url:$('#page-cover').value.trim()||null,blocks,sort_order:100,show_in_nav:$('#page-nav').checked,is_public:isPublic,status:isPublic?'published':'draft',updated_by:currentUser.id,updated_at:new Date().toISOString()};
   if(value.page_type==='link'&&!/^https:\/\//i.test(value.external_url||''))throw new Error('外部链接类型必须填写 HTTPS 地址');
   if(value.page_type!=='link')value.external_url=null;
   const id=$('#page-id').value;
   if(id){
    const old=sitePages.find(p=>p.id===id);
    if(old){const {data:versions}=await db.from('site_page_revisions').select('version_no').eq('page_id',id).order('version_no',{ascending:false}).limit(1);const version=(versions?.[0]?.version_no||0)+1;const snapshot={title:old.title,slug:old.slug,parent_id:old.parent_id,summary:old.summary,page_type:old.page_type,external_url:old.external_url,cover_url:old.cover_url,blocks:old.blocks,sort_order:old.sort_order,show_in_nav:old.show_in_nav,is_public:old.is_public,status:old.status};const rev=await db.from('site_page_revisions').insert({page_id:id,page_slug:old.slug,version_no:version,snapshot,note:'自动保存修改前版本',actor_id:currentUser.id});if(rev.error)console.warn('Page revision was not saved:',rev.error);}
   }
   const result=id?await db.from('site_pages').update(value).eq('id',id).select('id').single():await db.from('site_pages').insert({...value,created_by:currentUser.id}).select('id').single();
   if(result.error)throw result.error;if(!result.data)throw new Error('数据库没有返回页面保存结果');
   say(isPublic?'页面已发布并同步到网站':'页面草稿已保存');
   form.classList.add('hidden');await loadSideData();renderPageAdminList();await render();
  }catch(error){say('保存失败：'+error.message);}
 };
 renderPageAdminList();
}function brandAdminMarkup(){return '<form id="brand-form" class="social-editor"><label>网站名称<input id="brand-name" maxlength="80" value="'+escapeHTML(siteBrand.name||'UL’s Blog')+'"></label><label>网站简介 / 分享摘要<input id="brand-description" maxlength="240" value="'+escapeHTML(siteBrand.description||'个人综合数字门户，记录学习、文化、项目与知识资源。')+'"></label><label>Logo 图片 HTTPS 地址<input id="brand-logo-url" type="url" value="'+escapeHTML(siteBrand.logoUrl||'')+'" placeholder="留空使用默认 UL 标志"></label><label>或上传 Logo 图片<input id="brand-logo-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label>启动动画放大倍率<select id="brand-splash-scale"><option value="1.5">150%</option><option value="2">200%</option><option value="2.5">250%</option><option value="3">300%</option></select></label><label>启动动画总时长<select id="brand-splash-duration"><option value="1.5">1.5 秒</option><option value="2">2 秒（停留约 1 秒 + 放大约 1 秒）</option><option value="2.5">2.5 秒</option><option value="3">3 秒</option></select></label><div class="form-actions"><button class="pill-white" type="submit">保存品牌设置</button></div><p class="form-note">Logo、网页标题、分享摘要与启动动画均通过安全的固定参数配置，不允许注入任意 CSS / JavaScript。</p></form>';}function mediaAdminMarkup(){return '<form id="media-upload-form" class="social-editor"><label>资源名称<input id="media-title" maxlength="160" required placeholder="例如：项目封面图"></label><label>资源说明（可选）<textarea id="media-caption" rows="2" maxlength="500" placeholder="简单介绍文件内容、版本或来源"></textarea></label><label>选择文件<input id="media-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,audio/mpeg,audio/mp4,audio/ogg,application/pdf,application/zip,application/x-zip-compressed"></label><label class="inline-check"><input id="media-public" type="checkbox" checked> 生成公开分享链接</label><div class="form-actions"><button class="pill-white" type="submit">上传并生成链接</button></div></form><div id="media-admin-list"></div>';}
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
   const next={...siteBrand,name:$('#brand-name').value.trim()||'UL’s Blog',description:$('#brand-description').value.trim(),logoUrl:$('#brand-logo-url').value.trim(),splashScale:Number($('#brand-splash-scale').value)||2,splashDuration:Number($('#brand-splash-duration').value)||2};
   const file=$('#brand-logo-file').files?.[0];
   if(file){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024)throw new Error('Logo 仅支持 PNG/JPG/WebP，最大 2 MB');
    const ext=file.type.split('/')[1].replace('jpeg','jpg'),path=currentUser.id+'/brand/logo-'+Date.now()+'.'+ext;
    const {error}=await db.storage.from('site-media').upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;
    next.logoUrl=db.storage.from('site-media').getPublicUrl(path).data.publicUrl;
   }
   const {error}=await db.from('site_settings').upsert({key:'site_brand',value:next,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;
   siteBrand=next;document.title=siteBrand.name;document.querySelector('meta[name="description"]')?.setAttribute('content',siteBrand.description);
   document.querySelector('meta[property="og:title"]')?.setAttribute('content',siteBrand.name);
   document.querySelector('meta[property="og:description"]')?.setAttribute('content',siteBrand.description);
   document.querySelectorAll('.brand-mark,.splash-mark,.empty-mark').forEach(img=>img.src=siteBrand.logoUrl||'./assets/ul-mark.svg?v=7');
   document.documentElement.style.setProperty('--splash-scale',String(siteBrand.splashScale));
   document.documentElement.style.setProperty('--splash-duration',siteBrand.splashDuration+'s');
   say('品牌设置已保存');await loadSideData();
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
  const previewAward=async(url)=>{const box=$('#award-image-preview');if(!box)return;if(url&&/^https:\/\//i.test(url))box.innerHTML='<img src="'+escapeHTML(url)+'" alt="证书预览">';else box.textContent=url?'私有证书已保存（仅管理员可访问）':'尚未选择证书图片';};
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
    if(imagePath&&!/^https:\/\//i.test(imagePath)&&!imagePath.startsWith('storage:certificates/'))throw new Error('图片请使用 HTTPS 地址或通过本地上传按钮添加。');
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
async function saveSocialLinks(){const {error}=await db.from('site_settings').upsert({key:'social_links',value:socialLinks,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;await loadSideData();say('社交账号已保存');render();}
function wireSocialManager(){const form=$('#social-form');if(!form)return;const iconFile=$('#social-icon-file');if(iconFile)iconFile.onchange=async()=>{const file=iconFile.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以上传图标。');return;}if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)){say('图标须为 PNG、JPG、WebP 或 SVG，且不超过 2 MB。');iconFile.value='';return;}try{const ext=file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'')||'png';const path=currentUser.id+'/social/'+Date.now()+'.'+ext;const {error}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(error)throw error;$('#social-icon').value=db.storage.from('banners').getPublicUrl(path).data.publicUrl;say('平台图标已上传');}catch(err){say('图标上传失败：'+err.message);}finally{iconFile.value='';}};$('#social-add').onclick=()=>{form.classList.remove('hidden');$('#social-index').value='';$('#social-platform').value='github';$('#social-name').value='';$('#social-url').value='';$('#social-icon').value='';$('#social-order').value='10';$('#social-public').checked=true;};$('#social-cancel').onclick=()=>form.classList.add('hidden');document.querySelectorAll('[data-social-edit]').forEach(b=>b.onclick=()=>{const x=socialLinks[Number(b.dataset.socialEdit)];if(!x)return;form.classList.remove('hidden');$('#social-index').value=b.dataset.socialEdit;$('#social-platform').value=x.platform||'github';$('#social-name').value=x.name||'';$('#social-url').value=x.url||'';$('#social-icon').value=x.icon_url||'';$('#social-order').value=x.sort_order??10;$('#social-public').checked=x.is_public!==false;});document.querySelectorAll('[data-social-delete]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.socialDelete);if(!Number.isInteger(i)||!socialLinks[i])return;if(!confirm('确定删除这个社交账号吗？'))return;socialLinks.splice(i,1);try{await saveSocialLinks();}catch(e){say('保存失败：'+e.message);}});form.onsubmit=async e=>{e.preventDefault();const i=$('#social-index').value;const item={platform:$('#social-platform').value,name:$('#social-name').value.trim(),url:$('#social-url').value.trim(),icon_url:$('#social-icon').value.trim(),sort_order:Number($('#social-order').value)||0,is_public:$('#social-public').checked};try{const target=new URL(item.url);if(target.protocol!=='https:')throw new Error('社交主页链接必须使用 HTTPS 地址。');if(item.icon_url&&new URL(item.icon_url).protocol!=='https:')throw new Error('图标图片地址必须使用 HTTPS 地址。');if(i==='')socialLinks.push(item);else socialLinks[Number(i)]=item;await saveSocialLinks();}catch(err){say('保存失败：'+err.message);}};}
function wireButtons(){document.querySelectorAll('[data-view]').forEach(a=>a.onclick=e=>{e.preventDefault();setView(a.dataset.view)});document.querySelectorAll('[data-open-post]').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();setView('post-'+a.dataset.openPost);});document.querySelectorAll('[data-post-card]').forEach(card=>card.onclick=e=>{if(e.target.closest('a,button,input,textarea'))return;setView('post-'+card.dataset.postCard);});document.querySelectorAll('[data-share]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const post=posts.find(x=>x.id===b.dataset.share);await shareLink(post?.title||'UL’s Blog',shareEndpoint('post',{id:b.dataset.share}));});document.querySelectorAll('[data-share-url]').forEach(b=>b.onclick=()=>shareLink(b.dataset.shareTitle||siteBrand.name,b.dataset.shareUrl));$('#home-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-compose')?.addEventListener('click',()=>open('#compose-dialog'));$('#oa-security')?.addEventListener('click',()=>open('#settings-dialog'));$('#oa-invite')?.addEventListener('click',()=>open('#invite-dialog'));if($('#share-site'))$('#share-site').onclick=()=>shareLink(siteBrand.name,CONFIG.siteUrl+'#home');wireHomepageManager();wireSitePageManager();wireBrandManager();wireMediaManager();wirePostManager();const preview=$('#home-photo-preview');if(preview)preview.innerHTML=homePhotoUrl?'<img src="'+escapeHTML(homePhotoUrl)+'" alt="当前首页照片">':'<span>尚未上传首页照片</span>';const photoInput=$('#home-photo-upload');if(photoInput)photoInput.onchange=async()=>{const file=photoInput.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以管理首页照片。');return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){say('请选择 JPG、PNG 或 WebP 图片，且不超过 5 MB。');photoInput.value='';return;}try{const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];const path=currentUser.id+'/homepage/family-'+Date.now()+'.'+ext;const {error:uploadError}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(uploadError)throw uploadError;const {data:urlData}=db.storage.from('banners').getPublicUrl(path);const {error:saveError}=await db.from('site_settings').upsert({key:'home_photo_url',value:urlData.publicUrl,updated_at:new Date().toISOString()},{onConflict:'key'});if(saveError)throw saveError;homePhotoUrl=urlData.publicUrl;say('首页照片已更新并公开展示');await render();}catch(err){say('照片上传失败：'+err.message);}finally{photoInput.value='';}};wireSocialManager();}
async function loadSideData(){
 if(!db)return;
 const timed=()=>AbortSignal.timeout(6500);
 const read=async(query,label)=>{try{const {data,error}=await query.abortSignal(timed());if(error)throw error;return data;}catch(error){console.warn('UL Blog '+label+' unavailable:',error);return null;}};
 const [photo,social,allPages,brand,profile,dates,awards]=await Promise.all([
  read(db.from('site_settings').select('value').eq('key','home_photo_url').maybeSingle(),'homepage photo'),
  read(db.from('site_settings').select('value').eq('key','social_links').maybeSingle(),'social links'),
  read(db.from('site_pages').select('id,parent_id,slug,title,summary,page_type,external_url,icon_url,cover_url,blocks,sort_order,show_in_nav,is_public,status,deleted_at,created_by,updated_by,created_at,updated_at,seo_title,seo_description').is('deleted_at',null).order('sort_order').order('created_at',{ascending:false}).limit(250),'pages'),
  read(db.from('site_settings').select('value').eq('key','site_brand').maybeSingle(),'brand'),
  read(db.from('site_settings').select('value').eq('key','home_profile').maybeSingle(),'profile'),
  read(db.from('important_dates').select('id,owner_id,title,event_date,description,is_public,created_at').order('event_date').limit(60),'important dates'),
  read(db.from('awards').select('id,owner_id,title,issuer,awarded_on,image_path,description,is_public,created_at').order('awarded_on',{ascending:false}).limit(60),'awards')
 ]);
 if(typeof photo?.value==='string')homePhotoUrl=photo.value;
 if(Array.isArray(social?.value))socialLinks=social.value;
 const footer=$('#footer-socials');
 if(footer)footer.innerHTML=socialLinks.filter(x=>x.is_public&&/^https:\/\//i.test(x.url||'')).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(x=>'<a href="'+escapeHTML(x.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(x.name||x.platform)+'</a>').join(' · ');
 if(Array.isArray(allPages)){
  sitePages=allPages.filter(p=>p.status!=='archived'&&!p.deleted_at);
  const select=$('#post-section');
  if(select){const keep=select.value,base=[['thoughts','思想'],['education','教育'],['culture','文化'],['affairs','综合事务'],['downloads','下载中心'],['library','图书馆']],dynamic=sitePages.filter(p=>p.is_public&&p.status==='published').map(p=>[p.slug,(p.parent_id?'　└ ':'')+p.title]),merged=new Map([...base,...dynamic]);select.innerHTML=[...merged.entries()].map(([v,l])=>'<option value="'+escapeHTML(v)+'">'+escapeHTML(l)+'</option>').join('');if(merged.has(keep))select.value=keep;}
  const nav=$('.primary-nav');
  if(nav){nav.querySelectorAll('[data-dynamic-page]').forEach(n=>n.remove());sitePages.filter(p=>p.show_in_nav&&p.is_public&&!p.parent_id&&p.status==='published').forEach(p=>{const link=document.createElement('a');link.href='#'+p.slug;link.dataset.view=p.slug;link.dataset.dynamicPage='1';link.className='nav-link';link.title=p.title;link.setAttribute('aria-label',p.title);const glyph=p.icon_url&&/^https:\/\//i.test(p.icon_url)?'<img src="'+escapeHTML(p.icon_url)+'" alt="">':'<span class="dynamic-nav-glyph">'+escapeHTML((p.title||'•').slice(0,1))+'</span>';link.innerHTML='<span class="nav-icon">'+glyph+'</span><span class="nav-label">'+escapeHTML(p.title)+'</span>';nav.appendChild(link);});}
 }
 if(brand?.value&&typeof brand.value==='object'){
  siteBrand={...siteBrand,...brand.value};document.title=siteBrand.name||'UL’s Blog';
  const desc=siteBrand.description||'个人综合数字门户，记录学习、文化、项目与知识资源。';
  document.querySelector('meta[name="description"]')?.setAttribute('content',desc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',siteBrand.name||'UL’s Blog');
  document.querySelector('meta[property="og:description"]')?.setAttribute('content',desc);
  if(siteBrand.logoUrl)document.querySelector('meta[property="og:image"]')?.setAttribute('content',siteBrand.logoUrl);
  document.documentElement.style.setProperty('--splash-scale',String(Math.min(4,Math.max(1,Number(siteBrand.splashScale)||2))));
  document.documentElement.style.setProperty('--splash-duration',Math.min(5,Math.max(1,Number(siteBrand.splashDuration)||2))+'s');
  document.querySelectorAll('.brand-mark,.splash-mark,.empty-mark').forEach(img=>{if(siteBrand.logoUrl)img.src=siteBrand.logoUrl;});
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
  $('#admin-open').hidden=!(currentUser&&['owner','admin'].includes(currentRole));
  $('#rail-account .account-copy b').textContent=currentUser?.email||siteBrand.name||'UL’s Blog';
  $('#rail-account .account-copy small').textContent=currentUser?'已登录':'个人数字空间';
 }catch(error){console.warn('Session lookup deferred:',error);}
 finally{sessionRefreshInFlight=false;}
 const hash=decodeURIComponent(location.hash.replace(/^#/,''));if(hash==='profile'||hash==='thoughts'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}else if(hash.startsWith('media-')||hash.startsWith('post-'))currentView=hash;else if(names[hash])currentView=hash;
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
function init(){
 document.addEventListener('contextmenu',event=>{if(event.target.closest?.('.award-image-guard'))event.preventDefault();});document.addEventListener('dragstart',event=>{if(event.target.closest?.('.award-image-guard'))event.preventDefault();});
 const splash=$('#splash');splash?.addEventListener('animationend',()=>$('#app')?.classList.remove('is-hidden'),{once:true});startSplashAnimation();render();
 setTimeout(()=>$('#app')?.classList.remove('is-hidden'),2600);
 document.querySelectorAll('[data-auth-tab]').forEach(b=>b.onclick=()=>setAuthTab(b.dataset.authTab));
 $('#auth-open').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');$('#admin-open').onclick=()=>setView('oa');
 $('#auth-form').onsubmit=authSubmit;$('#compose-open').onclick=()=>currentUser?open('#compose-dialog'):open('#auth-dialog');
 $('#compose-form').onsubmit=composeSubmit;wireRichEditor('compose');$('#invite-form').onsubmit=inviteSubmit;$('#reset-complete-form').onsubmit=recoverySubmit;
 $('#rail-account').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');initSearch();securityHandlers();
 const hash=decodeURIComponent(location.hash.replace(/^#/,''));
 if(hash==='profile'||hash==='thoughts'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}
 else if(hash.startsWith('media-')||hash.startsWith('post-')||names[hash])currentView=hash;
 setAuthTab('signin');
 ensureSupabaseClient().then(client=>{
  client.auth.onAuthStateChange(()=>{refreshSession();});
  refreshSession();
 }).catch(error=>{
  console.warn('UL Blog data service unavailable:',error);
  say('数据服务暂不可用，已进入离线浏览模式');
  render();
 });
 window.addEventListener('hashchange',()=>{const v=decodeURIComponent(location.hash.replace(/^#/,''));
  if(names[v]||v.startsWith('media-')||v.startsWith('post-')||sitePages.some(p=>p.slug===v&&p.is_public&&p.status!=='archived'))setView(v);
 });
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastContentSync>15000)refreshSiteContent({keepView:true});});
 window.addEventListener('focus',()=>{if(Date.now()-lastContentSync>15000)refreshSiteContent({keepView:true});});
}
document.addEventListener('DOMContentLoaded',init);
})();