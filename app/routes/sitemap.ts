import type { Route } from "./+types/sitemap";
import { cloudflareContext } from "../lib/cloudflare-context";
import { listPublishedCourses, listPublishedLessonPaths } from "../lib/academy-repository";
import { listPublishedArticles } from "../lib/editorial-repository";
import { articles as fallbackArticles, learningPaths } from "../lib/content";
import { createSitemapXml, SITEMAP_STATIC_PUBLIC_PATHS } from "../lib/sitemap";
import { SITE_CONFIG } from "../lib/site-config";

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

  const paths = new Set<string>(SITEMAP_STATIC_PUBLIC_PATHS);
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
