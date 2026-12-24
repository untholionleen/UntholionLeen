# UL’s Blog：内容编辑、附件与账户流程说明

## 内容发布
- 发布编辑器支持标题、粗体、斜体、下划线、列表、引用、超链接、图片和 LaTeX 公式。
- 文章附件直接保存在文章记录的 attachments 字段中，读者从文章卡片内下载。
- 公开文章及其附件存放在公开媒体空间；不要把身份证件、私人合同、密码或其他敏感文件作为公开文章附件。
- 图片、附件由当前登录用户上传到其独立目录；数据库记录仍受 RLS 控制。

## 荣誉图片
- 公开证书使用水印、遮罩、禁止拖拽和右键等前端防随手保存措施。
- 前端措施不能阻止截图、开发者工具或网络请求提取；需要严格保密的证书继续放在 certificates 私有桶中。

## 邮件登录与密码恢复
- 邮件链接登录发送的是 Magic Link，用户点击邮件按钮即可登录，不需要在页面输入验证码。
- 忘记密码通过 Supabase Auth 重置链接返回本站，设置新密码后完成。
- 邀请邮件返回本站后进入设置密码流程；受邀者自行设置密码，邀请者不需要也不应知道该密码。

## 实时更新
- posts、site_pages、awards、important_dates 已加入 supabase_realtime publication；页面仍保留窗口聚焦和重新进入时的内容刷新作为备用。


## 首次邀请回跳设置
邀请邮件确认后会返回本站的 `?flow=invite` 页面并显示“设置账户密码”。如果 Supabase 提示 Redirect URL 不允许，请在 Supabase Dashboard → Authentication → URL Configuration → Redirect URLs 中加入：

`https://untholionleen.github.io/UntholionLeen/**`

该地址应覆盖本站的邀请和密码恢复回跳路径。不要把 Service Role Key 放进前端。
