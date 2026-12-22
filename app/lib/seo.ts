/**
 * Shared canonical and social-card metadata for public Fraso routes.
 * The leaf route owns its metadata in React Router, so every page calls this helper.
 */
const SITE_ORIGIN = "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev";
const SOCIAL_IMAGE = new URL("/og-image.svg", SITE_ORIGIN).toString();

export function createSocialMetadata(
  title: string,
  description: string,
  pathname: string,
  ogType: "website" | "article" = "website",
) {
  const canonicalUrl = new URL(pathname, SITE_ORIGIN).toString();

  return [
    { tagName: "link", rel: "canonical", href: canonicalUrl },
    { property: "og:site_name", content: "فراسو" },
    { property: "og:locale", content: "fa_IR" },
    { property: "og:type", content: ogType },
    { property: "og:url", content: canonicalUrl },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: SOCIAL_IMAGE },
    { property: "og:image:alt", content: "فراسو؛ یادگیری، اندیشیدن و مهندسی" },
    { property: "og:image:type", content: "image/svg+xml" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: SOCIAL_IMAGE },
  ];
}
