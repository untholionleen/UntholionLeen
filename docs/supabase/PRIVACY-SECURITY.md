# UL’s Blog — 隐私与安全检查表

## 当前项目核查结果（2026-12-24）
- 项目状态：ACTIVE_HEALTHY。
- public schema 中 8 张业务表均已启用 RLS。
- audit_logs 的读取策略限制为 owner/admin。
- site_roles 普通用户仅能读取自己的角色记录，没有开放普通用户自行授予角色的策略。
- 当前发现 Leaked Password Protection 尚未开启，需要在 Auth 安全设置中人工开启。
- Storage buckets：certificates、documents、resources 为 private；avatars、banners 为 public。

## 必须遵守的隐私原则
1. 永远不要将 service_role / secret key 放入 HTML、JavaScript、GitHub 或公开仓库。前端只能使用 publishable key。
2. 不要在公开文章、头像、横幅、公开文件里放身份证号、住址、手机号、私人邮箱、证书二维码、签名、家庭隐私或未获同意的他人照片。
3. public bucket 的文件任何人都可能访问；RLS 不能让 public bucket 中的对象变成私密。
4. certificates、documents、resources 继续保持 private。需要分享时使用短时效 signed URL。
5. avatars 与 banners 目前是 public。只有明确准备公开展示的头像/横幅才能放入这些桶；私密家庭照片不要上传到 public bucket。
6. 所有业务表继续保持 RLS。不要为了“页面能显示”而给 anon 开放写入权限。
7. 管理员操作必须由 Edge Function 验证当前 JWT 和数据库角色；不要在前端仅靠隐藏按钮保护权限。
8. 不把登录邮件、验证码、邀请链接、重置链接或访问令牌截图发给别人。
9. 为数据库和 Storage 制定定期备份与恢复演练；备份文件本身也应加密并限制访问。

## 家庭合照特别提醒
首页公开展示意味着任何访问者都可能看到这张照片。请确认姥姥知情并同意公开展示；如果不方便公开，可以先使用裁剪过的合照、低分辨率版本或仅保存在私人相册而不上传到网站。
