import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/academy-lesson";
import { createSocialMetadata } from "../lib/seo";
import { cloudflareContext } from "../lib/cloudflare-context";
import { getPublishedLessonBySlug } from "../lib/academy-repository";
import { MarkdownContent } from "../lib/markdown";
import { isLessonCompleted, setLessonCompletion } from "../lib/learning-progress";
import { recordLastLessonVisit } from "../lib/learning-journey";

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

export function createAcademyLessonMetaTitle(lesson: {
  title: string;
  courseTitle: string;
  courseSlug: string;
}): string {
  const conciseCourseLabels: Record<string, string> = {
    software: "نرم‌افزار",
    ai: "هوش مصنوعی",
    systems: "سیستم‌ها",
  };
  const courseLabel = conciseCourseLabels[lesson.courseSlug] ?? lesson.courseTitle;
  return `${lesson.title} | ${courseLabel} | فراسو`;
}

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const title = loaderData?.lesson
    ? createAcademyLessonMetaTitle(loaderData.lesson)
    : "درس آکادمی | فراسو";
  const description = loaderData?.lesson?.summary ?? "درس منتشرشده در آکادمی فراسو.";
  return [
    { title },
    { name: "description", content: description },
    ...createSocialMetadata(title, description, location.pathname),
  ];
};

export default function AcademyLesson({ loaderData }: Route.ComponentProps) {
  const { lesson } = loaderData;
  const [completed, setCompleted] = useState(false);
  const [progressReady, setProgressReady] = useState(false);
  const [progressMessage, setProgressMessage] = useState("وضعیت یادگیری فقط در همین مرورگر نگهداری می‌شود.");

  useEffect(() => {
    try {
      recordLastLessonVisit(window.localStorage, {
        courseSlug: lesson.courseSlug,
        lessonSlug: lesson.slug,
        courseTitle: lesson.courseTitle,
        lessonTitle: lesson.title,
      });
      setCompleted(isLessonCompleted(window.localStorage, lesson.courseSlug, lesson.id));
    } catch {
      setProgressMessage("ذخیره‌سازی محلی این مرورگر در دسترس نیست.");
    } finally {
      setProgressReady(true);
    }
  }, [lesson.courseSlug, lesson.id]);

  function toggleCompletion() {
    const next = !completed;
    try {
      const saved = setLessonCompletion(
        window.localStorage,
        lesson.courseSlug,
        lesson.id,
        next,
      );
      if (!saved) {
        setProgressMessage("تغییر ذخیره نشد؛ فضای ذخیره‌سازی مرورگر در دسترس نیست یا دادهٔ قبلی معتبر نیست.");
        return;
      }
      setCompleted(next);
      setProgressMessage(next ? "این درس در همین مرورگر به‌عنوان آموخته‌شده ثبت شد." : "علامت تکمیل این درس برداشته شد.");
    } catch {
      setProgressMessage("ذخیره‌سازی محلی این مرورگر در دسترس نیست.");
    }
  }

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

      <section className="lesson-progress-control" aria-label="پیشرفت یادگیری">
        <div>
          <span className="eyebrow">YOUR LEARNING PROGRESS</span>
          <strong>{completed ? "این درس را آموخته‌ام" : "هنوز این درس را تکمیل نکرده‌ای"}</strong>
          <p aria-live="polite">{progressMessage}</p>
        </div>
        <button
          className={completed ? "button button-outline" : "button button-primary"}
          type="button"
          onClick={toggleCompletion}
          disabled={!progressReady}
          aria-pressed={completed}
        >
          {completed ? "لغو علامت تکمیل" : "علامت‌گذاری به‌عنوان آموخته‌شده"}
        </button>
      </section>

      <nav className="article-back">
        <Link to={"/academy/" + lesson.courseSlug} className="button button-outline">
          بازگشت به مسیر آموزشی ↗
        </Link>
      </nav>
    </article>
  );
}
