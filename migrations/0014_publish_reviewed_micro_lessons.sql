-- Publish the 46 reviewed micro-lessons in the Fraso academy.
-- The first three software lessons were already published by migration 0005.
-- Run this migration against an isolated Preview database before any production rollout.

UPDATE lessons
SET status = 'published', updated_at = CURRENT_TIMESTAMP
WHERE id IN ('software-lesson-4', 'software-lesson-5', 'software-lesson-6', 'software-lesson-7', 'software-lesson-8', 'software-lesson-9', 'software-lesson-10', 'software-lesson-11', 'software-lesson-12', 'software-lesson-13', 'software-lesson-14', 'ai-lesson-1', 'ai-lesson-2', 'ai-lesson-3', 'ai-lesson-4', 'ai-lesson-5', 'ai-lesson-6', 'ai-lesson-7', 'ai-lesson-8', 'ai-lesson-9', 'ai-lesson-10', 'ai-lesson-11', 'ai-lesson-12', 'ai-lesson-13', 'ai-lesson-14', 'ai-lesson-15', 'ai-lesson-16', 'ai-lesson-17', 'systems-lesson-1', 'systems-lesson-2', 'systems-lesson-3', 'systems-lesson-4', 'systems-lesson-5', 'systems-lesson-6', 'systems-lesson-7', 'systems-lesson-8', 'systems-lesson-9', 'systems-lesson-10', 'systems-lesson-11', 'systems-lesson-12', 'systems-lesson-13', 'systems-lesson-14', 'systems-lesson-15', 'systems-lesson-16', 'systems-lesson-17', 'systems-lesson-18')
  AND length(trim(body_markdown)) > 0;

UPDATE lessons SET body_markdown = replace(body_markdown, '``` خروجی نوع float و مقدار True را نشان می‌دهد.', '```

خروجی نوع float و مقدار True را نشان می‌دهد.'), updated_at = CURRENT_TIMESTAMP WHERE id = 'software-lesson-3';
UPDATE lessons SET body_markdown = replace(body_markdown, '``` پیش از commit خروجی diff را بخوان.', '```

پیش از commit خروجی diff را بخوان.'), updated_at = CURRENT_TIMESTAMP WHERE id = 'software-lesson-7';
UPDATE lessons SET body_markdown = replace(body_markdown, '``` آن را با python -m unittest اجرا کن.', '```

آن را با python -m unittest اجرا کن.'), updated_at = CURRENT_TIMESTAMP WHERE id = 'software-lesson-8';
UPDATE lessons SET body_markdown = replace(body_markdown, '``` خطا از تقسیم بر صفر می‌آید، اما علت طراحی این است که حالت فهرست خالی تعریف نشده. رفتار مورد انتظار را مشخص کن: رد ورودی با ValueError یا بازگرداندن مقدار جایگزین؟', '```

خطا از تقسیم بر صفر می‌آید، اما علت طراحی این است که حالت فهرست خالی تعریف نشده. رفتار مورد انتظار را مشخص کن: رد ورودی با ValueError یا بازگرداندن مقدار جایگزین؟'), updated_at = CURRENT_TIMESTAMP WHERE id = 'software-lesson-9';
UPDATE lessons SET body_markdown = replace(body_markdown, '``` این فرمان‌ها وضعیت و فایل‌های پوشهٔ تمرینی را مشاهده می‌کنند.', '```

این فرمان‌ها وضعیت و فایل‌های پوشهٔ تمرینی را مشاهده می‌کنند.'), updated_at = CURRENT_TIMESTAMP WHERE id = 'systems-lesson-10';

UPDATE lessons
SET body_markdown = replace(body_markdown, 'raw.isdigit()', 'raw.isdecimal()'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'software-lesson-10';

UPDATE lessons
SET body_markdown = replace(
  body_markdown,
  'if score < 0 or score > 20:',
  'if isinstance(score, bool) or not isinstance(score, (int, float)) or not 0 <= score <= 20:'
), updated_at = CURRENT_TIMESTAMP
WHERE id = 'software-lesson-4';
UPDATE lessons
SET body_markdown = replace(body_markdown, 'elif score >= 18:', 'if score >= 18:'), updated_at = CURRENT_TIMESTAMP
WHERE id = 'software-lesson-4';

UPDATE lessons
SET body_markdown = replace(
  body_markdown,
  'task = {''id'': len(tasks) + 1, ''title'': clean_title,',
  'next_id = max((item[''id''] for item in tasks), default=0) + 1
    task = {''id'': next_id, ''title'': clean_title,'
), updated_at = CURRENT_TIMESTAMP
WHERE id = 'software-lesson-13';

UPDATE lessons
SET body_markdown = body_markdown || '

## منبع رسمی

- [RFC 9846 — The Transport Layer Security (TLS) Protocol Version 1.3](https://www.rfc-editor.org/rfc/rfc9846.html) — نسخهٔ بازبینی‌شدهٔ استاندارد TLS 1.3.',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'systems-lesson-8'
  AND instr(body_markdown, 'https://www.rfc-editor.org/rfc/rfc9846.html') = 0;

UPDATE lessons
SET summary = 'داده‌های جدولی را با Python می‌خوانی، خلاصه می‌کنی و برای تحلیل آماده می‌سازی.',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 'ai-lesson-1';

INSERT OR IGNORE INTO audit_events (id, actor_type, actor_id, action, resource_type, resource_id, metadata_json)
VALUES ('audit-fraso-preview-lessons-20261219', 'system', NULL, 'editorial.review_and_publish', 'lesson_batch', 'preview-all-46-drafts', '{"scope":"fraso-academy","published_count":46,"tracks":{"software":11,"ai":17,"systems":18},"editorial_review":"micro-lesson structure, non-empty body, code-example review and safety screen","caveat":"Short introductory lessons; continue subject-matter review and expansion."}');
