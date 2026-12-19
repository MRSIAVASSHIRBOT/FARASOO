# Offline Systems Lab — آزمایشگاه سیستم‌عامل و شبکهٔ فراسو

این پروژه یک آزمایشگاه آفلاین برای فهم مرحله‌ای DNS، TCP، TLS، HTTP و مفهوم bind address است. تمام ورودی‌ها فایل‌ها و داده‌های ساختگی‌اند؛ هیچ درخواست DNS، اتصال TCP/TLS/HTTP، اسکن پورت یا تغییر تنظیمات سیستم انجام نمی‌شود.

## پیش‌نیاز
- Python 3.11 یا جدیدتر
- فقط کتابخانهٔ استاندارد Python؛ نصب dependency خارجی لازم نیست.

## اجرا

از پوشهٔ همین پروژه:

```bash
python -m systems_lab analyze examples/tls-failure.json
python -m systems_lab trace-dns examples/dns-records.json www.lab.test
python -m systems_lab classify-bind 127.0.0.1
```

برای اجرای آزمون‌ها:

```bash
python -m unittest discover -s tests -v
```

## تمرین‌ها

1. **تحلیل مسیر وب:** اولین مرحلهٔ تأییدنشده میان DNS، TCP، TLS و HTTP را از روی observations پیدا کن. دادهٔ ناسازگار، مانند موفق‌بودن TLS در حالی که TCP ناموفق است، رد می‌شود.
2. **ردیابی DNS محلی:** یک زنجیرهٔ CNAME به A را در dictionary داده‌شده دنبال کن. فقط نام‌های رزروشدهٔ `.test` و رکوردهای A/CNAME قبول می‌شوند؛ هیچ DNS resolver فراخوانی نمی‌شود.
3. **تفسیر bind address:** تفاوت loopback، wildcard و یک نشانی مشخص را از روی رشتهٔ ورودی توضیح بده. این تابع هیچ socket ایجاد یا وضعیت دسترسی را آزمایش نمی‌کند.

## ساختار

```text
systems-lab/
├── examples/
│   ├── dns-records.json
│   └── tls-failure.json
├── systems_lab/
│   ├── __init__.py
│   ├── __main__.py
│   ├── diagnostics.py
│   ├── dns_trace.py
│   └── network_bind.py
└── tests/
    ├── test_diagnostics.py
    ├── test_dns_trace.py
    └── test_network_bind.py
```

## محدوده و ایمنی
- هیچ داده‌ای به اینترنت فرستاده نمی‌شود.
- این بسته scanner یا ابزار آزمایش اتصال شبکه نیست.
- هیچ فرمان سیستم‌عامل از ورودی کاربر اجرا نمی‌شود.
- فایل‌های JSON فقط خوانده و اعتبارسنجی می‌شوند؛ چیزی روی سیستم تغییر داده نمی‌شود.
- نتیجهٔ سناریوی ساختگی، شواهدی دربارهٔ سلامت یک وب‌سایت یا شبکهٔ واقعی نیست.

## چالش توسعه
یک سناریوی تازه برای خطای DNS یا پاسخ HTTP بساز، یک آزمون مستقل بنویس و توضیح بده چه شواهدی برای تشخیص علت لازم است. سناریو باید در محدودهٔ `.test` و داده‌های ساختگی بماند.
