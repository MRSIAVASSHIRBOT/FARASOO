-- Publish the academy learning-path outline while keeping lesson bodies in draft.
-- Public course outlines contain approved titles and module outcomes only.
-- Lesson bodies remain unavailable until individually completed and reviewed.

ALTER TABLE courses ADD COLUMN overview TEXT NOT NULL DEFAULT '';
ALTER TABLE courses ADD COLUMN prerequisites_json TEXT NOT NULL DEFAULT '[]'
  CHECK (json_valid(prerequisites_json));
ALTER TABLE courses ADD COLUMN outcomes_json TEXT NOT NULL DEFAULT '[]'
  CHECK (json_valid(outcomes_json));

CREATE TABLE IF NOT EXISTS course_modules (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  outcome TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(course_id, title),
  UNIQUE(course_id, sort_order)
);

ALTER TABLE lessons ADD COLUMN module_id TEXT REFERENCES course_modules(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_lessons_module_order
  ON lessons(module_id, sort_order);

INSERT OR IGNORE INTO courses
  (id, slug, title, summary, level, status, sort_order, overview, prerequisites_json, outcomes_json)
VALUES
  ('course-software', 'software', 'پایه‌های مهندسی نرم‌افزار',
   'از منطق برنامه‌نویسی و Python تا طراحی، آزمون و نگهداری نرم‌افزار.',
   'پایه تا میانی', 'published', 10,
   'از تفکر الگوریتمی و حل مسئله تا ساخت، آزمون و نگهداری یک نرم‌افزار کوچک.',
   '["آشنایی مقدماتی با رایانه","آمادگی برای تمرین و نوشتن کد"]',
   '["تقسیم مسئله به گام‌های کوچک","نوشتن برنامه‌های خوانا با Python","آشنایی با Git و آزمون نرم‌افزار"]'),
  ('course-ai', 'ai', 'مسیر مهندسی هوش مصنوعی',
   'ریاضی، داده، یادگیری ماشین و ساخت سامانه‌های هوشمند.',
   'پایه تا پیشرفته', 'published', 20,
   'از پایه‌های ریاضی و Python تا داده، یادگیری ماشین و ارزیابی مدل‌ها.',
   '["Python مقدماتی","جبر و آمار پایه"]',
   '["شناخت داده و ویژگی","درک آموزش و ارزیابی مدل","ساخت نمونهٔ اولیهٔ یادگیری ماشین"]'),
  ('course-systems', 'systems', 'سیستم‌عامل و شبکه',
   'Linux، شبکه، وب و مفاهیم زیرساختی با تمرین‌های پروژه‌محور.',
   'پایه تا میانی', 'published', 30,
   'مفاهیم سیستم‌عامل، شبکه و وب را با آزمایش‌های کنترل‌شده به هم متصل می‌کنیم.',
   '["آشنایی عمومی با رایانه","کار مقدماتی با خط فرمان"]',
   '["شناخت فایل و پردازه","فهم پروتکل‌های پایه","عیب‌یابی سرویس محلی"]');

INSERT OR IGNORE INTO course_modules (id, course_id, title, outcome, sort_order) VALUES
  ('software-module-1', 'course-software', 'تفکر محاسباتی', 'تبدیل مسئله به الگوریتم', 10),
  ('software-module-2', 'course-software', 'ساخت برنامه', 'ساخت یک ابزار خط فرمان کوچک', 20),
  ('software-module-3', 'course-software', 'کیفیت نرم‌افزار', 'تحویل پروژهٔ قابل‌آزمون', 30),
  ('ai-module-1', 'course-ai', 'پایه‌های لازم', 'آماده‌سازی داده', 10),
  ('ai-module-2', 'course-ai', 'یادگیری ماشین', 'آموزش و ارزیابی مدل پایه', 20),
  ('ai-module-3', 'course-ai', 'سامانه‌های هوشمند', 'مستندسازی نمونهٔ اولیه', 30),
  ('systems-module-1', 'course-systems', 'سیستم‌عامل', 'مدیریت محیط Linux آزمایشی', 10),
  ('systems-module-2', 'course-systems', 'شبکه', 'توضیح مسیر یک درخواست وب', 20),
  ('systems-module-3', 'course-systems', 'وب و استقرار', 'استقرار برنامهٔ آزمایشی', 30);

-- Syllabus entries are public as part of the published course outline.
-- Every lesson body remains draft and empty until authored and reviewed.
INSERT OR IGNORE INTO lessons
  (id, course_id, module_id, slug, title, summary, body_markdown, content_type, sort_order, status)
VALUES
  ('software-lesson-1', 'course-software', 'software-module-1', 'problem-framing', 'صورت‌بندی مسئله', '', '', 'article', 10, 'draft'),
  ('software-lesson-2', 'course-software', 'software-module-1', 'algorithm-pseudocode', 'الگوریتم و شبه‌کد', '', '', 'article', 20, 'draft'),
  ('software-lesson-3', 'course-software', 'software-module-1', 'variables-data-types', 'متغیر و نوع داده', '', '', 'article', 30, 'draft'),
  ('software-lesson-4', 'course-software', 'software-module-2', 'conditions-loops', 'شرط و تکرار', '', '', 'article', 10, 'draft'),
  ('software-lesson-5', 'course-software', 'software-module-2', 'functions-modules', 'تابع و ماژول', '', '', 'article', 20, 'draft'),
  ('software-lesson-6', 'course-software', 'software-module-2', 'basic-data-structures', 'ساختار داده‌های پایه', '', '', 'article', 30, 'draft'),
  ('software-lesson-7', 'course-software', 'software-module-3', 'git-history', 'Git و تاریخچهٔ تغییرات', '', '', 'article', 10, 'draft'),
  ('software-lesson-8', 'course-software', 'software-module-3', 'unit-testing', 'آزمون واحد', '', '', 'article', 20, 'draft'),
  ('software-lesson-9', 'course-software', 'software-module-3', 'debugging', 'اشکال‌زدایی', '', '', 'article', 30, 'draft'),
  ('ai-lesson-1', 'course-ai', 'ai-module-1', 'python-for-data', 'Python برای داده', '', '', 'article', 10, 'draft'),
  ('ai-lesson-2', 'course-ai', 'ai-module-1', 'vectors-matrices', 'بردار و ماتریس', '', '', 'article', 20, 'draft'),
  ('ai-lesson-3', 'course-ai', 'ai-module-1', 'probability-statistics', 'احتمال و آمار', '', '', 'article', 30, 'draft'),
  ('ai-lesson-4', 'course-ai', 'ai-module-2', 'supervised-learning', 'یادگیری نظارت‌شده', '', '', 'article', 10, 'draft'),
  ('ai-lesson-5', 'course-ai', 'ai-module-2', 'overfitting', 'بیش‌برازش', '', '', 'article', 20, 'draft'),
  ('ai-lesson-6', 'course-ai', 'ai-module-2', 'evaluation-metrics', 'معیارهای ارزیابی', '', '', 'article', 30, 'draft'),
  ('ai-lesson-7', 'course-ai', 'ai-module-3', 'neural-network-basics', 'مبانی شبکهٔ عصبی', '', '', 'article', 10, 'draft'),
  ('ai-lesson-8', 'course-ai', 'ai-module-3', 'language-models', 'مدل‌های زبانی', '', '', 'article', 20, 'draft'),
  ('ai-lesson-9', 'course-ai', 'ai-module-3', 'model-limitations', 'محدودیت‌های مدل', '', '', 'article', 30, 'draft'),
  ('systems-lesson-1', 'course-systems', 'systems-module-1', 'files-paths', 'فایل و مسیر', '', '', 'article', 10, 'draft'),
  ('systems-lesson-2', 'course-systems', 'systems-module-1', 'process-services', 'پردازه و سرویس', '', '', 'article', 20, 'draft'),
  ('systems-lesson-3', 'course-systems', 'systems-module-1', 'users-permissions', 'کاربر و مجوز', '', '', 'article', 30, 'draft'),
  ('systems-lesson-4', 'course-systems', 'systems-module-2', 'ip-subnetting', 'IP و زیرشبکه', '', '', 'article', 10, 'draft'),
  ('systems-lesson-5', 'course-systems', 'systems-module-2', 'dns-http', 'DNS و HTTP', '', '', 'article', 20, 'draft'),
  ('systems-lesson-6', 'course-systems', 'systems-module-2', 'network-diagnostics', 'ابزارهای عیب‌یابی', '', '', 'article', 30, 'draft'),
  ('systems-lesson-7', 'course-systems', 'systems-module-3', 'client-server', 'کلاینت و سرور', '', '', 'article', 10, 'draft'),
  ('systems-lesson-8', 'course-systems', 'systems-module-3', 'tls-domain', 'TLS و دامنه', '', '', 'article', 20, 'draft'),
  ('systems-lesson-9', 'course-systems', 'systems-module-3', 'basic-monitoring', 'پایش مقدماتی', '', '', 'article', 30, 'draft');
