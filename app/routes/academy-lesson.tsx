import { Link } from "react-router";
import type { Route } from "./+types/academy-lesson";
import { cloudflareContext } from "../lib/cloudflare-context";
import { getPublishedLessonBySlug } from "../lib/academy-repository";
import { MarkdownContent } from "../lib/markdown";

export async function loader({ params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  if (!env.DB) throw new Response("درس پیدا نشد", { status: 404 });

  const lesson = await getPublishedLessonBySlug(
    env.DB,
    params.courseId ?? "",
    params.lessonSlug ?? "",
  );
  if (!lesson) throw new Response("درس پیدا نشد", { status: 404 });
  return { lesson };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  {
    title: loaderData?.lesson
      ? loaderData.lesson.title + " | " + loaderData.lesson.courseTitle + " | فراسو"
      : "درس آکادمی | فراسو",
  },
  {
    name: "description",
    content: loaderData?.lesson?.summary ?? "درس منتشرشده در آکادمی فراسو.",
  },
];

export default function AcademyLesson({ loaderData }: Route.ComponentProps) {
  const { lesson } = loaderData;
  return (
    <article className="article-page">
      <nav className="article-breadcrumb">
        <Link to="/academy">آکادمی</Link>
        <span>/</span>
        <Link to={"/academy/" + lesson.courseSlug}>{lesson.courseTitle}</Link>
        <span>/</span>
        <span>{lesson.title}</span>
      </nav>

      <header className="article-header">
        <div className="article-meta">
          <span>{lesson.courseLevel}</span>
          {lesson.moduleTitle && <span>{lesson.moduleTitle}</span>}
          <span>{lesson.readTime} مطالعه</span>
        </div>
        <h1>{lesson.title}</h1>
        {lesson.summary && <p>{lesson.summary}</p>}
      </header>

      <div className="article-body">
        <MarkdownContent source={lesson.paragraphs.join("\n\n")} />
      </div>

      <nav className="article-back">
        <Link to={"/academy/" + lesson.courseSlug} className="button button-outline">
          بازگشت به مسیر آموزشی ↗
        </Link>
      </nav>
    </article>
  );
}
