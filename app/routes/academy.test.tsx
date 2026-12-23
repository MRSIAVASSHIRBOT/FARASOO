import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { Route } from "./+types/academy";
import Academy from "./academy";

describe("Academy course navigation", () => {
  it("makes the full course row a link and publishes HTML and CSS paths", () => {
    const props = { loaderData: { courses: null } } as unknown as Route.ComponentProps;
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/academy"]}>
        <Academy {...props} />
      </MemoryRouter>,
    );
    expect(markup).toContain('href="/academy/ai"');
    expect(markup).toContain('href="/academy/html"');
    expect(markup).toContain('href="/academy/css"');
    expect(markup).toContain('class="academy-path"');
    expect(markup).toContain('class="academy-path-open"');
    expect(markup).not.toContain("path-cyan");
    expect(markup).not.toContain("path-violet");
    expect(markup).not.toContain("path-amber");

    const emptyDatabaseProps = { loaderData: { courses: [] } } as unknown as Route.ComponentProps;
    const emptyDatabaseMarkup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/academy"]}>
        <Academy {...emptyDatabaseProps} />
      </MemoryRouter>,
    );
    expect(emptyDatabaseMarkup).toContain('href="/academy/ai"');
    expect(emptyDatabaseMarkup).toContain('href="/academy/html"');
    expect(emptyDatabaseMarkup).toContain('href="/academy/css"');
  });
});
