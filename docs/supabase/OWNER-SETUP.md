# UL’s Blog — 首位 Owner 初始化

> 当前主账户尚未注册，因此**不要现在执行 SQL**。先在网站注册并完成邮箱确认，再执行。

## 1. 注册主账户
1. 打开 https://untholionleen.github.io/UntholionLeen/
2. 点击右上角“登录 / 注册”，切换“注册”。
3. 使用您长期掌控的邮箱注册，设置独立且强度足够的密码。
4. 打开邮箱中的“确认您的邮箱”邮件，完成验证。
5. 回到网站登录一次。

## 2. 设置 Owner（仅首次初始化）
1. 打开 Supabase 项目： https://supabase.com/dashboard/project/wzpysyebbhordwkfwmaw
2. 左侧打开 **SQL Editor**，新建查询。
3. 打开本仓库文件 `docs/supabase/claim-first-owner.sql`，复制全部 SQL。
4. 将 `REPLACE_WITH_YOUR_SIGNUP_EMAIL` 替换成您刚才注册并验证的邮箱。
5. 点击 Run。
6. 最后查询结果必须显示一条 `owner`。如果出现“An Owner already exists”或找不到已确认账户，请停止，不要反复运行。

## 3. 验证管理后台
1. 刷新网站并重新登录（让角色信息刷新）。
2. 右上角应出现“管理后台”。
3. 进入后台后再测试邀请成员。
4. 不要把 Owner 权限发给协作者。日常协作者优先使用 editor；普通访客不需要注册。

## 4. 角色说明
- owner：唯一站点所有者，负责最高级设置和权限治理。
- admin：经 Owner 授权的管理人员。
- editor：内容编辑人员。
- member：普通注册成员。

**重要：** 网站的 Owner 角色与 Supabase 项目组织角色是两套权限。不要把 Supabase 项目 Owner 权限交给普通站点协作者。不要在浏览器代码中放入 service_role / secret key。
