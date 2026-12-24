import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import type { Route as AdminRoute } from "./+types/admin";
import AdminPage from "./admin";

describe("Admin page authorization states", () => {
  it("does not render administration controls before Access is configured", () => {
    const props = {
      loaderData: { state: "admin_access_not_configured" },
    } as unknown as AdminRoute.ComponentProps;
    const router = createMemoryRouter(
      [{ path: "/admin", element: <AdminPage {...props} /> }],
      { initialEntries: ["/admin"] },
    );
    const markup = renderToStaticMarkup(<RouterProvider router={router} />);
    expect(markup).toContain("مرکز مدیریت");
    expect(markup).toContain("به‌صورت پیش‌فرض قفل است");
    expect(markup).not.toContain("افزودن مقاله");
    expect(markup).not.toContain("ثبت پیش‌نویس مدل");
  });
});
