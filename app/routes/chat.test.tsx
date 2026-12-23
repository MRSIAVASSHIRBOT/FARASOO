import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import ChatReadiness from "./chat";

describe("Chat readiness page", () => {
  it("explains the unavailable state without pretending chat is active", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/chat"]}>
        <ChatReadiness />
      </MemoryRouter>,
    );

    expect(markup).toContain("<h1>");
    expect(markup).toContain("هنوز آمادهٔ استفاده نیست");
    expect(markup).toContain("هیچ پیام");
    expect(markup).toContain("هیچ درخواستی به مدل");
    expect(markup).toContain('role="status" aria-live="polite"');
    expect(markup).toContain('href="/workspace"');
    expect(markup).toContain('href="/academy"');
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("<textarea");
    expect(markup).not.toContain("<input");
    expect(markup).not.toContain("<button");
  });
});
