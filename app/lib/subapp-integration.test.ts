import { readFile, readdir } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { Script } from "node:vm";
import { createSitemapXml, SITEMAP_STATIC_PUBLIC_PATHS } from "./sitemap";
import { SITE_CONFIG } from "./site-config";

const publicRoot = new URL("../../public/", import.meta.url);
const subAppRoot = new URL("mr-siavash-ai/", publicRoot);
const productionOrigin = SITE_CONFIG.origin;
const oldOrigin = "https://mrsiavasshirbot.github.io/MR_SIAVASH_AI";

describe("classic integrated FARASOO sub-application", () => {
  it("ships every HTML page with a return link to the Fraso host", async () => {
    const paths = await readdir(subAppRoot, { recursive: true });
    const pages = paths.filter((path) => path.endsWith(".html"));
    expect(pages).toHaveLength(31);

    const html = await Promise.all(
      pages.map((path) => readFile(new URL(path, subAppRoot), "utf8")),
    );

    for (const page of html) {
      expect(page).toContain("/mr-siavash-ai/fraso-integration.css");
      expect(page).toContain("/mr-siavash-ai/fraso-integration.js");
    }
  });

  it("shows the current ecosystem names and preserves legacy technical identifiers", async () => {
    const [projectsPage, identityPage, catalogText, manifestText, integrationScript, integrationCss] = await Promise.all([
      readFile(new URL("projects.html", subAppRoot), "utf8"),
      readFile(new URL("identity.html", subAppRoot), "utf8"),
      readFile(new URL("project-catalog.json", subAppRoot), "utf8"),
      readFile(new URL("manifest.webmanifest", subAppRoot), "utf8"),
      readFile(new URL("fraso-integration.js", subAppRoot), "utf8"),
      readFile(new URL("fraso-integration.css", subAppRoot), "utf8"),
    ]);
    const catalog = JSON.parse(catalogText);
    const manifest = JSON.parse(manifestText);
    const names = catalog.projects.map((project: { name: string }) => project.name).sort();

    expect(names).toEqual(["DANIK", "FARASOO", "KHERADVAR", "SIA"]);
    for (const name of names) {
      expect(projectsPage).toContain("<h3>" + name + "</h3>");
      expect(identityPage).toContain("<h3>" + name + "</h3>");
    }
    expect(projectsPage).toContain("@MR_SIAVASH_EL_AI_BOT");
    expect(catalog.projects.find((project: { id: string }) => project.id === "telegram")?.bot_username)
      .toBe("@MR_SIAVASH_EL_AI_BOT");
    expect(manifest.name).toContain("FARASOO");
    expect(integrationScript).toContain("NodeFilter.SHOW_TEXT");
    expect(integrationScript).toContain("MR_SIAVASH_EL_AI(?!_BOT)");
    expect("@MR_SIAVASH_EL_AI_BOT".replace(/MR_SIAVASH_EL_AI(?!_BOT)/g, "DANIK")).toBe("@MR_SIAVASH_EL_AI_BOT");
    expect("MR_SIAVASH_EL_AI".replace(/MR_SIAVASH_EL_AI(?!_BOT)/g, "DANIK")).toBe("DANIK");

    expect(() => new Script(integrationScript, { filename: "fraso-integration.js" })).not.toThrow();
    expect(integrationCss).toContain("--accent: #42d6b0");
    expect(integrationCss).toContain("--accent: #087653");
    expect(integrationCss).toContain("--bg: #0b1518");
    expect(integrationCss).toContain("--bg: #f3f7f4");
  });

  it("applies the shared emerald shell after the standalone AI Academy bundle loads", async () => {
    const [page, boot] = await Promise.all([
      readFile(new URL("ai-academy/index.html", subAppRoot), "utf8"),
      readFile(new URL("ai-academy/boot.js", subAppRoot), "utf8"),
    ]);

    expect(page).toContain('<body data-page="ai-academy">');
    expect(page).toContain('class="ai-academy-context"');
    expect(page).toContain('href="/academy"');
    expect(boot).toContain("data.farasoAcademyTheme");
    expect(boot).toContain('new DecompressionStream("gzip")');
    expect(() => new Script(boot, { filename: "ai-academy/boot.js" })).not.toThrow();
  });

  it("uses the hosted origin for the home page canonical and social preview URLs", async () => {
    const page = await readFile(new URL("index.html", subAppRoot), "utf8");
    expect(page).toContain(`<link rel="canonical" href="${productionOrigin}/mr-siavash-ai/">`);
    expect(page).toContain(`content="${productionOrigin}/mr-siavash-ai/og-image.svg"`);
    expect(page).not.toContain(oldOrigin);
  });

  it("keeps the original service worker scoped to the sub-application", async () => {
    const worker = await readFile(new URL("sw.js", subAppRoot), "utf8");
    const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", subAppRoot), "utf8"));

    expect(worker).toContain('CACHE_NAME = CACHE_PREFIX + "v113"');
    expect(worker).toContain('"./fraso-integration.css"');
    expect(worker).toContain('"./fraso-integration.js"');
    expect(worker).toContain('"./news/"');
    expect(worker).toContain('"./news/index.html"');
    expect(worker).toContain('"./news/gpt-live-1-2-full-duplex-video.html"');
    expect(manifest.start_url).toBe("./");
    expect(manifest.scope).toBe("./");
  });

  it("uses a full document navigation and marks the active sub-application link", async () => {
    const shell = await readFile(new URL("../components/site-shell.tsx", import.meta.url), "utf8");
    const navigationStart = shell.indexOf("{navItems.map");
    const navigationEnd = shell.indexOf("</nav>", navigationStart);
    const navigation = shell.slice(navigationStart, navigationEnd);

    expect(shell).toContain('{ to: "/projects", label: "پروژه‌ها", end: false }');
    expect(navigation).toContain("<NavLink");

    const [routes, projectsPage, knowledgePage, researchPage, contactPage] = await Promise.all([
      readFile(new URL("../routes.ts", import.meta.url), "utf8"),
      readFile(new URL("../routes/projects.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/knowledge.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/research.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/contact.tsx", import.meta.url), "utf8"),
    ]);
    expect(routes).toContain('route("projects", "routes/projects.tsx")');
    expect(routes).toContain('route("knowledge", "routes/knowledge.tsx")');
    expect(routes).toContain('route("research", "routes/research.tsx")');
    expect(routes).toContain('route("contact", "routes/contact.tsx")');
    expect(projectsPage).toContain("projectShowcase.map");
    expect(projectsPage).toContain('to="/academy"');
    expect(knowledgePage).toContain("filterKnowledgeArticles");
    expect(researchPage).toContain("RQ-01");
    expect(contactPage).toContain("@MR_SIAVASH_EL_AI_BOT");
  });

  it("serves engineering and lab references through native FARASOO routes", async () => {
    const [routes, shell, topicData, sharedPage, aiPage, softwarePage, securityPage, labPage] = await Promise.all([
      readFile(new URL("../routes.ts", import.meta.url), "utf8"),
      readFile(new URL("../components/site-shell.tsx", import.meta.url), "utf8"),
      readFile(new URL("./engineering-topics.ts", import.meta.url), "utf8"),
      readFile(new URL("../components/engineering-topic-page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/ai-engineering.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/software-engineering.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/cybersecurity.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/lab.tsx", import.meta.url), "utf8"),
    ]);
    const pages = [
      ["ai-engineering", "مهندسی هوش مصنوعی", aiPage],
      ["software-engineering", "مهندسی نرم‌افزار", softwarePage],
      ["cybersecurity", "امنیت دفاعی", securityPage],
      ["lab", "آزمایشگاه فنی", labPage],
    ];
    for (const [path, label, page] of pages) {
      expect(routes).toContain(`route("${path}", "routes/${path}.tsx")`);
      expect(shell).toContain(`to: "/${path}", label: "${label}"`);
      expect(page).toContain("EngineeringTopicPage");
    }
    expect(topicData).toContain("E-01 · LOCAL DATA");
    expect(topicData).toContain("THREAT MODEL");
    expect(sharedPage).toContain("section.table");
    expect(sharedPage).toContain("topic.references.map");
  });

  it("serves the public identity and site directory in the native shell", async () => {
    const [routes, shell, identityPage, directoryPage, directoryData] = await Promise.all([
      readFile(new URL("../routes.ts", import.meta.url), "utf8"),
      readFile(new URL("../components/site-shell.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/identity.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/site-map.tsx", import.meta.url), "utf8"),
      readFile(new URL("./site-directory.ts", import.meta.url), "utf8"),
    ]);
    expect(routes).toContain('route("identity", "routes/identity.tsx")');
    expect(routes).toContain('route("site-map", "routes/site-map.tsx")');
    expect(shell).toContain('to: "/identity", label: "پروفایل دیجیتال"');
    expect(shell).toContain('to: "/site-map", label: "نقشهٔ سایت"');
    expect(identityPage).toContain("projectShowcase.map");
    expect(directoryPage).toContain("siteDirectorySections.map");
    expect(directoryData).toContain('href: "/ai-engineering"');
    expect(directoryData).not.toContain("/mr-siavash-ai/");
  });

  it("serves learning paths, the native tool directory and local JSON workbench", async () => {
    const [routes, shell, learnPage, toolsPage, jsonPage, subtitlePage, subtitleCore] = await Promise.all([
      readFile(new URL("../routes.ts", import.meta.url), "utf8"),
      readFile(new URL("../components/site-shell.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/learn.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/tools.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/json-workbench.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/subtitle-studio.tsx", import.meta.url), "utf8"),
      readFile(new URL("./subtitle-studio-core.mjs", import.meta.url), "utf8"),
    ]);
    expect(routes).toContain('route("learn", "routes/learn.tsx")');
    expect(routes).toContain('route("tools", "routes/tools.tsx")');
    expect(routes).toContain('route("json-workbench", "routes/json-workbench.tsx")');
    expect(routes).toContain('route("subtitle-studio", "routes/subtitle-studio.tsx")');
    expect(shell).toContain('to: "/tools", label: "ابزارها"');
    expect(shell).toContain('to: "/json-workbench", label: "کارگاه JSON"');
    expect(shell).toContain('to: "/subtitle-studio", label: "استودیوی زیرنویس"');
    expect(learnPage).toContain('mrsiavash-progress-" + track');
    expect(learnPage).toContain('id: "security-ai"');
    expect(toolsPage).toContain("filterTools(query,category)");
    expect(jsonPage).toContain("inspectJsonInput(input)");
    expect(jsonPage).toContain("localStorage");
    expect(subtitlePage).toContain("parseSubtitles");
    expect(subtitlePage).toContain("shiftCueTimings");
    expect(subtitlePage).toContain("URL.createObjectURL(file)");
    expect(subtitlePage).not.toContain("fetch(");
    expect(subtitleCore).toContain("MAX_SUBTITLE_FILE_BYTES");
    expect(subtitleCore).toContain("serializeVtt");
  });

  it("preserves legacy learning checklists and includes them in compatible backups", async () => {
    const [learnPage, backupLibrary, backupPanel, checklistIds] = await Promise.all([
      readFile(new URL("../routes/learn.tsx", import.meta.url), "utf8"),
      readFile(new URL("./learning-backup.ts", import.meta.url), "utf8"),
      readFile(new URL("../components/learning-backup-panel.tsx", import.meta.url), "utf8"),
      readFile(new URL("./legacy-learning-progress.ts", import.meta.url), "utf8"),
    ]);
    expect(learnPage).toContain('"mrsiavash-progress-" + track');
    expect(backupLibrary).toContain('LEARNING_BACKUP_VERSION = 4');
    expect(backupLibrary).toContain('LEGACY_LEARNING_BACKUP_VERSION = 1');
    expect(backupLibrary).toContain('LEGACY_CHECKLIST_KEY_PREFIX = "mrsiavash-progress-"');
    expect(backupLibrary).toContain("parseBackupLegacyChecklist");
    expect(backupLibrary).toContain("LEGACY_PYTHON_COURSE_KEY");
    expect(backupLibrary).toContain("legacyPythonCourse: readLegacyPythonCourseProgress(storage)");
    expect(backupLibrary).toContain("legacyAcademy: readLegacyAcademyBackup(storage)");
    expect(backupLibrary).toContain("mergeLegacyAcademyBackup");
    expect(backupLibrary).toContain("Merged legacy checklist progress");
    expect(backupPanel).toContain("legacyChecklistTracks");
    expect(checklistIds).toContain('"security-ai"');
  });

  it("keeps curated native news detail available when a D1 database is connected", async () => {
    const [detailRoute, newsRoute, content] = await Promise.all([
      readFile(new URL("../routes/news-detail.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/news.tsx", import.meta.url), "utf8"),
      readFile(new URL("./content.ts", import.meta.url), "utf8"),
    ]);
    expect(detailRoute).toContain("const fallbackArticle = getArticleBySlug(slug)");
    expect(detailRoute).toContain("publishedArticle ??");
    expect(newsRoute).toContain("curatedArticles.filter");
    expect(content.split("export const curatedArticles").length - 1).toBe(1);
  });

  it("serves the 12-lesson Python foundation course and preserves its legacy local progress key", async () => {
    const [routes, academy, learnPage, coursePage, courseData] = await Promise.all([
      readFile(new URL("../routes.ts", import.meta.url), "utf8"),
      readFile(new URL("../routes/academy.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/learn.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/python-course.tsx", import.meta.url), "utf8"),
      readFile(new URL("./python-foundation-course.ts", import.meta.url), "utf8"),
    ]);
    expect(routes).toContain('route("academy/python", "routes/python-course.tsx")');
    expect(academy).toContain('slug: "python"');
    expect(learnPage).toContain('href: "/academy/python"');
    expect(coursePage).toContain("PYTHON_FOUNDATION_PROGRESS_KEY");
    expect(courseData).toContain("PYTHON_FOUNDATION_PROGRESS_KEY = LEGACY_PYTHON_COURSE_KEY");
    const legacyKeys = await readFile(new URL("./legacy-learning-progress.ts", import.meta.url), "utf8");
    expect(legacyKeys).toContain('LEGACY_PYTHON_COURSE_KEY = "mr-siavash-ai.python-course.v1"');
  });

  it("serves the four remaining legacy Academy paths through the native course detail page", async () => {
    const [academyPage, detailRoute, courseComponent, courseData, progressAdapter] = await Promise.all([
      readFile(new URL("../routes/academy.tsx", import.meta.url), "utf8"),
      readFile(new URL("../routes/academy-detail.tsx", import.meta.url), "utf8"),
      readFile(new URL("../components/legacy-academy-course.tsx", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-courses.ts", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-course-progress.ts", import.meta.url), "utf8"),
    ]);
    for (const id of ["javascript", "git", "linux", "web-security"]) {
      expect(academyPage).toContain(`slug: "${id}"`);
      expect(courseData).toContain(id === "web-security" ? '"web-security": {' : `  ${id}: {`);
      expect(detailRoute).toContain("getLegacyAcademyCourse(slug)");
    expect(detailRoute.indexOf("getPublishedCourseBySlug(env.DB, slug)"))
      .toBeLessThan(detailRoute.indexOf("if (legacyCourse)"));
    }
    expect(detailRoute).toContain("LegacyAcademyCourseView");
    expect(courseComponent).toContain("readLegacyAcademyCourseProgress");
    expect(courseComponent).toContain("writeLegacyAcademyCourseLesson");
    expect(progressAdapter).toContain("LEGACY_ACADEMY_PROGRESS_KEY");
    expect(progressAdapter).toContain("serializeLegacyAcademyProgress");
  });

  it("exposes the legacy JavaScript practice lab without executing submitted code", async () => {
    const [practiceRoute, practiceView, practiceModule, storageAdapter] = await Promise.all([
      readFile(new URL("../routes/academy-practice.tsx", import.meta.url), "utf8"),
      readFile(new URL("../components/legacy-javascript-practice.tsx", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-practice.mjs", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-practice-storage.ts", import.meta.url), "utf8"),
    ]);
    expect(practiceRoute).toContain('courseId === "javascript"');
    expect(practiceRoute).toContain("LegacyJavascriptPracticeView");
    expect(practiceView).toContain("gradeAcademyChallenge");
    expect(practiceView).toContain("MANUAL OUTPUT CHECK");
    expect(practiceView).not.toContain("eval(");
    expect(practiceView).not.toContain("new Function(");
    expect(practiceModule).toContain("js-variables");
    expect(storageAdapter).toContain("getAcademyPracticeStorageKey");
  });

  it("serves legacy Academy assessments and manual JavaScript practice through native routes", async () => {
    const [assessmentRoute, assessmentView, assessmentAdapter, assessmentModule, practiceRoute, practiceView, practiceModule] = await Promise.all([
      readFile(new URL("../routes/academy-assessment.tsx", import.meta.url), "utf8"),
      readFile(new URL("../components/legacy-academy-assessment.tsx", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-assessment-storage.ts", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-assessments.mjs", import.meta.url), "utf8"),
      readFile(new URL("../routes/academy-practice.tsx", import.meta.url), "utf8"),
      readFile(new URL("../components/legacy-javascript-practice.tsx", import.meta.url), "utf8"),
      readFile(new URL("./legacy-academy-practice.mjs", import.meta.url), "utf8"),
    ]);
    expect(assessmentRoute).toContain("getAcademyCourseIds()");
    expect(assessmentRoute).toContain("LegacyAcademyAssessmentView");
    expect(assessmentView).toContain("gradeAcademyAssessment");
    expect(assessmentView).toContain("حدنصاب: ۸۰٪");
    expect(assessmentAdapter).toContain('mr-siavash-ai.academy.assessments.v1');
    expect(assessmentModule).toContain("PASS_PERCENTAGE = 80");
    expect(practiceRoute).toContain('courseId === "javascript"');
    expect(practiceView).toContain("gradeAcademyChallenge");
    expect(practiceView).toContain("MANUAL OUTPUT CHECK");
    expect(practiceView).not.toContain("eval(");
    expect(practiceView).not.toContain("new Function(");
    expect(practiceModule).toContain("js-variables");
  });

  it("keeps administration, authoring, legacy and workspace surfaces out of search indexes", async () => {
    const privatePages = await Promise.all([
      readFile(new URL("admin-support.html", subAppRoot), "utf8"),
      readFile(new URL("academy-content-studio.html", subAppRoot), "utf8"),
      readFile(new URL("academy-runner.html", subAppRoot), "utf8"),
      readFile(new URL("legacy-app.html", subAppRoot), "utf8"),
      readFile(new URL("ai-workspace.html", subAppRoot), "utf8"),
    ]);

    for (const page of privatePages) {
      expect(page).toContain('<meta name="robots" content="noindex,nofollow">');
    }
  });

  it("provides canonical and social metadata for public course and news pages", async () => {
    const [kali, news, article] = await Promise.all([
      readFile(new URL("kali-linux.html", subAppRoot), "utf8"),
      readFile(new URL("news/index.html", subAppRoot), "utf8"),
      readFile(new URL("news/gpt-live-1-2-full-duplex-video.html", subAppRoot), "utf8"),
    ]);

    for (const page of [kali, news, article]) {
      expect(page).toContain('property="og:image"');
      expect(page).toContain('name="twitter:card"');
      expect(page).toContain('name="description"');
    }
    expect(kali).toContain(`<link rel="canonical" href="${productionOrigin}/kali-linux" />`);
    expect(news).toContain(`<link rel="canonical" href="${productionOrigin}/news">`);
    expect(article).toContain(`<link rel="canonical" href="${productionOrigin}/news/gpt-live-1-2-full-duplex-video">`);
  });

  it("publishes a unified sitemap for the host site and imported pages", async () => {
    const robots = await readFile(new URL("robots.txt", publicRoot), "utf8");
    const sitemap = createSitemapXml(productionOrigin, SITEMAP_STATIC_PUBLIC_PATHS);
    expect(robots).toContain(`${productionOrigin}/sitemap.xml`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/projects</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/knowledge</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/research</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/contact</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/ai-engineering</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/software-engineering</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/cybersecurity</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/lab</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/identity</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/site-map</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/learn</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/tools</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/json-workbench</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/subtitle-studio</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/subtitle-studio.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/projects.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/knowledge.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/research.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/contact.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/tools.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/json-workbench.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/identity.html</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/site-map.html</loc>`);
    for (const oldPath of ["ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html"]) {
      expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/${oldPath}</loc>`);
    }
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/</loc>`);
    expect(sitemap).toContain(`<loc>${productionOrigin}/kali-linux</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/mr-siavash-ai/kali-linux</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/workspace</loc>`);
    expect(sitemap).not.toContain(`<loc>${productionOrigin}/search</loc>`);
  });
});
