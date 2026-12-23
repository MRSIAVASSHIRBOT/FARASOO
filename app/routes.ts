import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("resume", "routes/resume.tsx"),
  route("academy", "routes/academy.tsx"),
  route("academy/:courseId", "routes/academy-detail.tsx"),
  route("academy/:courseId/assessment", "routes/academy-assessment.tsx"),
  route("academy/:courseId/practice", "routes/academy-practice.tsx"),
  route("academy/:courseId/:lessonSlug", "routes/academy-lesson.tsx"),
  route("news", "routes/news.tsx"),
  route("news/:slug", "routes/news-detail.tsx"),
  route("search", "routes/search.tsx"),
  route("workspace", "routes/workspace.tsx"),
  route("about", "routes/about.tsx"),
  route("privacy", "routes/privacy.tsx"),
  route("terms", "routes/terms.tsx"),
  route("telegram", "routes/telegram.tsx"),
  route("api/chat/v1/guest-session", "routes/api.chat.v1.guest-session.ts"),
  route("api/chat/v1/models", "routes/api.chat.v1.models.ts"),
  route("api/chat/v1/completions", "routes/api.chat.v1.completions.ts"),
  route("sitemap.xml", "routes/sitemap.ts"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
