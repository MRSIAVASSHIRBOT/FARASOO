export const SITE_CONFIG = {
  name: "فراسو",
  alternateName: "FARASOO",
  origin: "https://mr-siavash-www-ai.mrsiavashirbot.workers.dev",
  language: "fa-IR",
  locale: "fa_IR",
  description: "فراسو یک پلتفرم فارسی برای یادگیری پروژه‌محور، ساخت نرم‌افزار، مطالعهٔ فناوری و تبدیل دانش به مهارت است.",
  aiCollaborator: "آریا",
} as const;

export function createWebsiteStructuredData() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_CONFIG.origin}/#website`,
    url: `${SITE_CONFIG.origin}/`,
    name: SITE_CONFIG.name,
    alternateName: SITE_CONFIG.alternateName,
    description: SITE_CONFIG.description,
    inLanguage: SITE_CONFIG.language,
  };
}
