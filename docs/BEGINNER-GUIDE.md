# UL’s Blog 新手操作指南（从零开始）

这份指南按“主账户尚未注册”的状态编写。请严格按顺序操作；不要提前运行 Owner SQL，也不要把任何 Secret / service_role 密钥发给别人。

## 0. 先认识三个地方

- **网站**：访客看到的页面。https://untholionleen.github.io/UntholionLeen/
- **GitHub**：保存网站文件、自动发布网站。https://github.com/untholionleen/UntholionLeen
- **Supabase**：账户登录、数据库、照片/图标存储和权限。https://supabase.com/dashboard/project/wzpysyebbhordwkfwmaw

您日常管理内容应在网站的 OA 管理后台完成；只有首次配置认证、隐私与 Owner 时才需要进入 Supabase。

## 1. 先设置网站回跳地址

1. 打开 Supabase 项目。
2. 左侧进入 **Authentication**。
3. 找到 **URL Configuration**。
4. 将 **Site URL** 设置为：
   `https://untholionleen.github.io/UntholionLeen/`
5. 在 **Redirect URLs** 中新增：
   `https://untholionleen.github.io/UntholionLeen/**`
6. 点击 Save changes。

这一步是为了让注册确认、Magic Link、邮箱变更和密码重置邮件安全地返回本站。不要加入不认识的域名。

## 2. 开启邮箱注册与验证

1. Authentication → **Providers**（部分界面显示 Sign In / Providers）。
2. 打开 **Email**。
3. 确认 Email provider 已启用。
4. 开启 **Confirm email**。用户注册后必须点击邮箱确认链接，不能跳过。
5. 保存。

您目前还没有主账户，所以现在先不要运行 Owner SQL。

## 3. 六份 HTML 邮件模板在哪里

进入 Authentication → **Email Templates**。每一种邮件都有独立模板，不能把六份 HTML 粘在同一个输入框里。对应 HTML 已放进本仓库：

| Supabase 模板 | 仓库中的 HTML 文件 |
|---|---|
| Confirm signup | [confirm-signup.html](supabase-email-templates/confirm-signup.html) |
| Invite user | [invite-user.html](supabase-email-templates/invite-user.html) |
| Magic link | [magic-link.html](supabase-email-templates/magic-link.html) |
| Change email address | [change-email.html](supabase-email-templates/change-email.html) |
| Reset password | [reset-password.html](supabase-email-templates/reset-password.html) |
| Reauthentication | [reauthentication.html](supabase-email-templates/reauthentication.html) |

操作方法：在 GitHub 打开对应 HTML 文件 → 点击 Raw → 全选并复制 → 回到 Supabase 对应模板 → 将完整内容粘贴到 Message / Body → 设置 Subject → Save。六份模板要分别操作。

模板中的 `{{ .ConfirmationURL }}`、`{{ .NewEmail }}`、`{{ .Token }}` 是 Supabase 自动替换的变量，请不要删掉，也不要把模板变量替换成自己的邮箱或网址。

**如果 Supabase 提示需要自定义 SMTP、模板权限或邮件发送服务：先停在这里。** 这不是您粘贴错误，而是当前项目/套餐的邮件服务限制。下一步要先配置可信邮件服务商的 SMTP。SMTP 用户名、密码和 API Secret 只能填写在 Supabase Dashboard 的 SMTP/Secrets 设置里，绝不能写入 GitHub 文件。

## 4. 注册您的主账户

1. 打开网站首页。
2. 点击右上角 **登录 / 注册**，切换到“注册”。
3. 使用您长期控制的邮箱注册。
4. 设置独立且足够强的密码，建议使用密码管理器生成。
5. 打开邮箱，点击 UL’s Blog 的确认邮件。
6. 回到网站，用刚才的邮箱和密码登录。

注册成功只代表您是普通 member，不会自动获得 Owner 权限。这是刻意的安全设计。

## 5. 首次设置 Owner（只做一次）

完成第 4 步、确认邮箱并登录后，再进行本步骤：

1. 打开 Supabase → 左侧 **SQL Editor**。
2. 点击 New query。
3. 在 GitHub 打开 [claim-first-owner.sql](supabase/claim-first-owner.sql)。
4. 复制全部 SQL，粘贴进 SQL Editor。
5. 只把 `REPLACE_WITH_YOUR_SIGNUP_EMAIL` 替换成您刚才已经验证的邮箱。
6. 点击 Run。
7. 查询结果必须显示您的邮箱和 role = owner。
8. 回到网站刷新页面，重新登录。右上角应出现“管理后台”。

如果提示已经存在 Owner、没有找到已验证账户或任何其他错误，请停止，不要重复尝试，不要随便给其他账户提权。把错误文字发给我即可。

## 6. 隐私保护：先按这几条做

- 浏览器代码只允许使用 Publishable Key。不要复制或公开 Secret API Key、service_role key、数据库密码、SMTP 密码。
- Authentication → Security and Protection：开启 **Leaked Password Protection**（泄露密码保护）。
- Supabase 控制台账户开启 MFA（多因素验证）。
- 不要公开身份证件、住址、私人手机号、私人邮箱、证书二维码、签名或家庭隐私。
- 首页照片和社交平台图标会公开显示。上传您与姥姥的合照前，请先确认姥姥同意公开展示。
- Storage 中 public bucket 的文件可被任何访问者读取；不要把私人照片或证件放进 public bucket。
- 不要为了让页面显示而把数据库表设置成“所有人可写”。RLS 必须保持开启。
- 邀请、提权、删除成员等高权限动作必须由服务端验证角色，不能只靠前端隐藏按钮。

## 7. OA 管理后台怎么用

完成 Owner 初始化并重新登录后：

1. 打开网站，点击右上角 **管理后台**。
2. **社交平台管理**：添加/编辑/删除 GitHub、Telegram、WeChat、Weibo、Douyin/TikTok、Bilibili、小红书；填写名称、HTTPS 主页地址、图标（上传或图标地址）、排序和是否公开。
3. **首页照片管理**：在您准备好合照后，选择 JPG / PNG / WebP 上传。首页照片版式保持不变，只替换照片内容。
4. **账户安全**：更换邮箱、重新验证身份、更新密码、退出登录。
5. **邀请成员**：只邀请可信任的人。协作者不要授予 Owner。

社交账号的“仅后台”状态不会显示在公开首页。平台名称、账号地址、图标和排序由 OA 保存，不需要手动改 HTML。

## 8. 这次已调整的公开页面

- 默认进入首页；访问旧的 #thoughts 会回到首页。
- “思想”不再作为公开导航栏目。
- 手机端主导航只显示图标，桌面端显示文字。
- 首页个人介绍旁不再显示多余的 UL 小标记；左侧品牌 Logo 保持正常大小。
- 启动动画中的 UL 放大约 200% 后淡出，不做全屏铺满。
- 字体优先使用 Inter + Noto Sans SC，并提供 Windows/macOS/Linux 常见中文字体回退；系统没有网络字体时仍可正常显示。
- 首页家庭照片区域保留原有布局，等待您准备好照片后再替换。

## 9. 后续模块交付原则

完整数字门户会逐项交付：个人主页与 OA、教育、文化、综合事务、图书馆、下载中心、内容与媒体管理、成员与权限管理、审计与备份、移动端/PWA。每个模块都需要有可用页面、OA 管理入口、权限规则和验收测试；未完成的功能不会标成“已完成”。
