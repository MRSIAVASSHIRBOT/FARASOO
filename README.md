# MR_SIAVASH_WWW_AI

بازسازی پلتفرم فارسی «فراسو»؛ یک محصول چندبخشی برای معرفی حرفه‌ای، آموزش، خبر و مقاله، و فضای کار هوشمند.

> وضعیت این شاخه: foundation و رابط اولیه. هنوز به دامنه یا سرویس ابری منتشر نشده است.

## بخش‌های محصول
- رزومه و نمونه‌کارهای قابل‌تأیید
- آکادمی با مسیرهای یادگیری، درس، تمرین و پروژه
- خبر و مقاله با متن کامل، منابع و خلاصهٔ قابل‌انتشار در تلگرام
- AI Workspace برای یادداشت‌ها و کارهای شخصی
- حساب کاربری، نشانک‌ها و پیشرفت آموزشی
- پنل مدیریت و مدیریت محتوا
- اتصال مرحله‌ای به MR_SIAVASH_HUB_AI و کانال تلگرام

## پشتهٔ فنی
- React Router 8 + React + TypeScript + SSR
- Vite و Cloudflare Vite Plugin 2
- Cloudflare Workers و Cloudflare CLI `cf`
- D1 برای دادهٔ رابطه‌ای و R2 برای رسانه‌ها (پس از ساخت منابع ابری)
- SQL migrations و Vitest

مخزن GitHub صرفاً محل نگهداری سورس‌کد است؛ سایت به‌عنوان برنامه روی Cloudflare Workers اجرا خواهد شد. هیچ دامنه یا منبع ابری در این مرحله ایجاد نشده است.

## اجرای محلی
نیازمند Node.js نسخهٔ 22.22.0 یا بالاتر:

```bash
npm install
npm run dev
```

بررسی build، typecheck و test:

```bash
npm run check
```

## مرزهای نسخهٔ اولیه
- Workspace فعلاً فقط یادداشت را در مرورگر جاری ذخیره می‌کند؛ همگام‌سازی ابری ندارد.
- AI هنوز به HUB یا ارائه‌دهندهٔ دیگری وصل نیست.
- تلگرام هنوز هیچ پیامی ارسال نمی‌کند؛ خلاصه فقط برای کپی آماده می‌شود.
- ورود کاربران و پنل مدیریت هنوز پیاده‌سازی نشده‌اند.
- migration دیتابیس هنوز اجرا نشده و D1/R2 ایجاد یا متصل نشده‌اند.
- برای رزومه، اطلاعات تماس و جزئیات شخصی تا بازبینی نهایی منتشر نمی‌شوند.

## پایگاه دادهٔ محلی

در حالت توسعه، Worker از D1 محلی و ایزوله استفاده می‌کند. ابتدا `cf dev` را اجرا کنید؛ سپس در ترمینال دیگری شناسهٔ دیتابیس محلی را پیدا و migrationها را فقط روی حالت محلی اعمال کنید:

```bash
cf d1 list --local --name fraso-editorial-db
cf d1 migrations apply <LOCAL_DATABASE_UUID> --local --dir ./migrations
```

برای اتصال به دیتابیس ابری موجود، شناسهٔ آن باید به‌صورت متغیر محیطی `FRASO_D1_DATABASE_ID` تنظیم شود. تا زمانی که این شناسه ارائه نشده، تنظیمات production هیچ D1 ابری را provision یا bind نمی‌کند. هیچ دستور migration بدون `--local` را در محیط توسعه اجرا نکنید.

## اسناد
- `docs/specs/2026-12-16-platform-design.md`
- `docs/plans/2026-12-16-platform-foundation.md`
- `docs/architecture/data-model.md`
- `docs/security.md`
- `docs/academy/teaching-standard.md`
- `docs/academy/curriculum-v2.md`
- `docs/academy/python-capstone.md`
- `docs/academy/ai-capstone.md`
- `docs/academy/systems-capstone.md`
- `docs/academy/deep-review.md`
- `docs/academy/references.md`
- `projects/studytrack/README.md` — پیاده‌سازی اجرایی و آزمون‌پذیر پروژهٔ پایانی Python
- `projects/iris-capstone/README.md` — آزمایشگاه اجرایی Iris با scikit-learn، گزارش معیارها و CI مستقل
- `projects/systems-lab/README.md` — آزمایشگاه آفلاین DNS/TCP/TLS/HTTP و bind address با CI مستقل
