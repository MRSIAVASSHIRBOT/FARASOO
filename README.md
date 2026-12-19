# MR_SIAVASH_WWW_AI

بازسازی پلتفرم فارسی «فراسو»؛ یک محصول چندبخشی برای معرفی حرفه‌ای، آموزش، خبر و مقاله، و فضای کار هوشمند.

> وضعیت این شاخه: نسخهٔ آزمایشی روی Cloudflare Workers Preview مستقر است. این شاخه و منابع آن برای توسعه و بازبینی‌اند؛ محیط Production و دامنهٔ اصلی به این شاخه متصل نشده‌اند.

## بخش‌های محصول
- رزومه و نمونه‌کارهای قابل‌تأیید
- آکادمی با مسیرهای یادگیری، درس، تمرین و پروژه
- خبر و مقاله با متن کامل، منابع و خلاصهٔ قابل‌انتشار در تلگرام
- جست‌وجوی سراسری در مقاله‌ها، مسیرها و درس‌های منتشرشده (بدون نمایش پیش‌نویس‌ها)
- AI Workspace برای یادداشت‌ها و کارهای شخصی، همراه با پشتیبان‌گیری و بازیابی دستی JSON
- حساب کاربری، نشانک‌ها و پیشرفت آموزشی (در نقشهٔ توسعه؛ هنوز فعال نیست)
- پنل مدیریت و مدیریت محتوا (در نقشهٔ توسعه)
- اتصال مرحله‌ای به MR_SIAVASH_HUB_AI و کانال تلگرام

## پشتهٔ فنی
- React Router 8 + React + TypeScript + SSR
- Vite و Cloudflare Vite Plugin 2
- Cloudflare Workers و Cloudflare CLI `cf`
- D1 برای دادهٔ رابطه‌ای و R2 برای رسانه‌ها (R2 هنوز provision یا bind نشده است)
- SQL migrations و Vitest

مخزن GitHub محل نگهداری سورس‌کد است؛ سایت به‌عنوان برنامه روی Cloudflare Workers اجرا می‌شود. نسخهٔ فعلی فقط Preview است.

## وضعیت محیط‌ها

- Preview: شاخهٔ `rebuild/platform-foundation` روی Cloudflare Workers Preview مستقر است.
- Preview D1: دیتابیس مستقل `fraso-preview-db` در محدودهٔ EU ایجاد شده و ۱۳ migration پروژه روی آن اجرا شده‌اند.
- Production: متغیر `FRASO_D1_DATABASE_ID` و binding پایگاه‌داده برای محیط Production تنظیم نشده‌اند. این شاخه به Production منتشر نشده است.
- سایر دیتابیس‌های HUB، EL و پروژه‌های دیگر مستقل باقی مانده‌اند و به فراسو متصل نیستند.

برای بازبینی نسخهٔ آزمایشی:
https://rebuild-platform-foundation-mr-siavash-www-ai.mrsiavashirbot.workers.dev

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

## مرزهای عملکرد نسخهٔ فعلی

- آکادمی فهرست مسیرها و درس‌های منتشرشده را از D1 محیط Preview می‌خواند. فقط درس‌هایی در دسترس‌اند که هم وضعیت `published` داشته باشند و هم متن غیرخالی.
- محتوای منتشرنشده در وضعیت draft باقی می‌ماند و نباید از مسیر عمومی قابل‌دسترسی باشد.
- Workspace فعلاً یادداشت را فقط در `localStorage` مرورگر جاری ذخیره می‌کند؛ همگام‌سازی ابری و حساب کاربری ندارد. کاربر می‌تواند نسخهٔ پشتیبان JSON بسازد و بعداً وارد کند؛ فایل پشتیبان رمزنگاری نشده است و باید در محل امن نگهداری شود.
- AI هنوز به HUB یا ارائه‌دهندهٔ دیگری وصل نیست.
- تلگرام هنوز هیچ پیامی ارسال نمی‌کند؛ خلاصه فقط برای کپی آماده می‌شود.
- ورود کاربران، حساب‌های شخصی و پنل مدیریت هنوز پیاده‌سازی نشده‌اند.
- اجرای واقعی کد Python در مرورگر فعال نیست؛ پلیر کلاس فعلی نمایش آموزشی زمان‌بندی‌شده با خروجی نمونه است. اجرای واقعی به sandbox ایزوله نیاز دارد.
- R2، سیستم ایمیل و دامنهٔ Production هنوز راه‌اندازی نشده‌اند.
- بازطراحی بصری نهایی و بررسی UX با اسکرین‌شات واقعی همچنان باقی است و باید در محیط دارای ابزار طراحی/مرورگر انجام شود.
- اطلاعات تماس و جزئیات شخصی تا بازبینی نهایی منتشر نمی‌شوند.

## پایگاه دادهٔ محلی

در حالت توسعه، Worker از D1 محلی و ایزوله استفاده می‌کند. ابتدا `cf dev` را اجرا کنید؛ سپس در ترمینال دیگری شناسهٔ دیتابیس محلی را پیدا و migrationها را فقط روی حالت محلی اعمال کنید:

```bash
cf d1 list --local --name fraso-editorial-db
cf d1 migrations apply <LOCAL_DATABASE_UUID> --local --dir ./migrations
```

برای اتصال به دیتابیس ابری موجود، شناسهٔ آن باید به‌صورت متغیر محیطی `FRASO_D1_DATABASE_ID` تنظیم شود. این متغیر برای Preview به‌صورت جداگانه تنظیم شده است؛ تنظیمات Production تا زمان تصمیم و پیکربندی مستقل خالی می‌مانند. هیچ دستور migration بدون `--local` را در محیط توسعه اجرا نکنید.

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
