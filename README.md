# UL’s Blog

UL’s Blog 是以个人主页为入口的综合数字门户和个人办公工作台，目标是把个人展示、知识整理、学习资源、文化项目、事项办理和私人协作整合在一个安全、可维护的系统中。

- **网站：** https://untholionleen.github.io/UntholionLeen/
- **GitHub：** https://github.com/untholionleen/UntholionLeen
- **分支：** main
- **前端托管：** GitHub Pages + GitHub Actions
- **认证 / 数据库 / 文件：** Supabase
- **用户端视觉：** 黑白 X 风格信息流，桌面三栏、手机底部图标导航
- **OA 视觉：** 与用户端统一的黑色/石墨灰工作台，按事项、审核、内容、组织和系统安全分区
- **PWA：** 已配置 Web App Manifest、Service Worker、离线静态外壳和 UL App 图标

> 本项目采用原创代码和界面实现，借鉴 X、Telegram 和政务服务产品的信息架构与交互方法；不复制其专有源代码、商标或素材，也不冒充政府服务平台。

## 网站栏目

| 栏目 | 内容方向 |
|---|---|
| 首页 | 个人介绍、日历、重要日期、倒计时、教育经历、荣誉、网站地图和公开联系方式 |
| 社交动态 | 个人动态、关注关系、讨论与内容分享 |
| 教育 | 小学、中学、高等、继续教育；课程、科研训练、竞赛和证书 |
| 文化 | 潮汕文化、文旅、智慧课程、音乐发行、写作和视频创作 |
| 综合事务 | 企业建设、个人发展、综合服务、在线事项申请与津缘 |
| 图书馆 | 知识数据库、开放资源、期刊报纸、个人知识库 |
| 下载中心 | 办公软件、科研工具、创作工具、游戏模组与经授权分享文件 |
| 消息 / 通知 | 私聊、群组、频道、附件消息、关注、评论和系统通知 |

每个主要栏目都可在 OA 页面树中建立独立分页。现有 Supabase 页面树和历史内容保留，不通过清空数据库来重建。

## 前台能力

已接入：
- 个人主页与可视化主页配置。
- 页面树、动态子页面、区块编辑、回收站和草稿。
- 文章发布、富文本内容、附件与外部分享。
- 用户公开主页、关注/取消关注。
- 文章评论、点赞、收藏、转发；动态卡片展示浏览、评论、转发、喜欢计数与相对/绝对发布时间。
- 富文本发布支持图片文件选择、剪贴板图片文件及 HTML 图片源识别、拖拽上传；上传失败会提示，不把未上传的图片伪装成成功。
- 站内通知和通知已读。
- 私聊、群组和频道创建；私密文本与附件消息；频道普通成员默认只读。
- 事项在线申请、唯一业务编号、办理状态历史、私有材料上传。
- 农历日历、重要日期、倒计时、荣誉证书与社交账号管理。

基础版本边界：
- 动态信息流已支持作者资料、图片预览、曝光浏览量、点赞、评论/回复、转发/引用转发、收藏和分享；剪贴板图片粘贴、拖拽和文件选择均进入上传流程。
- 私聊、群组、频道和附件具备成员 RLS 与实时消息更新；但消息正文目前以普通文本存储在数据库，**尚无端到端加密（E2EE）**。不得将其描述为 Telegram Secret Chat 等级的加密通信。
- 尚未达到 X / Telegram 全量功能；语音/视频通话、消息搜索、完整群组成员管理 UI、推送通知、多设备冲突合并、端到端密钥交换和加密备份仍未实现。
- 没有自动爬取全文、付费数据库镜像或绕过登录/付费限制的能力。
- 公开内容、业务服务和外链需逐一核验来源、版权、资质和隐私处理要求。

## OA 管理工作台

**LOGO 保护规则：** 当前站点 LOGO 的 SVG 文件、已配置图片地址、图形、颜色与比例均保持原样；品牌管理页只读展示 LOGO，不提供替换或上传入口。

入口：[管理总览](https://untholionleen.github.io/UntholionLeen/admin/index.html#oa)

| 管理模块 | 地址 |
|---|---|
| 管理总览 | `/admin/index.html#oa` |
| 首页 | `/admin/homepage.html#oa` |
| 个人资料 | `/admin/profile.html#oa` |
| 首页图片 | `/admin/homepage-media.html#oa` |
| 日历与倒计时 | `/admin/dates.html#oa` |
| 荣誉证书 | `/admin/awards.html#oa` |
| 社交账号 | `/admin/social.html#oa` |
| 品牌 | `/admin/brand.html#oa` |
| 网站栏目与页面 | `/admin/pages.html#oa` |
| 文章与内容 | `/admin/content.html#oa` |
| 媒体资源 | `/admin/media.html#oa` |
| 用户与成员 | `/admin/accounts.html#oa` |
| 事项办理 | `/admin/cases.html#oa` |
| 审核任务 | `/admin/reviews.html#oa` |
| 站内沟通管理说明 | `/admin/messages.html#oa` |
| 系统与安全 | `/admin/system.html#oa` |

建议角色：Owner、Admin、Section Manager、Reviewer、Auditor、Editor、Member、Guest。角色和业务域授权在 Supabase 可信表中控制；前端隐藏菜单不是安全边界，真实访问必须由 RLS 和受保护服务端流程再次判断。

详细规范见：
- [OA 2.0 管理与业务流程规范](docs/ADMIN-OPERATIONS-2.0.md)
- [部署状态、PWA 安装、账号和隐私设置](docs/DEPLOYMENT-2.0.md)
- [原始信息架构](docs/INFORMATION-ARCHITECTURE.md)
- [Auth 配置与安全验收](docs/SECURITY-AUTH.md)

## Supabase 数据与安全

Supabase Project Ref：`wzpysyebbhordwkfwmaw`

现有数据和页面未被清空。除原有 profiles、site_roles、posts、site_pages、site_page_revisions、site_editor_drafts、awards、important_dates、resources、media_assets、site_settings、audit_logs 等对象外，本轮新增：

- `site_role_grants`：按模块授权。
- `service_cases`、`service_case_events`、`service_case_documents`：事项和事件历史。
- `review_tasks`：审核任务。
- `consent_records`：处理目的与同意记录。
- `notifications`：私人通知。
- `user_follows`、`post_comments`、`post_reactions`、`user_blocks`：基础社交关系。
- `conversations`、`conversation_members`、`messages`：私聊/群组/频道基础数据。

上述新增公开 schema 表已开启 RLS。公开动态图片存储在 `site-media` 公共桶，任何获得图片 URL 的人都能读取，因此只上传允许公开的内容；私聊/群组附件与事项材料分别存储在 `conversation-files`、`case-documents` 等私有桶，按会话成员或事项参与权限校验。重要状态事件由数据库触发器写入，不允许普通客户端直接伪造事件历史。

安全顾问本轮已不再报告重复宽松策略；仍提示 **Leaked Password Protection Disabled**。需要在 Supabase Dashboard → Authentication → Security and Protection 中手动开启（如果当前套餐支持）。另有 unused-index 信息提示，因为新模块尚缺真实业务流量，不能仅凭“未使用”就删除索引。

前端只使用 Publishable Key。禁止把 Secret API Key、旧 service_role key、数据库密码、SMTP 凭据或 GitHub Token 写入前端文件或公开仓库。

## PWA 与多端

PWA 文件：
- `manifest.webmanifest`
- `service-worker.js`
- - `assets/ul-mark.svg`

可在 Chrome / Edge 安装为桌面应用；Android Chrome 可添加到主屏幕；iOS Safari 可通过分享菜单添加到主屏幕。PWA 启动图标统一使用受保护的 `assets/ul-mark.svg`；离线只缓存静态应用外壳，Supabase 账户、资料、消息、上传和事项办理仍需联网。

当前未构建 Windows EXE、macOS DMG、Android APK/AAB、iOS IPA 或 ISO。原生包还需要深链 Auth 回调、应用签名/证书、商店设置、权限声明和真实设备测试。ISO 属于启动盘/操作系统镜像，不是常规网页应用发行格式。

## 部署与验证

- Pages 工作流：`.github/workflows/pages.yml`
- 自动验证：`.github/workflows/validate.yml`
- 静态验收：`scripts/smoke-check.mjs`

推送到 `main` 后，应同时看到 validate 和 GitHub Pages Deploy 成功。用户登录、邮件投递、角色越权、群组消息、移动设备安装等还需真实测试账户和设备进行端到端验收。

## 隐私与合规边界

- 不公开身份证件、完整身份证号、家庭地址、银行卡资料或非必要个人信息。
- “津缘”属于敏感个人资料场景，真实采集前需单独完成隐私说明、同意机制、举报/拉黑、审核、删除与保留期限设计。
- 企业代理、税务服务、证照办理、知识产权代理等须明确真实资质、服务合同、授权边界、收费规则和投诉渠道。
- 不建立未经授权的 Z-Library、Anna’s Archive 或付费数据库镜像，不分发商业软件/游戏本体，不绕过版权和访问控制。
- 不承诺绝对防 AI、绝对防篡改或绝对防入侵；采用最小权限、RLS、输入校验、服务端权限、审计、备份和恢复演练。

**UL’s Blog — A personal digital space for thoughts, learning, culture, work and knowledge.**
