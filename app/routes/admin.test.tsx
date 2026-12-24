import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { Route as AdminRoute } from "./+types/admin";
import AdminPage from "./admin";

describe("Admin page authorization states", () => {
  it("does not render administration controls before Access is configured", () => {
    const props = {
      loaderData: { state: "admin_access_not_configured" },
    } as unknown as AdminRoute.ComponentProps;
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminPage {...props} />
      </MemoryRouter>,
    );
    expect(markup).toContain("مرکز مدیریت");
    expect(markup).toContain("به‌صورت پیش‌فرض قفل است");
    expect(markup).not.toContain("افزودن مقاله");
    expect(markup).not.toContain("ثبت پیش‌نویس مدل");
  });
});
