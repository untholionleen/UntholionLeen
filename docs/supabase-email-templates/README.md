# UL’s Blog — Supabase Auth 邮件模板

本目录提供六个可直接粘贴到 Supabase Dashboard 的 HTML 邮件模板。

## 在哪里粘贴

1. 打开 Supabase 项目 Dashboard。
2. 左侧进入 **Authentication → Email Templates**。
3. 逐项选择对应模板，分别复制本目录同名 HTML 文件的全部内容到编辑器。
4. 保存后使用测试邮箱验证实际收件效果。

模板与 Supabase 项目中的项目级模板对应：

| Dashboard 模板 | 本地文件 | Subject |
|---|---|---|
| Confirm signup | `confirm-signup.html` | Confirm your email address |
| Invite user | `invite-user.html` | You've been invited to UL’s Blog |
| Magic link | `magic-link.html` | Your UL’s Blog sign-in link |
| Change email address | `change-email.html` | Confirm your new email address |
| Reset password | `reset-password.html` | Reset your UL’s Blog password |
| Reauthentication | `reauthentication.html` | UL’s Blog verification code |

## 必须保留的变量

不要改写或删除以下 Go Template 变量：

- `{{ .ConfirmationURL }}`：安全确认链接。
- `{{ .NewEmail }}`：新邮箱地址。
- `{{ .Token }}`：重新验证的一次性验证码。

Magic Link 若要发送 6 位 OTP 而不是点击登录链接，需要同步修改模板和登录界面流程；当前网站支持点击链接，也支持用户在邮件到达后输入验证码，但具体发送形式由 Supabase 模板决定。

## 邮件安全与上线前检查

- Authentication → URL Configuration：Site URL 设置为 `https://untholionleen.github.io/UntholionLeen/`。
- Redirect URLs 至少加入 `https://untholionleen.github.io/UntholionLeen/**`。
- Authentication → Providers → Email：启用邮箱确认（Confirm email）。
- 生产环境建议配置自定义 SMTP；不要把邮件追踪链接重写功能打开，否则可能破坏一次性验证链接。
- 先用一个非主账户测试注册确认、邀请、Magic Link、邮箱变更、密码重置、重新验证六条流程。
- 不要把 Supabase Secret Key 或 service_role key 放进 HTML、浏览器代码或 GitHub 仓库。

## 管理员初始化

目前数据库中已有 1 个 Auth 用户和 1 条 `member` 角色记录；这不等于已确认主账户。不要直接将该用户提升为 Owner。正确顺序是：您先注册并完成邮箱确认，再核实该账户确实属于您，然后由我协助执行一次性 Owner 初始化。初始化后，OA 的角色管理和邀请功能再由 Owner 控制。
