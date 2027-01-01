# امنیت و حریم خصوصی

## مرزهای نسخهٔ اولیه

- این نسخه سیستم ثبت‌نام یا ورود ندارد.
- یادداشت‌های Workspace فقط در `localStorage` مرورگر ذخیره می‌شوند؛ همگام‌سازی ابری یا حساب کاربری ندارند.
- کاربر می‌تواند محتوای یادداشت را در قالب JSON نسخه‌دار صادر و وارد کند. فایل پشتیبان شامل متن خام یادداشت است، رمزنگاری نمی‌شود و مسئولیت نگهداری امن آن با کاربر است.
- در هنگام واردکردن نسخهٔ پشتیبان، ساختار، نسخه و اندازهٔ فایل بررسی می‌شود؛ اگر یادداشت فعلی خالی نباشد، پیش از جایگزینی تأیید مرورگر لازم است.
- هیچ prompt یا داده‌ای به مدل AI ارسال نمی‌شود.
- هیچ پیام یا خبری به تلگرام ارسال نمی‌شود.
- جست‌وجوی عمومی فقط مقاله‌ها، دوره‌ها و درس‌هایی را برمی‌گرداند که شرایط انتشار را دارند. وضعیت draft و درس با متن خالی از query عمومی حذف می‌شوند.
- Worker تولیدی با binding به نام `DB` به پایگاه جداگانهٔ `fraso-production-db` متصل است و محتوای عمومی منتشرشدهٔ آکادمی و تحریریه را می‌خواند. این پایگاه برای حساب کاربری، احراز هویت یا یادداشت‌های خصوصی Workspace استفاده نمی‌شود.
- دیتابیس Production از دیتابیس Preview جداست. دیتابیس‌های HUB، EL و سایر پروژه‌ها به فراسو متصل نیستند.
- R2 هنوز provision یا bind نشده است.

## قواعد توسعه

1. کلیدهای API، bot token، session secret و credentialها فقط به‌صورت Worker secret تنظیم شوند.
2. دادهٔ خصوصی هر کاربر با شناسهٔ مالک ذخیره شود و مالکیت در هر عملیات سمت سرور بررسی گردد.
3. دسترسی مدیر با role/policy سمت سرور اعمال شود.
4. انتشار خبر و ارسال تلگرام دو عملیات مستقل با ثبت نتیجه و جلوگیری از انتشار تکراری باشند.
5. فایل‌های بارگذاری‌شده محدودیت حجم، نوع MIME، نام امن و سیاست حذف داشته باشند.
6. داده‌های شخصی غیرضروری جمع‌آوری نشوند.
7. برای production، rate limit، CSRF، session rotation، audit log، error monitoring و backup/export مستقل بررسی شوند.

## Cloudflare request logging and public search

As checked on 2026-12-23, the live Production Worker has Workers Logs enabled, invocation logging enabled, 100% head sampling, and log persistence enabled. The `redact_query_string` setting is now `true`, verified by reading the Worker Script Settings API immediately after the change. Public search still sends the `q` parameter to the Worker for request processing, but Cloudflare removes the query string from request URLs and parsed query fields in stored invocation logs (and traces, if traces are enabled). Traces remain disabled in Production. This does not anonymize the entire request or remove unrelated technical metadata such as client IP headers; do not enter personal or confidential information in public search.

The repository's `cloudflare.config.ts` now declares `redactQueryString: true` alongside the existing logging settings so subsequent Worker deployments retain the same privacy behavior. Cloudflare documents the effect and the remaining limits of heuristic redaction here: https://developers.cloudflare.com/workers/observability/logs/workers-logs/

## Browser response security headers

The Worker applies a baseline header set to its responses:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` disables camera, microphone, geolocation, payment and USB APIs.
- `X-Permitted-Cross-Domain-Policies: none`
- `Strict-Transport-Security: max-age=31536000` on HTTPS requests only; no `includeSubDomains` directive is set.
- `X-Robots-Tag: noindex` on `*.workers.dev` preview hostnames only.

The Preview rule prevents temporary preview deployments from entering search indexes. Live HTTP checks confirmed the Preview response exposes `X-Robots-Tag: noindex`; the custom production domain is not matched by the Worker hostname rule. The public `robots.txt` remains crawlable so search engines can fetch responses and observe the `X-Robots-Tag`; it should not be changed to disallow crawling as a substitute for the response header.

The Worker-level helper is covered by unit tests for HTTPS, local HTTP, preview-host indexing behavior, header preservation and response-body preservation. A strict Content Security Policy is deliberately not enabled yet: the server-rendered hydration output and any future script, style, image, font and API origins must be inventoried before a policy is selected and tested. These headers are a baseline, not a substitute for authentication, authorization, input validation or a full security review.

## محدودیت حقوقی و محصولی

صفحات Privacy، Terms و Contact باید پیش از ثبت‌نام عمومی و جمع‌آوری دادهٔ کاربر نوشته و بازبینی شوند. وضعیت فعلی نباید به‌عنوان سامانهٔ احراز هویت یا فضای ابری امن معرفی شود.

## D1 environment policy

The Worker receives a local-only D1 binding in development and test modes. The Preview environment has a dedicated D1 database for public academy and editorial content. The live Production Worker is bound through `DB` to the separate `fraso-production-db` database; do not substitute the Preview database.

As of 2026-12-23, the Production migration tracker contains 16 applied migrations. The published curriculum contains 17 AI lessons, 14 Software lessons and 18 Systems lessons (49 total). Read-only content checks confirmed all 17 AI and all 18 Systems lessons include the supplemental example and official-source sections, and all 14 Software lessons include the added references. These checks do not imply that Preview has the same migration state. No user account, private workspace document, API credential or session secret has been added to the Production content database.

For local development, start `cf dev`, then list the local D1 database to obtain its UUID and apply migrations using the local-only flag:

```bash
cf d1 list --local --name fraso-editorial-db
cf d1 migrations apply <LOCAL_DATABASE_UUID> --local --dir ./migrations
```

Never omit `--local` for this development step. For deployment, `FRASO_D1_DATABASE_ID` must identify only the reviewed database for the intended environment; never point Preview or local commands at Production.

## Workspace ownership boundary

The server-side Workspace repository is owner-scoped on every list, read, update and delete query. It accepts an owner ID as an explicit argument but does not establish identity itself. Callers must obtain that ID from a verified server-side session; request bodies, URL parameters and browser storage are never authoritative identity sources.

The repository is deliberately not connected to a public route until the authentication/session layer exists. The current browser scratchpad remains local to the current browser profile and must not be used to store passwords, API keys or other secrets.

Manual JSON backups contain the unencrypted Workspace text. Keep exported files in a private location and delete extra copies when no longer needed. Import accepts only the versioned Fraso format and enforces size limits, but it does not authenticate the file's author or provide encryption, cloud storage, version history or multi-device sync.

## Authentication decision

The selected implementation baseline is recorded in [ADR-0001](architecture/decisions/0001-authentication-provider.md). Better Auth is planned, but has not been installed or enabled yet. Public sign-up remains disabled until a canonical domain, Worker secret, email verification/reset delivery, staging tests and reviewed privacy terms are ready.

## نشانگر پیشرفت آکادمی در نسخهٔ فعلی

علامت «آموخته‌شده» یک یادداشت محلی و خوداظهاری است که فقط در `localStorage` همان مرورگر ذخیره می‌شود. این وضعیت برای کاربر دیگری قابل اعتماد نیست، در دستگاه دیگر در دسترس نیست و هیچ تضمینی دربارهٔ تسلط ایجاد نمی‌کند. دادهٔ آن نباید برای تصمیم‌گیری آموزشی رسمی، رتبه‌بندی یا صدور گواهی استفاده شود.

در نسخهٔ بدون احراز هویت، endpoint یا mutation سروری برای ثبت پیشرفت ایجاد نکن. بعد از پیاده‌سازی session معتبر، مالکیت `user_id` باید فقط از هویت تأییدشدهٔ سمت سرور استخراج شود و عملیات نوشتن به D1 با آزمون‌های مالکیت و دسترسی همراه باشد.

## فضای کار محلی و دادهٔ کاربر

- متن یادداشت‌ها در `localStorage` مرورگر ذخیره می‌شود؛ هر شخصی که به همان پروفایل مرورگر دسترسی داشته باشد ممکن است به آن دسترسی پیدا کند.
- پشتیبان JSON رمزنگاری نشده است؛ آن را مانند یک فایل متنی محرمانه نگه‌داری کن و در دستگاه/فضای اشتراکی نامطمئن قرار نده.
- فضای کار محلی برای رمز عبور، توکن، کلید API، اطلاعات مالی یا دادهٔ حساس طراحی نشده است.
- در صورت خراب بودن ساختار ذخیره‌شده، برنامه نباید بدون تأیید کاربر آن را با دفتر خالی جایگزین کند.
- همگام‌سازی ابری و حساب کاربری تا زمان احراز هویت امن، D1 Production مستقل، سیاست نگهداری/حذف داده و مسیر بازیابی حساب فعال نخواهد شد.

- The Worker configuration keeps public editorial data on `DB` and defines a separate `PRIVATE_DB` binding for identity/private Workspace data. Local development creates an isolated local D1 binding for each. Remote `PRIVATE_DB` remains intentionally unbound until `FRASO_PRIVATE_D1_DATABASE_ID` points to a separately provisioned private database. Never set it to the public editorial database ID.

## Upstream proxy error logging

The public-content proxy may receive search terms in query parameters. When an upstream request fails, log only the operation label and bounded error class/name; never log exception messages, raw URLs, query strings, response bodies, or request headers. Exception messages can embed the full upstream URL and disclose a search term even when Cloudflare invocation-log query redaction is enabled. The list and detail proxy routes enforce this rule, and regression tests assert that representative private query values and upstream trace text do not appear in application logs. Both routes enforce response byte ceilings while streaming upstream bodies, cancel oversized streams as soon as the limit is crossed, reject malformed UTF-8, and return a stable oversized-response error without buffering an unbounded body.
