import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import type { Route as AdminRoute } from "./+types/admin";
import AdminPage from "./admin";

describe("Admin page authorization states", () => {
  it("renders the academy management entry only inside the protected admin page", () => {
    const props = {
      loaderData: {
        state: "ready",
        adminEmail: "admin@example.test",
        summary: {
          totalArticles: 0,
          publishedArticles: 0,
          draftArticles: 0,
          reviewArticles: 0,
          archivedArticles: 0,
          modelDrafts: 0,
          guestSessions: 0,
        },
        articles: [],
        models: [],
        settings: {
          guestQuota: {
            maxRequestsPerUtcDay: 20,
            maxInputCharactersPerUtcDay: 10000,
            maxOutputTokensPerUtcDay: 2048,
          },
          maintenance: {
            enabled: false,
            message: "در حال به‌روزرسانی",
          },
        },
        auditEvents: [],
        academy: [{
          id: "course-test",
          slug: "course-test",
          title: "دورهٔ نمونه",
          summary: "خلاصه",
          level: "پایه",
          status: "draft",
          sortOrder: 10,
          overview: "",
          prerequisites: [],
          outcomes: [],
          updatedAt: "2026-12-24T00:00:00.000Z",
          modules: [],
          lessons: [],
        }],
      },
    } as unknown as AdminRoute.ComponentProps;
    const router = createMemoryRouter(
      [{ path: "/admin", element: <AdminPage {...props} /> }],
      { initialEntries: ["/admin"] },
    );
    const markup = renderToStaticMarkup(<RouterProvider router={router} />);
    expect(markup).toContain("آکادمی و دوره‌ها");
    expect(markup).toContain("مدیریت آکادمی");
    expect(markup).toContain("محافظت‌شده با Cloudflare Access");
  });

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
