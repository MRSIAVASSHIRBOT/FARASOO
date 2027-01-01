import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { createSitemapXml, SITEMAP_STATIC_PUBLIC_PATHS } from "../lib/sitemap";
import { SITE_CONFIG } from "../lib/site-config";

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");

describe("Kali Linux defensive course integration", () => {
  it("preserves the full Persian course structure and standalone page identity", async () => {
    const course = await read("../../public/kali-linux.html");
    expect(course).toContain('<html lang="fa" dir="rtl">');
    expect(course).toContain(`<link rel="canonical" href="${SITE_CONFIG.origin}/kali-linux" />`);
    expect(course).toContain(`<meta property="og:url" content="${SITE_CONFIG.origin}/kali-linux" />`);
    expect(course).toContain('<meta name="twitter:card" content="summary" />');
    expect(course).toContain('<script type="application/ld+json">');
    expect(course).toContain('"@type": "Course"');
    expect(course).toContain("<title>کالی لینوکس و امنیت دفاعی | فراسو</title>");
    expect((course.match(/title:"فصل/g) ?? []).length).toBe(8);
    expect((course.match(/id:"\d+-\d+"/g) ?? []).length).toBe(43);
    expect(course).not.toContain("MR_SIAVASH_AI/kali-linux.html");
  });

  it("keeps a human-readable course overview available without JavaScript", async () => {
    const [course, legacyAlias] = await Promise.all([
      read("../../public/kali-linux.html"),
      read("../../public/mr-siavash-ai/kali-linux.html"),
    ]);
    for (const page of [course, legacyAlias]) {
      expect(page).toContain('<section class="course-overview-panel"');
      expect(page).toContain("نقشهٔ یادگیری کالی لینوکس و امنیت دفاعی");
      expect(page).toContain("فصل ۸ — پروژه دفاعی و جمع‌بندی");
      expect(page).not.toContain("<noscript>");
    }
  });

  it("persists the last opened lesson separately from completion progress", async () => {
    const course = await read("../../public/kali-linux.html");
    expect(course).toContain('const LAST_LESSON_KEY = STORE_KEY + "_last_lesson";');
    expect(course).toContain("localStorage.setItem(LAST_LESSON_KEY, id)");
    expect(course).toContain("function getLastLesson()");
    expect(course).toContain("return ALL_LESSONS.some(lesson => lesson.id === savedId) ? savedId : null;");
    expect(course).toContain("const lastLesson = getLastLesson();");
    expect(course).toContain("selectLesson(lastLesson || ALL_LESSONS[0].id)");
  });

  it("retains a quiz for each of the 8 chapters and offers it after chapter completion", async () => {
    const course = await read("../../public/kali-linux.html");
    expect((course.match(/quiz:\s*\[/g) ?? []).length).toBe(8);
    expect(course).toContain("function showQuizPrompt(chapter)");
    expect(course).toContain("function renderQuiz(chapter)");
    expect(course).toContain("showQuizPrompt(item.chapter)");
  });

  it("keeps the terminal simulator local-only and output-safe", async () => {
    const course = await read("../../public/kali-linux.html");
    expect(course).toContain("fraso_www_kali_course_progress_v1");
    expect(course).toContain("o.textContent = res.out");
    expect(course).not.toMatch(/o\.innerHTML\s*=\s*res\.out/);
    expect(course).toContain("127.0.0.1");
    expect(course).toContain("هیچ ترافیک شبکه‌ای ارسال نمی‌شود");
    expect(course).not.toMatch(/^\s*(?:msfvenom|meterpreter|hydra|aircrack-ng|airodump-ng)\s+/im);
    expect(course).not.toMatch(/--os-shell|--file-read|rm -rf|shred -u|wipe -rf/i);
    expect(course).not.toMatch(/new Function\s*\(|\beval\s*\(/);
  });

  it("links the course from both the home page and the academy", async () => {
    const [home, academy] = await Promise.all([
      read("./home.tsx"),
      read("./academy.tsx"),
    ]);
    const sitemap = createSitemapXml(SITE_CONFIG.origin, SITEMAP_STATIC_PUBLIC_PATHS);
    expect(home).toContain('href="/kali-linux"');
    expect(academy).toContain('href="/kali-linux"');
    expect(home).not.toContain('href="/kali-linux.html"');
    expect(academy).not.toContain('href="/kali-linux.html"');
    expect(sitemap).toContain(`<loc>${SITE_CONFIG.origin}/kali-linux</loc>`);
    expect(sitemap).not.toContain(`<loc>${SITE_CONFIG.origin}/kali-linux.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${SITE_CONFIG.origin}/search</loc>`);
    expect(sitemap).not.toContain(`<loc>${SITE_CONFIG.origin}/workspace</loc>`);
    expect(home).toContain("۸ فصل · ۴۳ درس");
    expect(academy).toContain("۸ فصل · ۴۳ درس");
  });
});
