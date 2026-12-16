import { describe, expect, it } from "vitest";
import type { Article } from "./content";
import {
  buildCanonicalArticleUrl,
  canTransitionEditorialStatus,
  normalizeArticleSlug,
  validateArticleForReview,
} from "./editorial";

const validArticle: Article = {
  slug: "responsible-publishing",
  title: "انتشار مسئولانه",
  excerpt: "چک‌لیست تحریریه",
  telegramTeaser: "خلاصهٔ مطلب",
  category: "تحریریه",
  readTime: "۳ دقیقه",
  publishedAt: "2026-12-16",
  paragraphs: ["متن کامل مطلب."],
  sources: [{ label: "سند مرجع", url: "https://example.org/reference" }],
};

describe("editorial workflow", () => {
  it("normalizes a Latin slug", () => {
    expect(normalizeArticleSlug("  Responsible Publishing! ")).toBe("responsible-publishing");
  });

  it("rejects empty or non-Latin slugs", () => {
    expect(normalizeArticleSlug("خبر مهم")).toBe("");
  });

  it("accepts a complete article for editorial review", () => {
    expect(validateArticleForReview(validArticle)).toEqual([]);
  });

  it("requires a source before review", () => {
    expect(validateArticleForReview({ ...validArticle, sources: [] }).map((issue) => issue.field)).toContain("sources");
  });

  it("rejects unsafe source protocols", () => {
    const issues = validateArticleForReview({
      ...validArticle,
      sources: [{ label: "منبع", url: "javascript:alert(1)" }],
    });
    expect(issues.some((issue) => issue.field === "sources")).toBe(true);
  });

  it("requires body text and a Telegram teaser", () => {
    const issues = validateArticleForReview({ ...validArticle, paragraphs: ["  "], telegramTeaser: "" });
    expect(issues.map((issue) => issue.field)).toEqual(expect.arrayContaining(["body", "telegramTeaser"]));
  });

  it("allows draft to review and review to publish, but not draft to publish", () => {
    expect(canTransitionEditorialStatus("draft", "review")).toBe(true);
    expect(canTransitionEditorialStatus("review", "published")).toBe(true);
    expect(canTransitionEditorialStatus("draft", "published")).toBe(false);
    expect(canTransitionEditorialStatus("published", "draft")).toBe(false);
  });

  it("builds a canonical URL from a valid slug and origin", () => {
    expect(buildCanonicalArticleUrl("responsible-publishing", "https://fraso.example"))
      .toBe("https://fraso.example/news/responsible-publishing");
  });

  it("rejects malformed slugs and non-web origins", () => {
    expect(() => buildCanonicalArticleUrl("../admin", "https://fraso.example")).toThrow();
    expect(() => buildCanonicalArticleUrl("valid-slug", "javascript:alert(1)")).toThrow();
  });
});
