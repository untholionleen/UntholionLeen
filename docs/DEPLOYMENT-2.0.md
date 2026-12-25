# UL’s Blog 2.0 — 部署状态与用户操作指南

更新日期：2026-12-25

## 1. 线上入口

- 用户门户：https://untholionleen.github.io/UntholionLeen/
- OA 管理总览：https://untholionleen.github.io/UntholionLeen/admin/index.html#oa
- 事项办理：https://untholionleen.github.io/UntholionLeen/admin/cases.html#oa
- 审核与复核：https://untholionleen.github.io/UntholionLeen/admin/reviews.html#oa
- 站内沟通管理说明：https://untholionleen.github.io/UntholionLeen/admin/messages.html#oa
- GitHub 仓库：https://github.com/untholionleen/UntholionLeen

网站由 GitHub Pages 提供静态页面，Supabase 负责身份认证、数据库、文件和实时消息。浏览器端只使用 Publishable Key；任何 Secret / service_role key、SMTP 密码和 GitHub Token 都不得写入静态前端。

## 2. 本轮已接入的前台能力

- X 风格黑色个人主页、思想/教育/文化/综合事务/图书馆/下载中心导航。
- 消息与通知入口。
- 公开用户主页、关注/取消关注。
- 文章评论、点赞、收藏与外部分享。
- 私聊、群组、频道创建；频道成员默认为只读。
- 私密会话消息、附件上传与短时签名 URL。
- 综合事务在线申请、事项编号、申请列表、办理事件历史、私有材料上传。
- 日历、倒计时、荣誉、个人资料、社交媒体、页面和媒体管理继续使用现有 OA 编辑器。

注意：私信目前是基础文本/附件消息，没有端到端加密、语音/视频通话、消息搜索、撤回编辑的完整客户端体验、跨端推送和群组成员管理界面。群聊/频道是基础版本，非 Telegram 全量复刻。

## 3. OA 管理工作台

OA 使用蓝白工作台视觉，与用户端黑色信息流分离。当前入口：

| 功能 | 入口 |
|---|---|
| 管理总览 | /admin/index.html#oa |
| 首页 | /admin/homepage.html#oa |
| 个人资料 | /admin/profile.html#oa |
| 首页照片 | /admin/homepage-media.html#oa |
| 日历/倒计时 | /admin/dates.html#oa |
| 荣誉/证书 | /admin/awards.html#oa |
| 社交账号 | /admin/social.html#oa |
| 品牌 | /admin/brand.html#oa |
| 栏目与页面 | /admin/pages.html#oa |
| 文章与内容 | /admin/content.html#oa |
| 媒体与文件 | /admin/media.html#oa |
| 用户与成员 | /admin/accounts.html#oa |
| 事项办理 | /admin/cases.html#oa |
| 审核任务 | /admin/reviews.html#oa |
| 消息治理说明 | /admin/messages.html#oa |
| 系统与安全 | /admin/system.html#oa |

权限由 Supabase RLS 再次验证，不以隐藏按钮作为安全边界。Owner/Admin 拥有较高权限；Section Manager 只能进入事项队列；Reviewer 查看分派给自己的审核任务；Auditor 目前只有只读系统入口。业务域 grant 已有数据库表与 Owner 授权表单，但仍需要将每项内容编辑动作进一步映射到业务域授权后才能作为完整的栏目授权系统。

## 4. 事项流程

用户在“综合事务”页面提交申请，生成 UL 编号。用户可查看自己的事项、办理历史和补充材料。办理人/管理员可更新状态与分派人员。审核任务由 Owner/Admin 创建并指派给审核人员。

状态包括：草稿、已提交、已受理、办理中、待补材料、待审核、已退回、已拒绝、已办结、已撤回、已归档、已取消。

注意：此平台是个人工作台，不是政府政务系统、电子税务局或任何行政机关系统；不代替政府机构的正式受理结果。收费、企业代理、税务代理、证照办理、相亲交友等业务启用前，必须另行核验法律资质、合同、隐私告知和投诉流程。

## 5. 文件与隐私

- 事项材料：私有 Storage bucket `case-documents`，路径按事项和上传人隔离。
- 会话附件：私有 Storage bucket `conversation-files`，只有会话成员可读取。
- 证书、个人资料、企业材料、津缘资料不得放到公开 bucket。
- 前端不要收集完整身份证号、银行账户密码或无关健康/身份信息。
- 敏感业务应按独立目的告知、最小字段采集、明确保留期、访问记录和删除请求建设。
- 不承诺绝对防 AI、绝对防篡改或绝对防入侵。安全依赖 RLS、最小权限、服务端校验、速率限制、备份、审计和恢复演练。

## 6. Supabase 当前需要人工完成的设置

项目 URL / Redirect URLs 应允许：
- Site URL: `https://untholionleen.github.io/UntholionLeen/`
- Redirect URL: `https://untholionleen.github.io/UntholionLeen/**`

请在 Supabase Dashboard → Authentication → Security and Protection 检查并开启 Leaked Password Protection（如当前套餐支持）。当前顾问仍提示这项关闭；这不是数据库 SQL 可以代替的 Auth Dashboard 设置。

此外，请检查 Email Provider、Confirm sign up、六类邮件模板与 SMTP 发件域名。必须用测试账户逐项验证注册确认、邀请、Magic Link/OTP、邮箱变更、密码恢复与重新验证。仅凭前端有入口不能算真实邮件已验收。

Supabase Dashboard：
https://supabase.com/dashboard/project/wzpysyebbhordwkfwmaw

## 7. PWA 安装

当前提供 Manifest 与 Service Worker，可将网页安装为 PWA：
- Windows / macOS：用 Edge 或 Chrome 打开网站，在地址栏的安装图标或浏览器菜单选择“安装此站点为应用”。
- Android：Chrome 菜单 → 添加到主屏幕 / 安装应用。
- iPhone / iPad：Safari 分享 → 添加到主屏幕。

离线能力只缓存网站外壳和静态文件；身份认证、数据库、文件上传、消息和事项办理仍需要互联网连接。Service Worker 不缓存 Supabase API 响应。

## 8. 原生桌面 / iOS / Android / ISO 的边界

PWA 是本轮已经配置的跨平台安装方式。Windows 原生 EXE、macOS DMG、Linux AppImage、Android APK/AAB 和 iOS IPA 需要额外打包、签名、隐私权限声明、深链登录回调和应用商店配置。ISO 是启动盘/操作系统镜像，不是普通网站安装包，不应把网页仓库直接打成 ISO 后宣称可用。

不要在未配置签名证书、应用商店账号、深链回调与安全评审前，把任何本地壳包当成正式生产发行版。

## 9. 发布验收

每次 main 更新需通过：
1. JavaScript 语法检查。
2. 静态 smoke tests（入口文件、OA 路由、PWA Manifest、缓存版本、核心交互钩子）。
3. GitHub Pages 构建与部署成功。
4. 桌面 Chrome / Edge 实测。
5. iOS Safari 与 Android Chrome 实测。
6. Guest、Member、Reviewer、Admin、Owner 权限边界实测。
7. 私有材料、会话附件与越权下载测试。

本轮并未使用生产用户账户执行完整端到端浏览器登录与消息对话测试，因此将真实邮箱流转、首个用户登录、多人消息协作和移动设备安装标记为“需账户实测”，而不是虚报通过。
