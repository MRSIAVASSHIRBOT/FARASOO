import type { Article } from "./content";

export type EditorialStatus = "draft" | "review" | "published" | "archived";
export type EditorialIssue = {
  field: "slug" | "title" | "excerpt" | "body" | "telegramTeaser" | "sources" | "publishedAt";
  message: string;
};

const allowedTransitions: Record<EditorialStatus, EditorialStatus[]> = {
  draft: ["review", "archived"],
  review: ["draft", "published", "archived"],
  published: ["archived"],
  archived: ["draft"],
};

export function normalizeArticleSlug(input: string): string {
  return input
    .normalize("NFKD")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function canTransitionEditorialStatus(
  current: EditorialStatus,
  next: EditorialStatus,
): boolean {
  return allowedTransitions[current].includes(next);
}

export function validateArticleForReview(article: Partial<Article>): EditorialIssue[] {
  const issues: EditorialIssue[] = [];
  if (!article.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) {
    issues.push({ field: "slug", message: "شناسهٔ مطلب باید انگلیسی، یکتا و با خط تیره جدا شده باشد." });
  }
  if (!article.title?.trim()) issues.push({ field: "title", message: "عنوان مطلب الزامی است." });
  if (!article.excerpt?.trim()) issues.push({ field: "excerpt", message: "خلاصهٔ مطلب الزامی است." });
  if (!article.paragraphs?.some((paragraph) => paragraph.trim().length > 0)) {
    issues.push({ field: "body", message: "متن مطلب نباید خالی باشد." });
  }
  if (!article.telegramTeaser?.trim()) {
    issues.push({ field: "telegramTeaser", message: "خلاصهٔ مخصوص تلگرام الزامی است." });
  }
  if (!article.publishedAt || Number.isNaN(Date.parse(article.publishedAt))) {
    issues.push({ field: "publishedAt", message: "تاریخ مطلب معتبر نیست." });
  }
  const sources = article.sources ?? [];
  if (sources.length === 0) {
    issues.push({ field: "sources", message: "برای ارسال به بازبینی، دست‌کم یک منبع ثبت کنید." });
  } else {
    for (const source of sources) {
      let valid = false;
      try {
        const url = new URL(source.url);
        valid = (url.protocol === "https:" || url.protocol === "http:") && Boolean(source.label.trim());
      } catch {
        valid = false;
      }
      if (!valid) {
        issues.push({ field: "sources", message: "هر منبع باید عنوان و نشانی HTTP یا HTTPS معتبر داشته باشد." });
        break;
      }
    }
  }
  return issues;
}

export function buildCanonicalArticleUrl(slug: string, siteOrigin: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Invalid article slug");
  }
  const origin = new URL(siteOrigin);
  if (origin.protocol !== "https:" && origin.protocol !== "http:") {
    throw new Error("Invalid site origin");
  }
  return new URL(`/news/${slug}`, origin).toString();
}
