function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function createSitemapXml(origin: string, paths: readonly string[]): string {
  const base = new URL(origin);
  if (base.protocol !== "https:" || base.pathname !== "/" || base.search || base.hash) {
    throw new TypeError("Sitemap origin must be a clean HTTPS origin");
  }

  const uniquePaths = [...new Set(paths)];
  const locations = uniquePaths.map((path) => {
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("?") || path.includes("#")) {
      throw new TypeError("Sitemap paths must be root-relative paths without query or fragment");
    }
    const url = new URL(path, base);
    if (url.origin !== base.origin) throw new TypeError("Sitemap URL must stay on the configured origin");
    return `  <url><loc>${escapeXml(url.toString())}</loc></url>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...locations,
    "</urlset>",
    "",
  ].join("\n");
}


/** Public, non-personal pages that are not derived from D1 content. */
export const SITEMAP_STATIC_PUBLIC_PATHS = [
  "/", "/resume", "/academy", "/academy/html", "/academy/css", "/academy/python", "/academy/javascript", "/academy/git", "/academy/linux", "/academy/web-security", "/academy/html/assessment", "/academy/css/assessment", "/academy/javascript/assessment", "/academy/git/assessment", "/academy/linux/assessment", "/academy/web-security/assessment", "/academy/javascript/practice", "/news", "/news/gpt-live-1-2-full-duplex-video",
  "/kali-linux", "/projects", "/content", "/studio", "/agent", "/knowledge", "/research", "/contact", "/ai-engineering", "/software-engineering", "/cybersecurity", "/lab", "/identity", "/site-map", "/learn", "/tools", "/json-workbench", "/subtitle-studio", "/about", "/privacy", "/terms", "/telegram",
  "/mr-siavash-ai/academy.html", "/mr-siavash-ai/python.html",
  "/mr-siavash-ai/content.html",
  "/mr-siavash-ai/kali-linux",
] as const;
