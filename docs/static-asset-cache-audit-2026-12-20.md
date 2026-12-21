# ممیزی کش فایل‌های استاتیک فراسو — مرحلهٔ ۶

تاریخ اجرا: ۲۰ دسامبر ۲۰۲۶  
مخزن: `MRSIAVASSHIRBOT/MR_SIAVASH_WWW_AI`  
شاخه: `quality/seo-foundation-2026-12-20`  
Commit کد بررسی‌شده: `e6c32e448a54ceb82d80914aca24aedb73de9e06`  
Cloudflare Preview Build: `8445179a-9765-4904-8042-46c74e7b387f`  
Preview URL: `https://quality-seo-foundation-2026-12-20-mr-siavash-www-ai.mrsiavashirbot.workers.dev`

## تغییر پیاده‌سازی

در `public/_headers` فقط برای مسیر فایل‌های هش‌دار Vite این قاعده تعریف شد:

```text
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

این محدوده به HTML، sitemap، robots.txt یا پاسخ‌های تولیدشده توسط Worker تعمیم داده نمی‌شود. آزمون رگرسیون `app/lib/static-asset-cache.test.ts` وجود دقیق قاعدهٔ فعال را بررسی می‌کند و کامنت‌ها و خطوط خالی را به‌عنوان دستور کش تفسیر نمی‌کند.

طبق مستندات رسمی Cloudflare، فایل `_headers` در Workers Static Assets پشتیبانی می‌شود، اما قوانین آن روی پاسخ‌های تولیدشده توسط Worker (از جمله پاسخ‌های SSR و API) اعمال نمی‌شوند. به همین علت، پاسخ‌های پویای فراسو باید سیاست کش خود را در Response سمت Worker حفظ کنند:
- https://developers.cloudflare.com/workers/static-assets/headers/
- https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/

## شواهد runtime در Preview

تمام درخواست‌ها در Preview مستقل با Cloudflare Browser Rendering و Chromium انجام شدند؛ Preview از دیتابیس مستقل `fraso-preview-db` استفاده می‌کند.

| مسیر نمونه | HTTP | Cache-Control | نتیجهٔ دیگر |
|---|---:|---|---|
| `/assets/home-DPc7N76i.js` | 200 | `public, max-age=31536000, immutable` | `CF-Cache-Status: HIT` |
| `/assets/root-BYSoDZ4g.css` | 200 | `public, max-age=31536000, immutable` | `CF-Cache-Status: HIT` |
| `/assets/vazirmatn-arabic-wght-normal-Cafbb7Zc.woff2` | 200 (HEAD) | `public, max-age=31536000, immutable` | `CF-Cache-Status: HIT` |
| `/sitemap.xml` | 200 | `public, max-age=0, must-revalidate` | XML |
| `/robots.txt` | 200 | `public, max-age=0, must-revalidate` | متن ساده |
| `/` | 200 | `no-store, max-age=0, must-revalidate` | HTML |
| `/news` | 200 | `no-store, max-age=0, must-revalidate` | HTML با Loader سمت سرور و دادهٔ D1 |

در route manifest یعنی `app/routes.ts` مسیر مستقل `/api/*` تعریف نشده است؛ بنابراین ادعای آزمون یک API مستقل مطرح نمی‌شود. مسیر `/news` که از `loader` سمت سرور و مخزن محتوای متصل به D1 استفاده می‌کند، به‌صورت عملی بررسی شد و پاسخ آن `no-store` بود.

## آزمایش بازاستفادهٔ کش مرورگر

در یک نشست Chromium با cache فعال:
- بارگذاری اول صفحهٔ خانه و ۱۰ منبع JS/CSS/فونت را ثبت کرد؛ مجموع `transferSize` برابر ۲۱۷٬۴۷۲ بایت بود.
- بلافاصله پس از بارگذاری مجدد صفحه، هر ۱۰ منبع همان شناسه‌های هش را داشتند و `transferSize` برای هرکدام صفر بایت ثبت شد.
- `encodedBodySize` همچنان مقدار محتوای هر منبع را گزارش می‌کرد؛ بنابراین صفر بودن `transferSize` به معنی خالی بودن فایل نبود و با بازاستفاده از cache مرورگر سازگار است.

این نتیجه مربوط به همان نشست و پروفایل Chromium است و نباید به‌عنوان تضمین عملکرد همهٔ مرورگرها، شبکه‌ها یا دستگاه‌ها تعمیم داده شود. همچنین این آزمایش، به‌تنهایی افزایش عددی LCP یا امتیاز Core Web Vitals را اثبات نمی‌کند.

## CI و مرز انتشار

- GitHub Actions `Verify #276` برای commit کد `e6c32e448a54ceb82d80914aca24aedb73de9e06` با نتیجهٔ موفق پایان یافت؛ build، typecheck و test موفق بودند.
- تست‌های واقعی Cache Header و بازاستفادهٔ مرورگر روی Preview انجام شدند؛ نه روی Production.
- هیچ Worker Production، Production D1، secret، Gateway/CORS یا رفتار Telegram تغییر داده نشد.
- شاخهٔ `main` روی commit قبلی باقی ماند؛ PR شمارهٔ ۵ باز، Draft و ادغام‌نشده است.
- این سند، شواهد مرحلهٔ ۶ را ثبت می‌کند. اندازه‌گیری RUM/میدانی، INP واقعی کاربران، تست دستگاه فیزیکی و آزمون انسانی صفحه‌خوان همچنان جداگانه موردنیازند.
