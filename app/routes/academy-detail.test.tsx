import { PassThrough } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { Route } from "./+types/academy-detail";
import AcademyDetail from "./academy-detail";

async function renderAcademyDetail(slug: "software" | "ai" | "css" | "html") {
  const props = {
    loaderData: {
      path: {
        id: slug,
        slug,
        title: slug === "software" ? "مبانی مهندسی نرم‌افزار" : slug === "ai" ? "هوش مصنوعی" : slug.toUpperCase(),
        description: "مسیر آموزشی نمونه",
        level: "مقدماتی",
        lessons: 1,
        overview: "نمای کلی مسیر آموزشی",
        prerequisites: ["آشنایی اولیه"],
        outcomes: ["ساخت یک پروژهٔ کوچک"],
        modules: [{
          id: "module-1",
          title: "مبانی",
          outcome: "درک مفاهیم پایه",
          lessons: [{
            id: "lesson-1",
            slug: "first-lesson",
            title: "درس نخست",
            summary: "معرفی درس",
            available: false,
            statusLabel: "در حال تدوین",
          }],
        }],
      },
      contentSource: slug === "css" || slug === "html" ? "standalone" : "database",
    },
  } as unknown as Route.ComponentProps;

  return new Promise<string>((resolve, reject) => {
    let markup = "";
    const output = new PassThrough();
    output.on("data", (chunk: Buffer | string) => {
      markup += chunk.toString();
    });
    output.on("error", reject);
    output.on("end", () => resolve(markup));

    const stream = renderToPipeableStream(
      <MemoryRouter initialEntries={[`/academy/${slug}`]}>
        <AcademyDetail {...props} />
      </MemoryRouter>,
      {
        onAllReady() {
          stream.pipe(output);
        },
        onShellError(error) {
          reject(error);
        },
        onError(error) {
          reject(error);
        },
      },
    );
  });
}

describe("academy detail route bundle boundaries", () => {
  it("server-renders the deferred Python class on the software track", async () => {
    const markup = await renderAcademyDetail("software");

    expect(markup).toContain('class="python-class-section"');
    expect(markup).toContain("کلاس تعاملی پایتون");
    expect(markup).toContain("python-class-player");
  });

  it("renders the isolated AI course frame on the AI track", async () => {
    const markup = await renderAcademyDetail("ai");
    expect(markup).toContain("academy-embedded-course-frame");
    expect(markup).toContain('data-course-url="/courses/ai-course-pto.html.txt"');
    expect(markup).toContain("sandbox=\"allow-scripts\"");
  });


  it("renders CSS and HTML source documents and avoids unavailable generic actions", async () => {
    const cssMarkup = await renderAcademyDetail("css");
    const htmlMarkup = await renderAcademyDetail("html");

    expect(cssMarkup).toContain('data-course-url="/courses/css-course.html.txt"');
    expect(htmlMarkup).toContain('data-course-url="/courses/html-course.html.txt"');
    expect(cssMarkup).toContain('sandbox="allow-scripts"');
    expect(htmlMarkup).toContain('sandbox="allow-scripts"');
    expect(cssMarkup).not.toContain('href="/academy/css/assessment"');
    expect(cssMarkup).not.toContain('href="/academy/css/practice"');
    expect(htmlMarkup).not.toContain('href="/academy/html/assessment"');
    expect(htmlMarkup).not.toContain('href="/academy/html/practice"');
  });

  it("does not render the Python class on unrelated learning tracks", async () => {
    const markup = await renderAcademyDetail("ai");

    expect(markup).not.toContain("python-class-section");
    expect(markup).not.toContain("python-class-player");
  });
});
