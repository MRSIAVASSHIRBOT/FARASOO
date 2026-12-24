import { RouterContextProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { cloudflareContext } from "../lib/cloudflare-context";
import { action, loader } from "./api.admin";

function context(env: Record<string, unknown> = {}) {
  const value = new RouterContextProvider();
  value.set(cloudflareContext, { env: env as never, ctx: {} as never });
  return value;
}
function postRequest(origin = "https://farasoo.example") {
  return new Request("https://farasoo.example/api/admin", {
    method: "POST",
    headers: {
      Origin: origin,
      "Sec-Fetch-Site": origin === "https://farasoo.example" ? "same-origin" : "cross-site",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ intent: "article.create", article: {} }),
  });
}

describe("FARASOO admin API default-deny boundary", () => {
  it("does not return dashboard data when Access has not been configured", async () => {
    const response = await loader({
      request: new Request("https://farasoo.example/api/admin"),
      context: context(),
    } as never);
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({
      state: "admin_access_not_configured",
    });
  });

  it("rejects cross-origin mutations before access verification", async () => {
    const response = await action({
      request: postRequest("https://attacker.example"),
      context: context(),
    } as never);
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "origin_not_allowed" },
    });
  });

  it("requires a signed Access assertion for same-origin mutations", async () => {
    const response = await action({
      request: postRequest(),
      context: context(),
    } as never);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "admin_access_not_configured" },
    });
  });
});
