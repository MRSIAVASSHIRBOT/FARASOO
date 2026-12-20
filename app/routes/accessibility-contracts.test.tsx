import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { Route as HomeRoute } from "./+types/home";
import type { Route as AssessmentRoute } from "./+types/academy-assessment";
import Home from "./home";
import AcademyAssessment from "./academy-assessment";
import { courseAssessments } from "../lib/assessments";

describe("public page accessibility contracts", () => {
  it("exposes the decorative homepage artwork as one named graphic", () => {
    const loaderData = { courses: null } as unknown as HomeRoute.ComponentProps["loaderData"];
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <Home loaderData={loaderData} />
      </MemoryRouter>,
    );

    expect(markup).toContain(
      'class="hero-art" role="img" aria-label="نمای گرافیکی انتزاعی فراسو"',
    );
  });

  it("announces assessment progress and keeps questions grouped with named radio options", () => {
    const loaderData = { assessment: courseAssessments.software } as unknown as AssessmentRoute.ComponentProps["loaderData"];
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/academy/software/assessment"]}>
        <AcademyAssessment loaderData={loaderData} />
      </MemoryRouter>,
    );

    expect(markup).toContain(
      'class="assessment-progress" role="status" aria-live="polite" aria-atomic="true"',
    );
    expect((markup.match(/<fieldset class="assessment-question"/g) ?? [])).toHaveLength(5);
    expect((markup.match(/type="radio"/g) ?? [])).toHaveLength(20);
    expect(markup).toContain("<legend>");
    expect(markup).toContain("۰ از ۵ پرسش پاسخ داده شده");
  });
});
