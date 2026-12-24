import { describe, expect, it } from "vitest";
import { filterKnowledgeArticles, knowledgeArticles } from "./knowledge";

describe("knowledge article filters", () => {
  it("keeps all six articles available without filters", () => {
    expect(filterKnowledgeArticles("")).toHaveLength(6);
    expect(filterKnowledgeArticles("   ")).toHaveLength(6);
  });
  it("filters by category and combines category with search", () => {
    expect(filterKnowledgeArticles("", "security").map((article) => article.id)).toEqual(["account-security-habits", "privacy-in-online-tools"]);
    expect(filterKnowledgeArticles("مستندات", "ai").map((article) => article.id)).toEqual(["verify-ai-answers"]);
  });
  it("searches titles, summaries, category labels, and practical steps", () => {
    expect(filterKnowledgeArticles("عیب‌یابی").map((article) => article.id)).toEqual(["debugging-method"]);
    expect(filterKnowledgeArticles("ورودی‌های نامعتبر").map((article) => article.id)).toEqual(["effective-python-practice"]);
  });
  it("returns no unrelated results and preserves the source catalogue", () => {
    expect(filterKnowledgeArticles("هیچ نتیجه‌ای نیست")).toEqual([]);
    expect(knowledgeArticles).toHaveLength(6);
  });
});
