# UL’s Blog

**UL’s Blog** 是一个以个人主页为入口的综合数字门户，融合个人展示、思想与学习记录、文化内容、综合事务、资源下载、知识图书馆和受权限保护的管理工作区。

- **品牌名称：** UL’s Blog
- **GitHub 仓库：** https://github.com/untholionleen/UntholionLeen
- **线上地址：** https://untholionleen.github.io/UntholionLeen/
- **代码分支：** `main`
- **静态托管：** GitHub Pages + GitHub Actions
- **身份、数据库与文件：** Supabase
- **品牌标识：** 透明底白色 UL 几何字母组合，图形在启动页中水平、垂直居中
- **界面语言：** 简体中文为主，必要处保留英文品牌信息

> 本项目采用原创实现，参考现代微型博客产品的信息组织和交互惯例。它不是 X Corp 或 Telegram 的官方产品，不使用其商标、专有素材或未经授权的源代码。

## 项目定位

UL’s Blog 不只是一个个人介绍页，也不是单一的博客。它希望把公开展示、知识整理、学习资源、项目事务和个人办公入口整合到同一个站点中。

设计原则：

1. **首页即个人主页。** 进入网站首先看到个人介绍、重要日期、日历、经历、荣誉、网站地图和公开联系方式。
2. **内容分区清楚。** 主导航使用文字标签；桌面端采用三栏信息布局，移动端改为单栏信息流与底部导航。
3. **X 式黑白视觉。** 黑色主背景、白色文字、灰色辅助信息、细分隔线和克制的动效；不以图标代替主要栏目名称。
4. **移动端优先兼容。** 不依赖特殊字体图标；主要操作支持触屏、键盘和窄屏。
5. **隐私默认谨慎。** 个人资料、纪念日、证书、联系方式和文件必须经过公开范围确认。
6. **管理不要求写代码。** OA 管理工作区逐步采用结构化表单、预览、审核、版本记录和回收站。
7. **静态前端与受控后端分离。** GitHub Pages 只提供静态页面；Supabase 负责身份认证、数据库、存储与受保护的 Edge Functions。

## 网站栏目

| 栏目 | 主要内容 |
| --- | --- |
| 首页 | 个人介绍、日历、重要日期/倒计时、教育经历、荣誉、网站地图、联系方式、最近动态 |
| 思想 | 总体思想与精神内核、中华优秀思想、经典阅读与个人思考 |
| 教育 | 小学教育、中学教育、高等教育、继续教育、课程、科研训练和竞赛信息 |
| 文化 | 潮汕文化、文旅与智慧课程、音乐发行、写作、影像和知识产权记录 |
| 综合事务 | 企业建设、个人发展、综合服务和项目事务 |
| 下载中心 | 办公软件、科研工具、创作工具和获得授权的个人分享资源 |
| 图书馆 | 知识数据库、期刊文献、开放资源、阅读笔记与个人知识索引 |
| 管理后台 | 仅所有者和获授权管理员可见；OA 管理能力整合在此，不作为普通公开栏目 |

详细页面树与内容边界见 [网站信息架构](docs/INFORMATION-ARCHITECTURE.md)。

## 首页内容来源与公开范围

首页的个人介绍与栏目结构参考用户提供的《灵感渲染图.pptx》及其后续设计资料。包括：

- “一份爱，一生情”主题与个人姓名、英文项目名；
- 个人简介、身份/兴趣介绍、教育经历与个人格言；
- 重要日期、倒计时、荣誉证书；
- 网站地图、联系方式与版权信息。

PPT 是内容来源，不代表所有字段都必须公开。出生日期、详细学校经历、企业任职、私人邮箱、社交二维码和证书原件等信息应逐项确认后再公开。未配置的社交账号不会以虚构链接代替。

## 视觉与交互

- 黑色画布、白色 UL 标识和文字优先导航。
- 桌面端三栏布局：左侧栏目导航、中间主要内容、右侧辅助信息。
- 手机端单栏内容，底部主导航仅显示六个栏目图形图标（含下载中心），并保留 aria-label 与 title 辅助识别；桌面端保留文字导航。
- 启动动画：黑底白色 UL 居中静止约 1 秒，随后整体尺寸放大约 200% 并淡出，再进入网站；尊重系统减少动态效果设置。
- 公开内容以信息流形式呈现；后续可扩展评论、回复、收藏、通知和私信等社交功能。

## 技术架构

- **Frontend:** HTML, CSS, JavaScript
- **Auth / Database / Storage:** Supabase
- **Static hosting:** GitHub Pages
- **CI/CD:** GitHub Actions
- **Public browser key:** Supabase Publishable Key only

GitHub Pages 不运行私有 Node 服务，也不能隐藏浏览器端配置。所有访问控制必须由 Supabase RLS 和经过验证的 Edge Functions 实施。

## Authentication 六项流程

前端提供以下账户入口，正式启用还依赖 Supabase Dashboard 的 Auth URL、邮件模板、邮件发送服务和真实邮箱测试：

1. Confirm sign up — 注册后确认邮箱。
2. Invite user — 由所有者/管理员邀请成员，调用受保护的 `invite-user` Edge Function。
3. Magic link or OTP — 邮件登录链接或一次性验证码。
4. Change email address — 修改邮箱并按项目设置完成验证。
5. Reset password — 邮件找回并设置新密码。
6. Reauthentication — 敏感操作前重新验证身份。

配置和验收清单见 [Authentication 与安全说明](docs/SECURITY-AUTH.md)。

## Supabase 当前状态

项目 Ref：`wzpysyebbhordwkfwmaw`

Project URL：`https://wzpysyebbhordwkfwmaw.supabase.co`

目前已检查到的数据库表包括：

- `profiles`
- `site_roles`
- `posts`
- `resources`
- `awards`
- `important_dates`
- `site_settings`
- `audit_logs`

上述公开 schema 表已启用 RLS。Storage 当前有 avatars、banners、certificates、documents、resources 等桶，其中证书、文档和资源桶为私有桶。后续新增表、视图、RPC 或存储策略时，必须逐项检查权限。

当前检测到一个已登记角色为 `member`。这不等于已完成站点所有者引导；首次正式登录后，必须确认该账号确属站点所有者，再授予 `owner` 角色。不能仅凭前端隐藏按钮作为权限保护。

### 密钥安全

浏览器只使用 Publishable Key。严禁提交或公开：

- Supabase Secret API Key；
- 旧版 `service_role` key；
- 数据库密码；
- SMTP 凭据；
- GitHub Personal Access Token 或其他私密令牌。

## 本轮新增：可视化内容管理与宣传分享

- [内容搭建器与分享指南](docs/CONTENT-BUILDER-AND-SHARING.md)：页面层级、图形化区块、3/5/8/10/全部分页、媒体上传、回收站、文章/页面/文件分享。
- [Logo 源文件与海报使用指南](docs/LOGO-AND-PROMOTION.md)：官方 SVG 路径、原始文件地址与海报排版建议。
- 页面可在 OA 中新增、编辑、发布、移入回收站和恢复；旧页面数据保留。
- 新增 Supabase Edge Function `share`：只为已公开页面、公开文章和公开媒体生成社交预览元数据，不提供写入能力。
- 文章发布以数据库返回新记录为成功依据；前台有手动刷新、Realtime 订阅和页面重新聚焦同步。
- 首页/站点品牌可编辑名称、简介、Logo、启动动画倍率和时长。

分享解析服务：
`https://wzpysyebbhordwkfwmaw.supabase.co/functions/v1/share`

## GitHub Pages 部署

仓库已配置 `.github/workflows/pages.yml`：

- 推送到 `main` 后触发构建与部署；
- 先检查浏览器 JavaScript 语法；
- 上传静态站点并发布到 GitHub Pages。

仓库 Settings → Pages 的 Source 应选择 **GitHub Actions**。只有 Actions 的 build 和 deploy 均成功，才可认定该版本已上线。

## 安全与合规边界

- RLS 必须结合所有权或角色判断，不能只写“已登录即可访问”。
- 授权角色不得保存在可由用户自行修改的 user_metadata 中。
- 邀请、角色变更和其他特权操作必须在受保护的 Edge Function 中执行。
- 私有文件必须使用私有 Storage bucket，并按需生成短时签名链接。
- 审计日志不能由普通用户任意伪造；高权限操作应由受信任的服务端记录。
- 不镜像或分发未经授权的付费数据库、商业软件、游戏本体或受版权保护资源。
- 不承诺“绝对防入侵”或“绝对防篡改”；目标是最小权限、输入校验、RLS、审计、备份、恢复和持续测试。

## 分阶段建设

- **第一阶段：** 黑白 X 式响应式前端、UL 启动动画、个人主页、五个主要内容空间、Supabase 基础认证。
- **第二阶段：** 首页内容的可视化管理（个人资料、照片、日期/倒计时、荣誉、社交平台），见 [主页 OA 管理指南](docs/PHASE-2-HOMEPAGE-GUIDE.md)。
- **第三阶段：** 五大内容模块的详细子页面与资源目录。
- **第四阶段：** OA 与媒体管理基础已接入；用户与角色管理、委派管理员、内容审核、版本历史、回收站和完整审计仍待验收。
- **第五阶段：** 基础 RLS 与 Storage 策略已检查；安全审计、无障碍、性能与多设备测试继续完善。
- **第六阶段：** PWA 规划，尚未完成发行。
- **第七阶段：** Android/iOS 与 Windows/macOS App 规划，尚未构建发行包。
- **第八阶段：** ISO/离线环境需单独定义操作系统与维护要求，尚未构建。

**UL’s Blog — A personal digital space for thoughts, learning, culture, work and knowledge.**


## 新手操作入口

- [从零开始的新手指南（注册、邮件模板、Owner、隐私、OA）](docs/BEGINNER-GUIDE.md)
- [第二阶段：主页 OA 管理操作指南](docs/PHASE-2-HOMEPAGE-GUIDE.md)
- [第三至第八阶段：可视化建站、媒体库、安全与多端发行](docs/PHASE-3-TO-8-IMPLEMENTATION.md)

- [Owner 首次初始化](docs/supabase/OWNER-SETUP.md)
- [Auth 邮件模板与配置步骤](docs/supabase/EMAIL-SETUP.md)
- [隐私与安全检查表](docs/supabase/PRIVACY-SECURITY.md)
- [六份可复制 HTML 邮件模板](docs/supabase-email-templates/README.md)

照片管理位于 OA 的“首页照片管理”。首页照片使用公开横幅存储；请只上传明确同意公开的家庭合照。


## 管理工作区改进（2026-12-25）

本轮改动先在独立分支中验证，正式合并前不会影响线上站点：

- 备份分支：`backup/pre-admin-rebuild-20261225`
- 独立管理入口：`/admin.html#oa`
- 页面编辑草稿：浏览器本地自动暂存，重新进入编辑器时可选择恢复。
- 页面树：按一级栏目分组，支持检索，父级选择限制在一级/二级。
- 外部链接与资源：内容链接接受 HTTP/HTTPS；HTTPS 页面中的 HTTP 媒体可能受浏览器混合内容策略限制。
- 变更评审：GitHub Pull Request #2，需通过检查后再合并。


## 独立管理后台（2026-12-25）


管理后台采用独立静态页面地址；每一项主要管理功能均有自己的入口：

| 功能 | URL |
| --- | --- |
| 管理总览 | `/admin/index.html#oa` |
| 首页管理入口 | `/admin/homepage.html#oa` |
| 个人资料 | `/admin/profile.html#oa` |
| 首页图片 | `/admin/homepage-media.html#oa` |
| 日历与倒计时 | `/admin/dates.html#oa` |
| 荣誉与证书 | `/admin/awards.html#oa` |
| 社交账号 | `/admin/social.html#oa` |
| 品牌设置 | `/admin/brand.html#oa` |
| 网站结构与分页 | `/admin/pages.html#oa` |
| 文章与内容 | `/admin/content.html#oa` |
| 媒体与文件 | `/admin/media.html#oa` |
| 账户与成员 | `/admin/accounts.html#oa` |
| 系统与安全 | `/admin/system.html#oa` |

管理后台现在采用独立静态页面入口，共用认证、数据访问与组件：

| 管理页面 | URL |
| --- | --- |
| 总览 | `/admin/index.html#oa` |
| 首页管理 | `/admin/homepage.html#oa` |
| 网站结构与分页 | `/admin/pages.html#oa` |
| 文章与内容 | `/admin/content.html#oa` |
| 媒体与文件 | `/admin/media.html#oa` |
| 账户与成员 | `/admin/accounts.html#oa` |
| 系统与安全 | `/admin/system.html#oa` |

所有管理页面共用主站的 Supabase 会话；入口可直接访问，但页面内容仍需有效登录，且用户角色必须为 `owner` 或 `admin`。隐藏导航不构成安全边界，最终权限由数据库 RLS 决定。

### 页面结构管理

父级选择器按一级栏目分组，展示一级与其下的二级栏目；可通过检索框过滤名称。新建/编辑页面可选择顶级栏目或二级目录，页面列表仍支持按标题、路径和简介检索、分页及回收站恢复。

### 编辑器：本地 + 云端草稿

页面编辑器输入时先同步写入浏览器本地 `localStorage`，随后延迟约 1.2 秒尝试同步到 Supabase 的 `public.site_editor_drafts` 表。

- 草稿键按用户和页面区分。
- 云端表启用 RLS，登录用户只能读取、写入和删除自己的草稿。
- 打开页面编辑器时，会比较本机与云端更新时间，并询问是否恢复较新的草稿。
- 切换站点页面、切换浏览器标签或关闭页面前，会触发即时本地暂存与云端同步尝试。
- 正式保存页面后，对应本地与云端草稿会清理。
- 如果网络中断，本机草稿仍可恢复；云端同步状态会明确显示为未完成。

此机制降低意外丢失风险，但并不保证浏览器崩溃、设备损坏或清除网站数据后仍可恢复本机副本。

SQL 参考文件：[`supabase/sql/site_editor_drafts.sql`](supabase/sql/site_editor_drafts.sql)。

### HTTP / HTTPS 外部内容

页面链接、资源卡片、图片组和富文本链接支持 `http://` 与 `https://` 地址。打开外部链接时使用新窗口和 `noopener noreferrer`。

**安全限制：** 本站 GitHub Pages 使用 HTTPS。现代浏览器可能阻止 HTTPS 页面直接加载 HTTP 图片、音频、视频或 iframe（混合内容）。因此，HTTP 文档建议作为外部链接或下载项，而不是保证在本站内嵌预览。HTTP 本身不提供传输加密，不建议用于登录、私人资料、支付或其他敏感流程。

### 自动化检查

GitHub Actions 的 `validate.yml` 在功能分支推送和针对 `main` 的 Pull Request 中运行：

- `node --check assets/site.js`
- `node scripts/smoke-check.mjs`
- 检查七个独立管理页面是否存在。

这些是静态与结构检查，不代替真实浏览器的登录、编辑、上传、邮件和移动端验收。
