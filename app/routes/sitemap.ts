import type { Route } from "./+types/sitemap";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedCourses, listPublishedLessonPaths } from "../lib/academy-repository";
import { listPublishedArticles } from "../lib/editorial-repository";
import { articles as fallbackArticles, learningPaths } from "../lib/content";
import { createSitemapXml } from "../lib/sitemap";
import { SITE_CONFIG } from "../lib/site-config";

const staticPublicPaths = [
  "/", "/resume", "/academy", "/academy/html", "/academy/css", "/news",
  "/kali-linux", "/about", "/privacy", "/terms", "/telegram",
  "/mr-siavash-ai/", "/mr-siavash-ai/identity.html", "/mr-siavash-ai/learn.html",
  "/mr-siavash-ai/projects.html", "/mr-siavash-ai/knowledge.html",
  "/mr-siavash-ai/contact.html", "/mr-siavash-ai/studio.html",
  "/mr-siavash-ai/academy.html", "/mr-siavash-ai/python.html",
  "/mr-siavash-ai/subtitle-studio.html", "/mr-siavash-ai/research.html",
  "/mr-siavash-ai/ai-engineering.html", "/mr-siavash-ai/software-engineering.html",
  "/mr-siavash-ai/cybersecurity.html", "/mr-siavash-ai/lab.html",
  "/mr-siavash-ai/privacy.html", "/mr-siavash-ai/tools.html",
  "/mr-siavash-ai/json-workbench.html", "/mr-siavash-ai/content.html",
  "/mr-siavash-ai/agent.html", "/mr-siavash-ai/site-map.html",
  "/mr-siavash-ai/kali-linux", "/mr-siavash-ai/news/",
  "/mr-siavash-ai/news/gpt-live-1-2-full-duplex-video.html",
] as const;

function validSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const [courses, lessons, publicArticles] = env.DB
    ? await Promise.all([
        listPublishedCourses(env.DB),
        listPublishedLessonPaths(env.DB),
        listPublishedArticles(env.DB, 50),
      ])
    : [
        learningPaths.map((course) => ({ slug: course.id })),
        [],
        fallbackArticles,
      ];

  const paths = new Set<string>(staticPublicPaths);
  for (const course of courses) {
    if (validSlug(course.slug)) paths.add(`/academy/${course.slug}`);
  }
  for (const lesson of lessons) {
    if (validSlug(lesson.courseSlug) && validSlug(lesson.lessonSlug)) {
      paths.add(`/academy/${lesson.courseSlug}/${lesson.lessonSlug}`);
    }
  }
  for (const article of publicArticles) {
    if (validSlug(article.slug)) paths.add(`/news/${article.slug}`);
  }

  const xml = createSitemapXml(SITE_CONFIG.origin, [...paths]);
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
