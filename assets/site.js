(() => {
'use strict';
const CONFIG={url:'https://wzpysyebbhordwkfwmaw.supabase.co',key:'sb_publishable_yMJlYGHOUwc7pBi6nWqZEg_8WWMHblV',siteUrl:'https://untholionleen.github.io/UntholionLeen/'};
const {createClient}=window.supabase||{};
const db=createClient?createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const $=s=>document.querySelector(s);
const names={home:'首页',thoughts:'思想',education:'教育',culture:'文化',affairs:'综合事务',library:'图书馆',profile:'关于 UL',oa:'管理后台',downloads:'下载中心'};
let currentView='home',currentUser=null,currentRole='guest',posts=[],publicDates=[],publicAwards=[],toastTimer,authTab='signin',reauthenticatedAt=0,reauthNonce='',reauthPending=false,magicSent=false,recoveryDialogOpened=false;
const say=(msg)=>{const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)};
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return Number.isNaN(d.getTime())?s:new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d)};
const open=(id)=>$(id).showModal();
const close=(id)=>$(id).close();
function setView(view){if(!names[view])view='home';currentView=view;location.hash=view;$('#page-title').textContent=names[view];document.querySelectorAll('[data-view]').forEach(a=>a.classList.toggle('active',a.dataset.view===view));render();window.scrollTo({top:0,behavior:'smooth'});}
function postCard(p){const section=names[p.section]||'记录';return '<article class="post"><img class="avatar" src="./assets/ul-mark.svg?v=2" alt="UL"><div class="post-content"><div class="post-meta"><strong>UL’s Blog</strong><small>@untholionleen · '+dateText((p.published_at||p.created_at||'').slice(0,10))+'</small></div><div class="post-category">'+section+'</div>'+(p.title?'<h3>'+escapeHTML(p.title)+'</h3>':'')+'<div class="post-body">'+escapeHTML(p.body)+'</div><div class="post-foot"><span>UL’s Blog · '+section+'</span><button type="button" data-share="'+escapeHTML(p.id)+'">分享链接</button></div></div></article>';}
function intro(view){const info={thoughts:['思想','记录观点、随笔、观察与持续形成的思考。'],education:['教育','保存课程笔记、学习方法、科研训练与成长轨迹。'],culture:['文化','整理阅读、古文、潮汕文化、艺术与创作。'],affairs:['综合事务','管理项目进展、计划安排、生活事务与工作记录。'],library:['图书馆','收纳文献、书籍、资料、链接与个人知识索引。']}[view];return '<header class="feed-header"><h1>'+info[0]+'</h1><p>'+info[1]+'</p></header>';}
async function fetchPosts(){if(!db){posts=[];return}let q=db.from('posts').select('id,author_id,section,title,body,created_at,published_at,visibility,status').eq('visibility','public').eq('status','published').order('published_at',{ascending:false}).limit(60);if(currentUser){const {data}=await db.from('posts').select('id,author_id,section,title,body,created_at,published_at,visibility,status').eq('author_id',currentUser.id).order('created_at',{ascending:false}).limit(40);const {data:pub}=await q;posts=[...(pub||[])];for(const p of (data||[]))if(!posts.some(x=>x.id===p.id))posts.push(p);posts.sort((a,b)=>new Date(b.published_at||b.created_at)-new Date(a.published_at||a.created_at));}else{const {data,error}=await q;if(error)console.warn(error);posts=data||[]}}

function calendarMarkup(){
 const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 const cells=Array.from({length:first},()=>'<span class="calendar-empty"></span>');
 for(let d=1;d<=days;d++)cells.push('<span class="calendar-day '+(d===now.getDate()?'today':'')+'">'+d+'</span>');
 return '<section class="content-block home-calendar"><div class="section-heading"><div><span class="eyebrow">CALENDAR</span><h2>日历</h2></div><span class="muted">'+y+'年'+(m+1)+'月</span></div><div class="calendar-grid calendar-week">'+['日','一','二','三','四','五','六'].map(x=>'<b>'+x+'</b>').join('')+'</div><div class="calendar-grid">'+cells.join('')+'</div><p class="muted calendar-note">公历日历 · 重要纪念日与倒计时可在管理后台维护。</p></section>';
}
function homeMarkup(){
 const education=[['2025.09 — 至今','天津仁爱学院','能源与化工学院 · 制药工程'],['2022.09 — 2025.06','汕头金南实验学校','中学阶段'],['2019.09 — 2022.06','汕头市广大实验学校','中学阶段'],['2013.09 — 2019.06','后宅镇中心小学','小学阶段']];
 const dates=publicDates.slice(0,3).map(d=>{const n=Math.ceil((new Date(d.event_date+'T00:00:00')-new Date(new Date().toDateString()))/86400000);return '<article class="countdown-card"><small>'+escapeHTML(d.title)+'</small><strong>'+Math.max(0,n)+'</strong><span>天</span><p>'+escapeHTML(d.description||dateText(d.event_date))+'</p></article>';}).join('');
 const awards=publicAwards.slice(0,6).map(a=>'<div class="award-line"><b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+(a.awarded_on?' · '+dateText(a.awarded_on):'')+'</small></div>').join('');
 const sections=[['思想','思想体系、经典阅读与个人思考','thoughts'],['教育','课程学习、科研训练与竞赛规划','education'],['文化','潮汕文化、阅读与文娱创作','culture'],['综合事务','个人发展、项目与综合服务','affairs'],['下载中心','办公软件、科研工具与授权资源','downloads'],['图书馆','文献、知识数据库与个人资料','library']];
 const timeline=education.map(x=>'<div class="timeline-item"><time>'+x[0]+'</time><b>'+x[1]+'</b><span>'+x[2]+'</span></div>').join('');
 const sitemap=sections.map(s=>'<a href="#'+s[2]+'" data-view="'+s[2]+'"><b>'+s[0]+'</b><small>'+s[1]+'</small></a>').join('');
 const recent=posts.slice(0,5).map(postCard).join('');
 return '<section class="home-profile"><div class="home-profile-copy"><span class="eyebrow">UL’S BLOG · PERSONAL SPACE</span><h1>吴兆宇 <span>UL</span></h1><h2>Untholion Leen</h2><p class="home-motto">“一份爱，一生情”</p><p>文名言自才，号玉兰居士，广东南澳人。学生，中国图学学会会员，潮汕文化传播者，道家思想研究者，古文爱好者，音乐与影像创作者。</p><p class="muted">关注细胞生物学、合成生物学与制药工程相关学习，也持续整理传统文化、科研资料与个人项目。</p><div class="home-actions"><a class="pill-white" href="#profile" data-view="profile">完整个人介绍</a><a class="pill-outline" href="https://github.com/untholionleen/UntholionLeen" target="_blank" rel="noopener">GitHub</a></div></div><div class="home-profile-mark"><img src="./assets/ul-mark.svg?v=2" alt="UL"></div></section>'+
 '<div class="home-grid"><div class="home-main-stack"><section class="content-block"><div class="section-heading"><div><span class="eyebrow">IMPORTANT DATES</span><h2>重要日期 · 倒计时</h2></div><span class="muted">动态更新</span></div><div class="countdown-grid">'+(dates||'<p class="muted">重要日期尚未公开。登录管理后台添加日期后，这里会自动显示倒计时。</p>')+'</div></section>'+
 '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">PROFILE</span><h2>个人经历</h2></div></div><div class="home-education">'+timeline+'</div><p class="home-motto-line">学道知山泮水，惟以知为先，方从归之道。</p></section>'+
 '<section class="content-block"><div class="section-heading"><div><span class="eyebrow">HONORS & AWARDS</span><h2>荣誉与成长</h2></div></div>'+(awards||'<p class="muted">荣誉证书和成长记录将在管理员录入并设置公开后展示。</p>')+'</section></div>'+
 '<div class="home-side-stack">'+calendarMarkup()+'<section class="content-block"><span class="eyebrow">CONTACT</span><h2>联系方式</h2><p>交流、合作与内容分享。</p><a class="contact-link" href="https://github.com/untholionleen" target="_blank" rel="noopener">GitHub · @untholionleen</a><p class="muted">其他社交账号与邮箱将在确认公开地址后添加。</p></section></div></div>'+
 '<section class="content-block home-sitemap"><div class="section-heading"><div><span class="eyebrow">SITE MAP</span><h2>探索 UL’s Blog</h2></div><span class="muted">六个内容空间</span></div><div class="section-links">'+sitemap+'</div></section>'+
 '<section class="section-intro"><h2>最近记录</h2><p>来自五个内容空间的最新公开发布</p></section>'+(recent||'<div class="empty-state"><h2>新的记录，正在等待被写下。</h2><p>登录后可发布公开内容，或在管理后台维护个人主页。</p><button class="pill-white" id="home-login">登录 / 注册</button></div>')+
 '<footer class="home-copyright">UL’s Blog · Copyright © 2026 Untholion Leen. All rights reserved.</footer>';
}
function downloadsMarkup(){
 const groups=[['办公软件','文档、表格、演示与协作工具'],['科研工具','数据分析、绘图、文献管理与实验辅助'],['创作工具','音视频剪辑、录屏与数字内容制作'],['游戏与模组','Steam 游戏库整理、Minecraft 模组与整合包'],['个人分享','由站点所有者上传并授权分享的文件']];
 const cards=groups.map(x=>'<a href="#library" data-view="library"><b>'+x[0]+'</b><small>'+x[1]+'</small></a>').join('');
 return '<header class="feed-header"><h1>下载中心</h1><p>集中整理常用办公软件、科研工具与个人授权分享资源。</p></header><section class="content-block"><h2>资源使用原则</h2><p>仅发布官方安装包、可信镜像或明确获得再分发授权的资源。每项资源应标注来源、版本、平台、文件大小、校验值、许可和核验日期。</p><p class="muted">目前尚未配置可公开下载的资源条目；后续由管理员在后台上传并审核。</p></section><div class="section-links">'+cards+'</div><section class="content-block"><h2>版权与安全</h2><p>不提供未经授权的商业软件、游戏本体、付费数据库镜像或绕过版权保护的下载。下载文件上线前应完成来源核验、恶意软件扫描与 SHA-256 校验。</p></section>';
}
async function render(){const timeline=$('#timeline');if(!db){timeline.innerHTML='<div class="empty-state">Supabase SDK 暂时不可用，请刷新页面。</div>';return}
if(currentView==='home'){timeline.innerHTML=homeMarkup();}
else if(currentView==='downloads'){timeline.innerHTML=downloadsMarkup();}
else if(currentView==='profile'){timeline.innerHTML='<section class="profile-hero"><div class="eyebrow">PROFILE / UL</div><h1>Untholion Leen</h1><p>文名言自才，号玉兰居士。学道知山泮水，惟以知为先，方从归之道。</p><div class="profile-facts"><span>UL’s Blog</span><span>潮汕文化</span><span>学习与研究</span></div></section><section class="content-block"><h2>关于我</h2><p>这里是个人综合数字空间。以学习、思考、文化与项目实践为主线，持续整理个人记录与知识成果。</p><p>关注方向包括细胞生物学、合成生物学、制药工程相关学习，以及潮汕文化、古文阅读、音乐与影像表达。</p></section><section class="content-block"><h2>教育经历</h2><div class="timeline-item"><time>2025.09 — 至今</time><b>天津仁爱学院</b><span>能源与化工学院 · 制药工程</span></div><div class="timeline-item"><time>2022.09 — 2025.06</time><b>汕头金南实验学校</b></div><div class="timeline-item"><time>2019.09 — 2022.06</time><b>汕头市广大实验学校</b></div><div class="timeline-item"><time>2013.09 — 2019.06</time><b>后宅镇中心小学</b></div></section><section class="content-block"><h2>关注与探索</h2><div class="tag-list"><span class="tag">细胞生物学</span><span class="tag">合成生物学</span><span class="tag">制药工程</span><span class="tag">潮汕文化</span><span class="tag">道家思想</span><span class="tag">古文阅读</span><span class="tag">音乐创作</span><span class="tag">影像表达</span></div></section>';}
else if(currentView==='oa'){if(!currentUser||!['owner','admin'].includes(currentRole)){timeline.innerHTML='<div class="empty-state"><h2>管理后台</h2><p>此区域仅对站点所有者和获授权管理员开放。</p><button class="pill-white" id="oa-login">登录 / 注册</button></div>';return}timeline.innerHTML='<header class="feed-header"><h1>管理后台</h1><p>个人内容管理与账户安全。</p></header><section class="content-block"><h2>内容管理</h2><p>通过发布窗口新增内容。你的公开记录会出现在相应板块；私密记录仅本人可见。</p><button class="pill-white" id="oa-compose">新建记录</button></section><section class="content-block"><h2>账户安全</h2><p>管理邮箱、重新验证身份、更新密码或退出账户。</p><button class="pill-outline" id="oa-security">打开安全设置</button></section>'+(currentRole==='owner'||currentRole==='admin'?'<section class="content-block"><h2>成员管理</h2><p>向可信任的协作者发送账户邀请。</p><button class="pill-outline" id="oa-invite">邀请成员</button></section>':'');}
else{const list=posts.filter(p=>p.section===currentView);timeline.innerHTML=intro(currentView)+(list.length?list.map(postCard).join(''):'<div class="empty-state"><div class="empty-mark">UL</div><h2>这里还没有公开记录。</h2><p>登录后可以在这个板块发布第一条内容。</p></div>');}
wireButtons();}
function wireButtons(){document.querySelectorAll('[data-view]').forEach(a=>a.onclick=e=>{e.preventDefault();setView(a.dataset.view)});document.querySelectorAll('[data-share]').forEach(b=>b.onclick=async()=>{const url=location.origin+location.pathname+'#'+currentView+'?post='+b.dataset.share;try{await navigator.clipboard.writeText(url);say('链接已复制')}catch{say(url)}});$('#home-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-login')?.addEventListener('click',()=>open('#auth-dialog'));$('#oa-compose')?.addEventListener('click',()=>open('#compose-dialog'));$('#oa-security')?.addEventListener('click',()=>open('#settings-dialog'));$('#oa-invite')?.addEventListener('click',()=>open('#invite-dialog'));}
async function loadSideData(){if(!db)return;const {data:dates}=await db.from('important_dates').select('title,event_date,description').eq('is_public',true).order('event_date').limit(12);publicDates=dates||[];$('#date-list').innerHTML=publicDates.slice(0,4).map(d=>'<div class="mini-record"><div><b>'+escapeHTML(d.title)+'</b><small>'+escapeHTML(d.description||'')+'</small></div><time>'+dateText(d.event_date)+'</time></div>').join()||'<p class="muted">重要日期尚未添加。</p>';const {data:awards}=await db.from('awards').select('title,issuer,awarded_on').eq('is_public',true).order('awarded_on',{ascending:false}).limit(12);publicAwards=awards||[];$('#award-list').innerHTML=publicAwards.slice(0,4).map(a=>'<div class="mini-record"><div><b>'+escapeHTML(a.title)+'</b><small>'+escapeHTML(a.issuer||'')+'</small></div><time>'+dateText(a.awarded_on)+'</time></div>').join()||'<p class="muted">荣誉记录将在这里展示。</p>';}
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
function init(){const splash=$('#splash');splash.addEventListener('animationend',()=>$('#app').classList.remove('is-hidden'),{once:true});setTimeout(()=>$('#app').classList.remove('is-hidden'),2150);document.querySelectorAll('[data-auth-tab]').forEach(b=>b.onclick=()=>setAuthTab(b.dataset.authTab));$('#auth-open').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');$('#admin-open').onclick=()=>setView('oa');$('#auth-form').onsubmit=authSubmit;$('#compose-open').onclick=()=>currentUser?open('#compose-dialog'):open('#auth-dialog');$('#compose-form').onsubmit=composeSubmit;$('#invite-form').onsubmit=inviteSubmit;$('#reset-complete-form').onsubmit=recoverySubmit;$('#rail-account').onclick=()=>currentUser?open('#settings-dialog'):open('#auth-dialog');initSearch();securityHandlers();const hash=location.hash.replace('#','');if(names[hash])currentView=hash;setAuthTab('signin');db?.auth.onAuthStateChange(()=>{refreshSession()});refreshSession();window.addEventListener('hashchange',()=>{const v=location.hash.replace('#','');if(names[v])setView(v)});}
document.addEventListener('DOMContentLoaded',init);
})();