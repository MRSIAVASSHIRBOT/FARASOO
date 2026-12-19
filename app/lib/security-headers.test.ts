import { describe, expect, it } from "vitest";
import { applySecurityHeaders } from "./security-headers";

describe("Worker response security headers", () => {
  it("adds the baseline headers to HTTPS responses and preserves the response", async () => {
    const original = new Response("public page", {
      status: 201,
      statusText: "Created",
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60",
        "X-Frame-Options": "SAMEORIGIN",
      },
    });

    const response = applySecurityHeaders(
      new Request("https://preview.example.test/academy"),
      original,
    );

    expect(response.status).toBe(201);
    expect(response.statusText).toBe("Created");
    expect(response.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("no-store, max-age=0, must-revalidate");
    expect(response.headers.get("Pragma")).toBe("no-cache");
    expect(response.headers.get("Expires")).toBe("0");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("X-Frame-Options")).toBe("DENY");
    expect(response.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
    expect(response.headers.get("X-Permitted-Cross-Domain-Policies")).toBe("none");
    expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
    expect(response.headers.get("X-Robots-Tag")).toBeNull();
    expect(await response.text()).toBe("public page");
  });

  it("preserves caching for non-HTML assets", () => {
    const response = applySecurityHeaders(
      new Request("https://preview.example.test/assets/app-abc123.css"),
      new Response("body { color: teal }", {
        headers: {
          "Content-Type": "text/css",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      }),
    );

    expect(response.headers.get("Content-Type")).toBe("text/css");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
    expect(response.headers.get("Pragma")).toBeNull();
    expect(response.headers.get("Expires")).toBeNull();
  });

  it("marks workers.dev preview responses as non-indexable", () => {
    const response = applySecurityHeaders(
      new Request("https://preview-worker.account.workers.dev/academy"),
      new Response("preview page"),
    );

    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  });

  it("keeps the stable Fraso Production workers.dev hostname indexable", () => {
    const response = applySecurityHeaders(
      new Request("https://mr-siavash-www-ai.mrsiavashirbot.workers.dev/"),
      new Response("production page"),
    );

    expect(response.headers.get("X-Robots-Tag")).toBeNull();
  });

  it("does not add a noindex directive to custom production domains", () => {
    const response = applySecurityHeaders(
      new Request("https://fraso.example/academy"),
      new Response("production page"),
    );

    expect(response.headers.get("X-Robots-Tag")).toBeNull();
  });

  it("does not emit HSTS for local HTTP development", () => {
    const response = applySecurityHeaders(
      new Request("http://localhost:5173/"),
      new Response("local page"),
    );

    expect(response.headers.get("Strict-Transport-Security")).toBeNull();
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("does not introduce an untested Content-Security-Policy", () => {
    const response = applySecurityHeaders(
      new Request("https://preview.example.test/"),
      new Response("page"),
    );

    expect(response.headers.get("Content-Security-Policy")).toBeNull();
    expect(response.headers.get("Content-Security-Policy-Report-Only")).toBeNull();
  });
});
