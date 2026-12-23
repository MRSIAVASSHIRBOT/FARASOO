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
  "/", "/resume", "/academy", "/academy/html", "/academy/css", "/news",
  "/kali-linux", "/about", "/privacy", "/terms", "/telegram",
  "/mr-siavash-ai/", "/mr-siavash-ai/identity.html", "/mr-siavash-ai/learn.html",
  "/mr-siavash-ai/projects.html", "/mr-siavash-ai/knowledge.html",
  "/mr-siavash-ai/contact.html", "/mr-siavash-ai/studio.html",
  "/mr-siavash-ai/academy.html", "/mr-siavash-ai/python.html",
  "/mr-siavash-ai/subtitle-studio.html", "/mr-siavash-ai/research.html",
  "/mr-siavash-ai/ai-engineering.html", "/mr-siavash-ai/software-engineering.html",
  "/mr-siavash-ai/cybersecurity.html", "/mr-siavash-ai/lab.html",
  "/mr-siavash-ai/privacy.html", "/mr-siavash-ai/tools.html",
  "/mr-siavash-ai/json-workbench.html", "/mr-siavash-ai/content.html",
  "/mr-siavash-ai/agent.html", "/mr-siavash-ai/site-map.html",
  "/mr-siavash-ai/kali-linux", "/mr-siavash-ai/news/",
  "/mr-siavash-ai/news/gpt-live-1-2-full-duplex-video.html",
] as const;
