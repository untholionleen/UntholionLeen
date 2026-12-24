# UL’s Blog — Supabase 邮件与登录配置

## 项目入口
- Authentication URL 配置：https://supabase.com/dashboard/project/wzpysyebbhordwkfwmaw/auth/url-configuration
- Authentication Providers：https://supabase.com/dashboard/project/wzpysyebbhordwkfwmaw/auth/providers
- Email Templates：https://supabase.com/dashboard/project/wzpysyebbhordwkfwmaw/auth/templates

## 第一步：URL 配置
在 Authentication → URL Configuration：
- Site URL：`https://untholionleen.github.io/UntholionLeen/`
- Redirect URLs：添加 `https://untholionleen.github.io/UntholionLeen/**`
- 保存后确认没有把测试域名或不认识的域名加入 allow list。

## 第二步：邮箱注册验证
在 Authentication → Providers → Email：
- 开启 Email provider。
- 开启 Confirm email（要求注册者验证邮箱）。
- 不要关闭邮箱验证来图省事。
- Magic link / OTP 可以保留；网站已经有邮件登录入口。

## 第三步：粘贴 HTML 邮件模板
打开 Authentication → Email Templates。逐项打开对应模板，将本仓库中同名 HTML 文件的完整内容粘贴到 Message / Body，并设置下列 Subject：

| Supabase 模板 | Subject 建议 | 对应文件 |
|---|---|---|
| Confirm sign up | 确认您的 UL’s Blog 邮箱 | `confirm-signup.html` |
| Invite user | 您收到 UL’s Blog 站点邀请 | `invite-user.html` |
| Magic link | UL’s Blog 安全登录链接 | `magic-link.html` |
| Change email address | 确认 UL’s Blog 新邮箱 | `change-email.html` |
| Reset password | 重置您的 UL’s Blog 密码 | `reset-password.html` |
| Reauthentication | UL’s Blog 身份验证代码：{{ .Token }} | `reauthentication.html` |

注意：
- 这些模板使用 Supabase 官方变量：`{{ .ConfirmationURL }}`、`{{ .NewEmail }}`、`{{ .Token }}`。
- Reauthentication 使用 OTP，不是确认链接。
- 修改后务必用一个您能收信的测试邮箱逐项测试注册、邀请、魔法链接、邮箱变更、密码重置和敏感操作重新验证。

## 第四步：邮件发送限制
Supabase 官方说明：2026-06-03 起新建的 Free 项目，若仍使用内置邮件服务，不能自定义邮件模板。若您在模板页看到 entitlement / SMTP 提示，先不要反复粘贴；需要配置自定义 SMTP、启用 Send Email Hook，或升级套餐后再改模板。自定义 SMTP 需要您自己的邮件服务商账户和凭据，凭据只能填在 Supabase Dashboard / Secret 管理处，不能写进 GitHub。

## 第五步：密码安全
在 Authentication → Security and Protection（菜单名称可能随版本略有变化）：
- 开启 Leaked Password Protection。
- 设置最小密码长度至少 10–12 位；优先使用密码管理器生成的独立密码。
- 保持邮箱验证开启。
- 为 Supabase 控制台账户本身启用 MFA。
- 不要把验证码、重置链接或密码转发给任何人。
