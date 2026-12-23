/**
 * Shared canonical and social-card metadata for public Fraso routes.
 * The leaf route owns its metadata in React Router, so every page calls this helper.
 */
import { SITE_CONFIG } from "./site-config";

export function createSocialMetadata(
  title: string,
  description: string,
  pathname: string,
  ogType: "website" | "article" = "website",
) {
  const canonicalUrl = new URL(pathname, SITE_CONFIG.origin).toString();

  return [
    { tagName: "link", rel: "canonical", href: canonicalUrl },
    { property: "og:site_name", content: SITE_CONFIG.name },
    { property: "og:locale", content: SITE_CONFIG.locale },
    { property: "og:type", content: ogType },
    { property: "og:url", content: canonicalUrl },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
}
