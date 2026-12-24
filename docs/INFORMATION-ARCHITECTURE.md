# UL’s Blog — Information Architecture

This document preserves the user's original five-module plan while adopting the newer black, text-first, X-inspired interface. The old warm-colour visual specification is superseded; the content architecture remains the source of truth.

## 1. Home and personal presentation

The home page is the public entrance and personal overview.

Planned home sections:
- Personal identity and introduction, based on the supplied presentation.
- Education timeline and selected interests.
- Important dates and independently configured countdowns.
- Honors and certificates, with per-item visibility and download rules.
- Site map linking to every published subpage.
- Contact section for approved public email and social accounts.
- Copyright and privacy/use-policy links.

PPT-derived fields are initial content candidates only. Birth details, exact school history, company roles, private contact details, QR codes and certificate originals remain unpublished until the owner explicitly enables each field.

## 2. 思想

### 2.1 总体思想与精神内核
- Personal thought framework and values.
- Marxist thought and relevant public learning materials.
- Chinese Communist Party and Communist Youth League public information.
- Jiusan Society public information and historical materials.

External reference institutions named in the original plan include the CPC Central Committee, the Communist Party Member Network and other official public information portals. Content should be attributed and linked to the original source.

### 2.2 中华优秀思想
- Taoist thought and Confucian thought.
- Selected Chinese classics and annotated reading.
- Planned classic-text reading pages: 《道德经》《南华经》《论语》《诗经》.
- Reference databases include Chinese Text Project (ctext.org), the World Taoist Association and the Chinese Taoist Association.

Full-text redistribution must respect the source site's licensing and public-domain status. Where redistribution rights are unclear, provide bibliographic metadata, excerpts within lawful limits and a link to the source rather than copying a complete modern edition.

## 3. 教育

### 3.1 小学教育
- Course portal and learning materials.
- Original reference portal: https://mooc1.chaoxing.com/course-ans/courseportal/portal/0g-MlnWTkQtqpfRuH-UEqA==?edit=true

### 3.2 中学教育
- Course portal, subject notes and exam preparation.
- The same Chaoxing portal is a reference integration target; embedding behavior and authentication must be tested with the provider.

### 3.3 高等教育
- **学科辅导课程:** 仁爱学院“1+N”朋辈帮扶计划; 仁爱通在线学习网站.
- **学科教育试点课程:** 工程图学基础、生物化学、细胞生物学、考研规划.
- **工程图学基础:** theoretical learning portal and drawing-assistance system.
- **天津大学教育改革试点网:** 天津大学物理化学实验系统; 天津大学化工热力学学生自主学习网站.
- **竞赛公示网:** chemical engineering experimental competitions, mechanical design/drawing competitions, English, translation, recitation and other academic competitions. Each competition page should include organizer, official link, eligibility, dates, preparation plan and trusted learning references. Dates must be checked against the current organizer announcement.

### 3.4 继续教育
Two audience groups: enrolled students and social learners. Any identity or eligibility verification must collect only necessary data and explain retention and access rules.

- **职业证书:** teacher qualification, international Chinese-language teacher qualification, industrial product designer (CGS), fitness instructor, CPA, registered engineers, registered mechanical designer and legal professional qualification.
- **技能证书:** Putonghua proficiency, National English Proficiency Test, National Computer Rank Examination, CET-4/6 and college English major TEM-4/8.

Each credential should have an individual information page covering organizer, qualification, eligibility, exam structure, schedule, fees (only when verified), official registration link and preparation resources. Do not imply endorsement by the issuing authority.

## 4. 文化

### 4.1 潮汕文化
- Cultural context, history and customs.
- Cultural tourism and local travel.
- Smart learning/course content.
- Initial release may link to the user's existing Chaoshan culture website; a standalone subsite can be designed later.

### 4.2 文娱创作
A future-focused area related to the user's former company 小宇音乐（汕头市）有限公司:
- Music distribution and release management.
- Writing and creative works.
- Digital video production and distribution.
- Copyright and intellectual-property records.
- Blockchain-based evidence/storage integrations, subject to a clear legal and technical design.

This module is staged as a project area, not a claim that all listed business services are currently available.

## 5. 综合事务

### 5.1 企业建设
Potential service catalogue:
- Business formation and deregistration assistance.
- Tax filing support and administrative agency services.
- Qualification application assistance.
- Website design and AI incubation support.
- Intellectual-property application and licensing support.

Any paid agency service must have clear scope, eligibility, fees, contract, privacy notice and lawful authorization. Do not imply government affiliation.

### 5.2 个人发展
- Personal intellectual-property services.
- Digital photo collection and qualification-related services.
- Administrative assistance.
- Academic support and learning services.

### 5.3 综合服务
- Links to Guangdong Government Service Network and Tianjin University integrated portal.
- The “津缘” matchmaking/community concept.
- Sensitive personal data, identity information, relationship preferences and contact details require a separate consent-based data model and strict access controls. Do not launch collection until privacy, moderation, reporting and deletion procedures are designed.

## 6. 图书馆

### 6.1 知识数据库
- Academic papers, books, journals and newspapers.
- National Library Reference and Consulting Alliance and licensed academic databases such as CNKI.
- Search and discovery interfaces for lawful open repositories.
- User-configured AI-assisted document search and summarization, with quotas and source citations.
- Personal knowledge indexes, reading notes and research collections.

Do not create mirrors of Z-Library, Anna’s Archive or other unauthorized repositories, bypass paywalls, or distribute copyrighted materials without permission. Link to legitimate sources and provide lawful open-access alternatives.

### 6.2 下载中心
- User-owned cloud storage shares and authorized downloads.
- Office, research and creative software installers from official publishers or trusted mirrors.
- OBS-related learning resources and setup guides.
- Steam library organization and game-library information, without redistributing copyrighted game files.
- Minecraft mod and modpack downloads only where the license and creator permissions allow redistribution.

Every downloadable item should show publisher/source, version, platform, file size, checksum, license and last verification date. Executables should be scanned and signed where practical.

## 7. OA and account system

Planned roles:
- **Owner:** full control, role assignment, security settings, emergency rollback.
- **Administrator:** user and content administration within granted scope; cannot change owner identity.
- **Section manager:** manages only assigned modules and records.
- **Reviewer:** reviews changes and approves or returns submissions.
- **Auditor:** read-only access to audit and version history.
- **Member:** manages own profile and permitted submissions.
- **Guest:** reads public content only.

The OA should use business forms, not raw code editing. Publishing workflow:
1. Create/edit draft.
2. Preview desktop, tablet and mobile.
3. Submit for review when required.
4. Approve and publish.
5. Record actor, timestamp, object, change summary and version.
6. Restore a prior version or recover an item from the recycle bin.

High-risk actions (role changes, deleting accounts, publishing private profile fields, changing storage visibility) should require recent reauthentication and a second confirmation.

## 8. Delivery stages

- **Stage A:** current X-inspired black UI, UL mark, responsive feed, static hosting and baseline Supabase authentication.
- **Stage B:** full home profile, date cards, honors, contact and dynamic content controls.
- **Stage C:** five main modules and individual subsection pages.
- **Stage D:** OA CMS, delegated roles, review workflow, audit/versioning and private storage.
- **Stage E:** security review, accessibility, performance and cross-device tests.
- **Stage F:** PWA, then native mobile and desktop packages.
- **Stage G:** ISO/live environment only after offline requirements are defined.
