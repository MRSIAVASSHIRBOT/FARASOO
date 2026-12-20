/**
 * Shared social-card metadata for public Fraso routes.
 * Canonical URL and site-wide Open Graph context are supplied by the root route.
 */
export function createSocialMetadata(title: string, description: string) {
  return [
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
}
