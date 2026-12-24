(() => {
'use strict';
const CONFIG={url:'https://wzpysyebbhordwkfwmaw.supabase.co',key:'sb_publishable_yMJlYGHOUwc7pBi6nWqZEg_8WWMHblV',siteUrl:'https://untholionleen.github.io/UntholionLeen/'};
const {createClient}=window.supabase||{};
const db=createClient?createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const $=s=>document.querySelector(s);
const names={home:'首页',education:'教育',culture:'文化',affairs:'综合事务',library:'图书馆',oa:'管理后台',downloads:'下载中心'};
let currentView='home',currentUser=null,currentRole='guest',posts=[],publicDates=[],publicAwards=[],adminDates=[],adminAwards=[],homePhotoUrl='',homeProfile={name:'吴兆宇',englishName:'Untholion Leen',motto:'一份爱，一生情',intro:'文名言自才，号玉兰居士，广东南澳人。',bio:'关注细胞生物学、合成生物学与制药工程相关学习，也持续整理传统文化、科研资料与个人项目。',quote:'学道知山泮水，惟以知为先，方从归之道。',education:[{period:'2025.09 — 至今',school:'天津仁爱学院',detail:'能源与化工学院 · 制药工程'},{period:'2022.09 — 2025.06',school:'汕头金南实验学校',detail:'中学阶段'},{period:'2019.09 — 2022.06',school:'汕头市广大实验学校',detail:'中学阶段'},{period:'2013.09 — 2019.06',school:'后宅镇中心小学',detail:'小学阶段'}]},socialLinks=[{platform:'github',name:'GitHub',url:'https://github.com/untholionleen',icon_url:'',is_public:true}],toastTimer,authTab='signin',reauthenticatedAt=0,reauthNonce='',reauthPending=false,magicSent=false,recoveryDialogOpened=false;
const say=(msg)=>{const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return Number.isNaN(d.getTime())?s:new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d)};
const open=(id)=>$(id).showModal();
const close=(id)=>$(id).close();
function setView(view){if(!names[view]||view==='profile'||view==='thoughts')view='home';currentView=view;location.hash=view;$('#page-title').textContent=names[view];document.querySelectorAll('[data-view]').forEach(a=>a.classList.toggle('active',a.dataset.view===view));render();window.scrollTo({top:0,behavior:'smooth'});}
function postCard(p){const section=names[p.section]||'记录';return '<article class="post"><img class="avatar" src="./assets/ul-mark.svg?v=7" alt="UL"><div class="post-content"><div class="post-meta"><strong>UL’s Blog</strong><small>@untholionleen · '+dateText((p.published_at||p.created_at||'').slice(0,10))+'</small></div><div class="post-category">'+section+'</div>'+(p.title?'<h3>'+escapeHTML(p.title)+'</h3>':'')+'<div class="post-body">'+escapeHTML(p.body)+'</div><div class="post-foot"><button type="button" data-share="'+escapeHTML(p.id)+'">分享链接</button></div></div></article>';}
function intro(view){const info={education:['教育','保存课程笔记、学习方法、科研训练与成长轨迹。'],culture:['文化','整理阅读、古文、潮汕文化、艺术与创作。'],affairs:['综合事务','管理项目进展、计划安排、生活事务与工作记录。'],library:['图书馆','收纳文献、书籍、资料、链接与个人知识索引。']}[view];return '<header class="feed-header"><h1>'+info[0]+'</h1><p>'+info[1]+'</p></header>';}
async function fetchPosts(){if(!db){posts=[];return}let q=db.from('posts').select('id,author_id,section,title,body,created_at,published_at,visibility,status').eq('visibility','public').eq('status','published').order('published_at',{ascending:false}).limit(60);if(currentUser){const {data}=await db.from('posts').select('id,author_id,section,title,body,created_at,published_at,visibility,status').eq('author_id',currentUser.id).order('created_at',{ascending:false}).limit(40);const {data:pub}=await q;posts=[...(pub||[])];for(const p of (data||[]))if(!posts.some(x=>x.id===p.id))posts.push(p);posts.sort((a,b)=>new Date(b.published_at||b.created_at)-new Date(a.published_at||a.created_at));}else{const {data,error}=await q;if(error)console.warn(error);posts=data||[]}}

function calendarMarkup(){
 const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 const cells=Array.from({length:first},()=>'<span class="calendar-empty"></span>');
 for(let d=1;d<=days;d++)cells.push('<span class="calendar-day '+(d===now.getDate()?'today':'')+'">'+d+'</span>');
 return '<section class="content-block home-calendar"><div class="section-heading"><div><span class="eyebrow">CALENDAR</span><h2>日历</h2></div><span class="muted">'+y+'年'+(m+1)+'月</span></div><div class="calendar-grid calendar-week">'+['日','一','二','三','四','五','六'].map(x=>'<b>'+x+'</b>').join('')+'</div><div class="calendar-grid">'+cells.join('')+'</div><p class="muted calendar-note">公历日历</p></section>';
}
function homeMarkup(){
 const education=Array.isArray(homeProfile.education)?homeProfile.education:[];
 const dates=publicDates.filter(d=>d.is_public!==false).slice(0,3).map(d=>{const n=Math.ceil((new Date(d.event_date+'T00:00:00')-new Date(new Date().toDateString()))/86400000);return '<article class="countdown-card"><small>'+escapeHTML(d.title)+'</small><strong>'+Math.max(0,n)+'</strong><span>天</span><p>'+escapeHTML(d.description||dateText(d.event_date))+'</p></article>';}).join('');
 const awards=publicAwards.filter(a=>a.is_public!==false).slice(0,6).map(a=>'<article class="award-card">'+(a.image_path&&/^https:\/\//i.test(a.image_path)?'<img src="'+escapeHTML(a.image_path)+'" alt="'+escapeHTML(a.title)+'">':'')+'<b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+(a.awarded_on?' · '+dateText(a.awarded_on):'')+'</small>'+(a.description?'<p>'+escapeHTML(a.description)+'</p>':'')+'</article>').join('');
 const sections=[['教育','课程学习、科研训练与竞赛规划','education'],['文化','潮汕文化、阅读与文娱创作','culture'],['综合事务','个人发展、项目与综合服务','affairs'],['下载中心','办公软件、科研工具与授权资源','downloads'],['图书馆','文献、知识数据库与个人资料','library']];
 const timeline=education.map(x=>'<div class="timeline-item"><time>'+escapeHTML(x.period||'')+'</time><b>'+escapeHTML(x.school||'')+'</b><span>'+escapeHTML(x.detail||'')+'</span></div>').join('');
 const sitemap=sections.map(s=>'<a href="#'+s[2]+'" data-view="'+s[2]+'"><b>'+s[0]+'</b><small>'+s[1]+'</small></a>').join('');
 const recent=posts.slice(0,5).map(postCard).join('');
 return '<section class="home-profile"><div class="home-profile-copy"><h1>'+escapeHTML(homeProfile.name||'吴兆宇')+'</h1><h2>'+escapeHTML(homeProfile.englishName||'Untholion Leen')+'</h2><p class="home-motto">“'+escapeHTML(homeProfile.motto||'')+'”</p><p>'+escapeHTML(homeProfile.intro||'')+'</p><p class="muted">'+escapeHTML(homeProfile.bio||'')+'</p><div class="home-actions"><a class="pill-outline" href="https://github.com/untholionleen/UntholionLeen" target="_blank" rel="noopener">GitHub</a></div></div>'+(homePhotoUrl?'<div class="home-profile-photo" aria-label="首页家庭合照"><img src="'+escapeHTML(homePhotoUrl)+'" alt="首页家庭合照"></div>':'<div class="home-profile-photo" aria-label="首页合照位置"><div class="photo-placeholder"><span>HOME · FAMILY</span><b>家庭影像</b><small> </small></div></div>')+'</section>'+
 '<div class="home-grid"><div class="home-main-stack"><section class="content-block"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期 · 倒计时</h2></div><span class="muted">动态更新</span></div><div class="countdown-grid">'+(dates||'<p class="muted">暂无公开日期。</p>')+'</div></section>'+
 '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">PROFILE</span><h2>个人经历</h2></div></div><div class="home-education">'+timeline+'</div><p class="home-motto-line">'+escapeHTML(homeProfile.quote||'')+'</p></section>'+
 '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉与成长</h2></div></div><div class="awards-gallery">'+(awards||'<p class="muted">暂无公开荣誉记录。</p>')+'</div></section></div>'+
 '<div class="home-side-stack">'+calendarMarkup()+'<section class="content-block"><span class="eyebrow">CONTACT</span><h2>联系方式</h2><p>交流、合作与内容分享。</p><div class="social-links">'+socialLinks.filter(x=>x.is_public!==false&&x.url).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(x=>'<a class="contact-link social-link" href="'+escapeHTML(x.url)+'" target="_blank" rel="noopener noreferrer">'+(x.icon_url?'<img class="social-icon" src="'+escapeHTML(x.icon_url)+'" alt="">':'<span class="social-initial">'+escapeHTML((x.name||x.platform||'U').slice(0,1))+'</span>')+'<span>'+escapeHTML(x.name||x.platform)+'</span></a>').join('')+'</div></section></div></div>'+
 '<section class="content-block home-sitemap"><div class="section-heading"><div><span class="eyebrow">SITE MAP</span><h2>探索 UL’s Blog</h2></div><span class="muted">五个内容空间</span></div><div class="section-links">'+sitemap+'</div></section>'+
 '<section class="section-intro"><h2>最近记录</h2><p>来自各内容空间的最新公开发布</p></section>'+(recent||'<div class="empty-state"><h2>新的记录，正在等待被写下。</h2><p>欢迎浏览 UL’s Blog。</p><button class="pill-white" id="home-login">登录 / 注册</button></div>');
}
function downloadsMarkup(){
 const groups=[['办公软件','文档、表格、演示与协作工具'],['科研工具','数据分析、绘图、文献管理与实验辅助'],['创作工具','音视频剪辑、录屏与数字内容制作'],['游戏与模组','Steam 游戏库整理、Minecraft 模组与整合包'],['个人分享','由站点所有者上传并授权分享的文件']];
 const cards=groups.map(x=>'<a href="#library" data-view="library"><b>'+x[0]+'</b><small>'+x[1]+'</small></a>').join('');
 return '<header class="feed-header"><h1>下载中心</h1><p>集中整理常用办公软件、科研工具与个人授权分享资源。</p></header><section class="content-block"><h2>资源使用原则</h2><p>仅发布官方安装包、可信镜像或明确获得再分发授权的资源。每项资源应标注来源、版本、平台、文件大小、校验值、许可和核验日期。</p><p class="muted">暂无公开资源。</p></section><div class="section-links">'+cards+'</div><section class="content-block"><h2>版权与安全</h2><p>不提供未经授权的商业软件、游戏本体、付费数据库镜像或绕过版权保护的下载。下载文件上线前应完成来源核验、恶意软件扫描与 SHA-256 校验。</p></section>';
}
async function render(){const timeline=$('#timeline');if(!db){timeline.innerHTML='<div class="empty-state">Supabase SDK 暂时不可用，请刷新页面。</div>';return}
if(currentView==='home'){timeline.innerHTML=homeMarkup();}
else if(currentView==='downloads'){timeline.innerHTML=downloadsMarkup();}
else if(currentView==='oa'){if(!currentUser||!['owner','admin'].includes(currentRole)){timeline.innerHTML='<div class="empty-state"><h2>管理后台</h2><p>此区域仅对站点所有者和获授权管理员开放。</p><button class="pill-white" id="oa-login">登录 / 注册</button></div>';return}timeline.innerHTML='<header class="feed-header"><h1>管理后台</h1><p>所有修改均通过表单完成，不需要编辑代码。</p></header>'+
'<section class="content-block"><h2>首页个人资料</h2><p>修改首页姓名、介绍、个人格言和教育经历。</p>'+profileAdminMarkup()+'</section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HOMEPAGE MEDIA</span><h2>首页照片管理</h2></div></div><div class="oa-photo-preview" id="home-photo-preview"><span>尚未上传首页照片</span></div><label class="upload-control">选择首页合照<input id="home-photo-upload" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="form-note">JPG / PNG / WebP，最大 5 MB。上传到公开空间后，所有访客都可看到。</p></section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期与倒计时</h2></div><button class="pill-outline" id="date-add">新增日期</button></div><div id="date-admin-list">'+dateAdminListMarkup()+'</div>'+dateEditorMarkup()+'</section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉证书与成长记录</h2></div><button class="pill-outline" id="award-add">新增荣誉</button></div><div id="award-admin-list">'+awardAdminListMarkup()+'</div>'+awardEditorMarkup()+'</section>'+
'<section class="content-block"><div class="section-heading"><div><span class="eyebrow">SOCIAL PROFILES</span><h2>社交平台管理</h2></div><button class="pill-outline" id="social-add">添加账号</button></div><div id="social-admin-list">'+socialAdminListMarkup()+'</div><form id="social-form" class="social-editor hidden"><input type="hidden" id="social-index"><label>平台<select id="social-platform"><option value="github">GitHub</option><option value="telegram">Telegram</option><option value="wechat">WeChat</option><option value="weibo">Weibo</option><option value="douyin">抖音 / TikTok</option><option value="bilibili">Bilibili</option><option value="xiaohongshu">小红书</option></select></label><label>显示名称<input id="social-name" required maxlength="40" placeholder="例如：GitHub · Untholionleen"></label><label>主页链接 / 联系地址<input id="social-url" required maxlength="500" placeholder="https://…"></label><label>图标图片地址（可留空）<input id="social-icon" maxlength="500" placeholder="https://…/icon.png"></label><label>或上传平台图标<input id="social-icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label><label>排序数字<input id="social-order" type="number" value="10" min="0" max="999"></label><label class="inline-check"><input id="social-public" type="checkbox" checked> 在首页公开展示</label><div class="form-actions"><button class="pill-white" type="submit">保存账号</button><button class="pill-outline" type="button" id="social-cancel">取消</button></div></form></section>'+
'<section class="content-block"><h2>内容与账户</h2><button class="pill-white" id="oa-compose">新建记录</button> <button class="pill-outline" id="oa-security">账户安全</button> <button class="pill-outline" id="oa-invite">邀请成员</button></section>';}
else{const list=posts.filter(p=>p.section===currentView);timeline.innerHTML=intro(currentView)+(list.length?list.map(postCard).join(''):'<div class="empty-state"><img class="empty-mark" src="./assets/ul-mark.svg?v=7" alt="UL"><h2>这里还没有公开记录。</h2><p>登录后可以在这个板块发布第一条内容。</p></div>');}
wireButtons();}

function profileAdminMarkup(){const e=(homeProfile.education||[]).map(x=>[x.period||'',x.school||'',x.detail||''].join(' | ')).join('\n');return '<form id="profile-admin-form" class="social-editor"><label>中文姓名<input id="profile-name" maxlength="40" required value="'+escapeHTML(homeProfile.name)+'"></label><label>英文名称<input id="profile-english" maxlength="60" value="'+escapeHTML(homeProfile.englishName)+'"></label><label>首页主题语<input id="profile-motto" maxlength="100" value="'+escapeHTML(homeProfile.motto)+'"></label><label>个人身份介绍<input id="profile-intro" maxlength="240" value="'+escapeHTML(homeProfile.intro)+'"></label><label>个人简介<textarea id="profile-bio" rows="3" maxlength="600">'+escapeHTML(homeProfile.bio)+'</textarea></label><label>个人格言<input id="profile-quote" maxlength="200" value="'+escapeHTML(homeProfile.quote)+'"></label><label class="education-field">教育经历（每行：时间 | 学校 | 说明）<textarea id="profile-education" rows="5">'+escapeHTML(e)+'</textarea></label><div class="form-actions"><button class="pill-white" type="submit">保存首页资料</button></div></form>';}
function dateAdminListMarkup(){return adminDates.map((d,i)=>'<div class="management-row"><div><b>'+escapeHTML(d.title)+'</b><small>'+dateText(d.event_date)+' · '+(d.is_public?'首页公开':'仅管理员可见')+'</small></div><div class="social-row-actions"><button type="button" data-date-edit="'+i+'">编辑</button><button type="button" data-date-delete="'+i+'">删除</button></div></div>').join('')||'<p class="muted">尚未添加重要日期。</p>';}
function dateEditorMarkup(){return '<form id="date-form" class="social-editor hidden"><input type="hidden" id="date-id"><label>日期名称<input id="date-title" required maxlength="100"></label><label>目标日期<input id="date-event" type="date" required></label><label>说明<input id="date-description" maxlength="300"></label><label class="inline-check"><input id="date-public" type="checkbox" checked> 首页公开显示</label><div class="form-actions"><button class="pill-white" type="submit">保存日期</button><button class="pill-outline" type="button" id="date-cancel">取消</button></div></form>';}
function awardAdminListMarkup(){return adminAwards.map((a,i)=>'<div class="management-row"><div><b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'未填写颁发单位')+' · '+(a.is_public?'首页公开':'仅管理员可见')+'</small></div><div class="social-row-actions"><button type="button" data-award-edit="'+i+'">编辑</button><button type="button" data-award-delete="'+i+'">删除</button></div></div>').join('')||'<p class="muted">尚未添加荣誉记录。</p>';}
function awardEditorMarkup(){return '<form id="award-form" class="social-editor hidden"><input type="hidden" id="award-id"><label>荣誉或证书名称<input id="award-title" required maxlength="160"></label><label>颁发单位<input id="award-issuer" maxlength="160"></label><label>获得日期<input id="award-date" type="date"></label><label>证书图片 HTTPS 地址（可选）<input id="award-image" maxlength="600" placeholder="https://…"></label><label>说明<textarea id="award-description" rows="3" maxlength="1000"></textarea></label><label class="inline-check"><input id="award-public" type="checkbox" checked> 首页公开显示</label><div class="form-actions"><button class="pill-white" type="submit">保存荣誉</button><button class="pill-outline" type="button" id="award-cancel">取消</button></div></form>';}
function wireHomepageManager(){
 const pf=$('#profile-admin-form');if(pf)pf.onsubmit=async e=>{e.preventDefault();const education=$('#profile-education').value.split('\n').map(line=>line.split('|').map(x=>x.trim())).filter(a=>a.some(Boolean)).map(a=>({period:a[0]||'',school:a[1]||'',detail:a[2]||''}));const next={name:$('#profile-name').value.trim(),englishName:$('#profile-english').value.trim(),motto:$('#profile-motto').value.trim(),intro:$('#profile-intro').value.trim(),bio:$('#profile-bio').value.trim(),quote:$('#profile-quote').value.trim(),education};try{const {error}=await db.from('site_settings').upsert({key:'home_profile',value:next,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;homeProfile=next;say('首页个人资料已保存');await render();}catch(err){say('保存失败：'+err.message);}};
 const df=$('#date-form');if(df){$('#date-add').onclick=()=>{df.reset();$('#date-id').value='';df.classList.remove('hidden');};$('#date-cancel').onclick=()=>df.classList.add('hidden');document.querySelectorAll('[data-date-edit]').forEach(b=>b.onclick=()=>{const d=adminDates[Number(b.dataset.dateEdit)];if(!d)return;$('#date-id').value=d.id;$('#date-title').value=d.title;$('#date-event').value=d.event_date;$('#date-description').value=d.description||'';$('#date-public').checked=!!d.is_public;df.classList.remove('hidden');});document.querySelectorAll('[data-date-delete]').forEach(b=>b.onclick=async()=>{const d=adminDates[Number(b.dataset.dateDelete)];if(!d||!confirm('确定删除这条重要日期吗？'))return;const {error}=await db.from('important_dates').delete().eq('id',d.id);if(error){say('删除失败：'+error.message);return;}say('日期已删除');await loadSideData();await render();});df.onsubmit=async e=>{e.preventDefault();const id=$('#date-id').value;const value={title:$('#date-title').value.trim(),event_date:$('#date-event').value,description:$('#date-description').value.trim(),is_public:$('#date-public').checked};try{let result;if(id)result=await db.from('important_dates').update(value).eq('id',id);else result=await db.from('important_dates').insert({...value,owner_id:currentUser.id});if(result.error)throw result.error;say('重要日期已保存');await loadSideData();await render();}catch(err){say('保存失败：'+err.message);}};}
 const af=$('#award-form');if(af){$('#award-add').onclick=()=>{af.reset();$('#award-id').value='';af.classList.remove('hidden');};$('#award-cancel').onclick=()=>af.classList.add('hidden');document.querySelectorAll('[data-award-edit]').forEach(b=>b.onclick=()=>{const a=adminAwards[Number(b.dataset.awardEdit)];if(!a)return;$('#award-id').value=a.id;$('#award-title').value=a.title;$('#award-issuer').value=a.issuer||'';$('#award-date').value=a.awarded_on||'';$('#award-image').value=a.image_path||'';$('#award-description').value=a.description||'';$('#award-public').checked=!!a.is_public;af.classList.remove('hidden');});document.querySelectorAll('[data-award-delete]').forEach(b=>b.onclick=async()=>{const a=adminAwards[Number(b.dataset.awardDelete)];if(!a||!confirm('确定删除这项荣誉吗？'))return;const {error}=await db.from('awards').delete().eq('id',a.id);if(error){say('删除失败：'+error.message);return;}say('荣誉已删除');await loadSideData();await render();});af.onsubmit=async e=>{e.preventDefault();const id=$('#award-id').value;const value={title:$('#award-title').value.trim(),issuer:$('#award-issuer').value.trim()||null,awarded_on:$('#award-date').value||null,image_path:$('#award-image').value.trim()||null,description:$('#award-description').value.trim(),is_public:$('#award-public').checked};try{if(value.image_path&&!/^https:\/\//i.test(value.image_path))throw new Error('证书图片地址必须使用 HTTPS。');const result=id?await db.from('awards').update(value).eq('id',id):await db.from('awards').insert({...value,owner_id:currentUser.id});if(result.error)throw result.error;say('荣誉记录已保存');await loadSideData();await render();}catch(err){say('保存失败：'+err.message);}};}
}
function socialAdminListMarkup(){return socialLinks.map((x,i)=>'<div class="social-admin-row"><div class="social-admin-identity">'+(x.icon_url?'<img src="'+escapeHTML(x.icon_url)+'" alt="">':'<span class="social-initial">'+escapeHTML((x.name||x.platform||'U').slice(0,1))+'</span>')+'<div><b>'+escapeHTML(x.name||x.platform)+'</b><small>'+escapeHTML(x.url||'')+'</small></div></div><span class="social-state">'+(x.is_public===false?'仅后台':'首页公开')+'</span><div class="social-row-actions"><button type="button" data-social-edit="'+i+'">编辑</button><button type="button" data-social-delete="'+i+'">删除</button></div></div>').join('')||'<p class="muted">还没有社交账号。点击“添加账号”开始配置。</p>';}
async function saveSocialLinks(){const {error}=await db.from('site_settings').upsert({key:'social_links',value:socialLinks,updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw error;await loadSideData();say('社交账号已保存');render();}
function wireSocialManager(){const form=$('#social-form');if(!form)return;const iconFile=$('#social-icon-file');if(iconFile)iconFile.onchange=async()=>{const file=iconFile.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以上传图标。');return;}if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)){say('图标须为 PNG、JPG、WebP 或 SVG，且不超过 2 MB。');iconFile.value='';return;}try{const ext=file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'')||'png';const path=currentUser.id+'/social/'+Date.now()+'.'+ext;const {error}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(error)throw error;$('#social-icon').value=db.storage.from('banners').getPublicUrl(path).data.publicUrl;say('平台图标已上传');}catch(err){say('图标上传失败：'+err.message);}finally{iconFile.value='';}};$('#social-add').onclick=()=>{form.classList.remove('hidden');$('#social-index').value='';$('#social-platform').value='github';$('#social-name').value='';$('#social-url').value='';$('#social-icon').value='';$('#social-order').value='10';$('#social-public').checked=true;};$('#social-cancel').onclick=()=>form.classList.add('hidden');document.querySelectorAll('[data-social-edit]').forEach(b=>b.onclick=()=>{const x=socialLinks[Number(b.dataset.socialEdit)];if(!x)return;form.classList.remove('hidden');$('#social-index').value=b.dataset.socialEdit;$('#social-platform').value=x.platform||'github';$('#social-name').value=x.name||'';$('#social-url').value=x.url||'';$('#social-icon').value=x.icon_url||'';$('#social-order').value=x.sort_order??10;$('#social-public').checked=x.is_public!==false;});document.querySelectorAll('[data-social-delete]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.socialDelete);if(!Number.isInteger(i)||!socialLinks[i])return;if(!confirm('确定删除这个社交账号吗？'))return;socialLinks.splice(i,1);try{await saveSocialLinks();}catch(e){say('保存失败：'+e.message);}});form.onsubmit=async e=>{e.preventDefault();const i=$('#social-index').value;const item={platform:$('#social-platform').value,name:$('#social-name').value.trim(),url:$('#social-url').value.trim(),icon_url:$('#social-icon').value.trim(),sort_order:Number($('#social-order').value)||0,is_public:$('#social-public').checked};try{const target=new URL(item.url);if(target.protocol!=='https:')throw new Error('社交主页链接必须使用 HTTPS 地址。');if(item.icon_url&&new URL(item.icon_url).protocol!=='https:')throw new Error('图标图片地址必须使用 HTTPS 地址。');if(i==='')socialLinks.push(item);else socialLinks[Number(i)]=item;await saveSocialLinks();}catch(err){say('保存失败：'+err.message);}};}
function wireButtons(){document.querySelectorAll('[data-view]').forEach(a=>a.onclick=e=>{e.preventDefault();setView(a.dataset.view)});document.querySelectorAll('[data-share]').forEach(b=>b.onclick=async()=>{const url=location.origin+location.pathname+'#'+currentView+'?post='+b.dataset.share;try{await navigator.clipboard.writeText(url);say('链接已复制')}catch{say(url)}});$('#home-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-compose')?.addEventListener('click',()=>open('#compose-dialog'));$('#oa-security')?.addEventListener('click',()=>open('#settings-dialog'));$('#oa-invite')?.addEventListener('click',()=>open('#invite-dialog'));wireHomepageManager();const preview=$('#home-photo-preview');if(preview)preview.innerHTML=homePhotoUrl?'<img src="'+escapeHTML(homePhotoUrl)+'" alt="当前首页照片">':'<span>尚未上传首页照片</span>';const photoInput=$('#home-photo-upload');if(photoInput)photoInput.onchange=async()=>{const file=photoInput.files?.[0];if(!file)return;if(!currentUser||!['owner','admin'].includes(currentRole)){say('只有 Owner / Admin 可以管理首页照片。');return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){say('请选择 JPG、PNG 或 WebP 图片，且不超过 5 MB。');photoInput.value='';return;}try{const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];const path=currentUser.id+'/homepage/family-'+Date.now()+'.'+ext;const {error:uploadError}=await db.storage.from('banners').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});if(uploadError)throw uploadError;const {data:urlData}=db.storage.from('banners').getPublicUrl(path);const {error:saveError}=await db.from('site_settings').upsert({key:'home_photo_url',value:urlData.publicUrl,updated_at:new Date().toISOString()},{onConflict:'key'});if(saveError)throw saveError;homePhotoUrl=urlData.publicUrl;say('首页照片已更新并公开展示');await render();}catch(err){say('照片上传失败：'+err.message);}finally{photoInput.value='';}};wireSocialManager();}
async function loadSideData(){if(!db)return;const {data:photoSetting}=await db.from('site_settings').select('value').eq('key','home_photo_url').maybeSingle();homePhotoUrl=typeof photoSetting?.value==='string'?photoSetting.value:'';const {data:socialSetting}=await db.from('site_settings').select('value').eq('key','social_links').maybeSingle();if(Array.isArray(socialSetting?.value))socialLinks=socialSetting.value;const {data:profileSetting}=await db.from('site_settings').select('value').eq('key','home_profile').maybeSingle();if(profileSetting?.value&&typeof profileSetting.value==='object')homeProfile={...homeProfile,...profileSetting.value};const {data:dates}=await db.from('important_dates').select('id,owner_id,title,event_date,description,is_public,created_at').order('event_date').limit(100);adminDates=dates||[];publicDates=adminDates.filter(d=>d.is_public===true);$('#date-list').innerHTML=publicDates.slice(0,4).map(d=>'<div class="mini-record"><div><b>'+escapeHTML(d.title)+'</b><small>'+escapeHTML(d.description||'')+'</small></div><time>'+dateText(d.event_date)+'</time></div>').join()||'<p class="muted">重要日期尚未添加。</p>';const {data:awards}=await db.from('awards').select('id,owner_id,title,issuer,awarded_on,image_path,description,is_public,created_at').order('awarded_on',{ascending:false}).limit(100);adminAwards=awards||[];publicAwards=adminAwards.filter(a=>a.is_public===true);$('#award-list').innerHTML=publicAwards.slice(0,4).map(a=>'<div class="mini-record"><div><b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+'</small></div><time>'+dateText(a.awarded_on)+'</time></div>').join()||'<p class="muted">荣誉记录将在这里展示。</p>';}
function setAuthTab(tab){
 authTab=tab;magicSent=false;$('#auth-otp').value='';
 document.querySelectorAll('[data-auth-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.authTab===tab));
 $('#password-label').classList.toggle('hidden',tab==='magic'||tab==='reset');
 $('#otp-label').classList.add('hidden');$('#auth-otp').required=false;
 $('#auth-password').required=tab==='signin'||tab==='signup';
 $('#auth-submit').textContent=({signin:'登录',signup:'创建账户',magic:'发送登录邮件',reset:'发送重置邮件'})[tab];
 $('#auth-note').textContent=({signin:'使用邮箱和密码登录。',signup:'注册后需要确认邮箱，确认链接会返回本站。',magic:'可先发送 Magic Link，也可在邮件到达后输入一次性验证码登录。',reset:'我们会向你的邮箱发送密码重置链接。'})[tab];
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
   if(!magicSent){
    result=await db.auth.signInWithOtp({email,options:{emailRedirectTo:CONFIG.siteUrl,shouldCreateUser:false}});
    if(!result.error){magicSent=true;$('#otp-label').classList.remove('hidden');$('#auth-otp').required=true;$('#auth-submit').textContent='验证邮件验证码';$('#auth-status').textContent='登录邮件已发送。您可以点击邮件中的链接，或在下方输入邮件中的验证码。';return;}
   }else{
    result=await db.auth.verifyOtp({email,token:$('#auth-otp').value.trim(),type:'email'});
   }
  }else{
   result=await db.auth.resetPasswordForEmail(email,{redirectTo:CONFIG.siteUrl+'?flow=recovery'});
   if(!result.error)$('#auth-status').textContent='密码重置邮件已发送，请打开邮件中的链接后设置新密码。';
  }
  if(result?.error)throw result.error;
  if(result?.data?.session){close('#auth-dialog');say('登录成功');await refreshSession();}
 }catch(err){$('#auth-status').textContent=err.message||'操作失败，请稍后重试。';}
 finally{$('#auth-submit').disabled=false;}
}
async function refreshSession(){
 if(!db)return;
 const {data}=await db.auth.getSession();currentUser=data.session?.user||null;currentRole='guest';
 if(currentUser){
  const {data:role}=await db.from('site_roles').select('role').eq('user_id',currentUser.id).maybeSingle();
  currentRole=role?.role||'member';
 }
 $('#auth-open').textContent=currentUser?'账户设置':'登录 / 注册';$('#admin-open').hidden=!(currentUser&&['owner','admin'].includes(currentRole));
 $('#rail-account .account-copy b').textContent=currentUser?.email||'UL’s Blog';
 $('#rail-account .account-copy small').textContent=currentUser?'已登录':'个人数字空间';
 await fetchPosts();await loadSideData();await render();
 if(currentUser&&new URLSearchParams(location.search).get('flow')==='recovery'&&!recoveryDialogOpened){
  recoveryDialogOpened=true;setTimeout(()=>open('#reset-complete-dialog'),120);
 }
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
async function composeSubmit(e){e.preventDefault();if(!currentUser)return open('#auth-dialog');const body=$('#post-body').value.trim();if(!body)return;const {error}=await db.from('posts').insert({author_id:currentUser.id,section:$('#post-section').value,title:$('#post-title').value.trim(),body,visibility:'public',status:'published',published_at:new Date().toISOString()});if(error){say('发布失败：'+error.message);return}$('#post-body').value='';$('#post-title').value='';close('#compose-dialog');say('记录已发布');await fetchPosts();setView($('#post-section').value);}
async function inviteSubmit(e){e.preventDefault();if(!currentUser)return;const {data:{session}}=await db.auth.getSession();try{const res=await fetch(CONFIG.url+'/functions/v1/invite-user',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':CONFIG.key},body:JSON.stringify({email:$('#invite-email').value.trim(),redirectTo:CONFIG.siteUrl})});const body=await res.json();if(!res.ok)throw new Error(body.error||'邀请失败');$('#invite-status').textContent='邀请邮件已发送。';$('#invite-email').value='';}catch(err){$('#invite-status').textContent=err.message;}}
function initSearch(){const run=q=>{const term=q.trim().toLowerCase();if(!term)return;const results=posts.filter(p=>((p.title||'')+' '+p.body).toLowerCase().includes(term));currentView='search';$('#page-title').textContent='搜索';$('#timeline').innerHTML='<header class="feed-header"><h1>搜索结果</h1><p>关键词：'+escapeHTML(q)+'</p></header>'+(results.length?results.map(postCard).join(''):'<div class="empty-state">没有找到匹配的公开记录。</div>');wireButtons();};$('#search-toggle').onclick=()=>$('#search-form').classList.toggle('hidden');$('#search-close').onclick=()=>$('#search-form').classList.add('hidden');$('#search-form').onsubmit=e=>{e.preventDefault();run($('#search-input').value)};$('#side-search-form').onsubmit=e=>{e.preventDefault();run($('#side-search').value)};}
async function recoverySubmit(e){
 e.preventDefault();
 const p=$('#recovery-password').value;
 if(p!==$('#recovery-password-confirm').value){$('#recovery-status').textContent='两次输入的密码不一致。';return;}
 try{
  const {error}=await db.auth.updateUser({password:p});if(error)throw error;
  $('#recovery-status').textContent='密码已更新，请使用新密码登录。';
  history.replaceState({},document.title,location.pathname+location.hash);
  $('#recovery-password').value='';$('#recovery-password-confirm').value='';
  setTimeout(()=>close('#reset-complete-dialog'),900);
 }catch(err){$('#recovery-status').textContent=err.message||'密码更新失败。';}
}
function init(){const splash=$('#splash');splash.addEventListener('animationend',()=>$('#app').classList.remove('is-hidden'),{once:true});setTimeout(()=>$('#app').classList.remove('is-hidden'),2150);document.querySelectorAll('[data-auth-tab]').forEach(b=>b.onclick=()=>setAuthTab(b.dataset.authTab));$('#auth-open').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');$('#admin-open').onclick=()=>setView('oa');$('#auth-form').onsubmit=authSubmit;$('#compose-open').onclick=()=>currentUser?open('#compose-dialog'):open('#auth-dialog');$('#compose-form').onsubmit=composeSubmit;$('#invite-form').onsubmit=inviteSubmit;$('#reset-complete-form').onsubmit=recoverySubmit;$('#rail-account').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');initSearch();securityHandlers();const hash=location.hash.replace('#','');if(hash==='profile'||hash==='thoughts'){history.replaceState({},document.title,location.pathname+'#home');currentView='home';}else if(names[hash])currentView=hash;setAuthTab('signin');db?.auth.onAuthStateChange(()=>{refreshSession()});refreshSession();window.addEventListener('hashchange',()=>{const v=location.hash.replace('#','');if(names[v])setView(v)});}
document.addEventListener('DOMContentLoaded',init);
})();