import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import { SiteShell } from "./site-shell";

const css = readFileSync(new URL("../app.css", import.meta.url), "utf8");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...css.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))];
  if (matches.length === 0) throw new Error(`Missing CSS rule: ${selector}`);
  return matches.map((match) => match[1]).join(";");
}

function cssColor(body: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...body.matchAll(new RegExp(`(?:^|;)\\s*${escaped}:\\s*(#[0-9a-fA-F]{6})`, "g"))];
  const value = matches.at(-1)?.[1];
  if (!value) throw new Error(`Missing CSS color token: ${name}`);
  return value;
}

function relativeLuminance(color: string): number {
  const channels = color.slice(1).match(/.{2}/g)?.map((channel) => Number.parseInt(channel, 16) / 255);
  if (!channels || channels.length !== 3) throw new Error(`Invalid color: ${color}`);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe("SiteShell accessibility contracts", () => {
  it("renders a skip link, named navigation landmark, and focusable main landmark", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <SiteShell><h1>محتوای آزمون</h1></SiteShell>
      </MemoryRouter>,
    );

    expect(markup).toContain('class="skip-link" href="#main-content"');
    expect(markup).toContain('id="primary-navigation" class="primary-nav" aria-label="ناوبری اصلی"');
    expect(markup).toContain('class="menu-toggle"');
    expect(markup).toContain('aria-controls="site-nav-drawer"');
    expect(markup).toContain('id="site-nav-drawer"');
    expect(markup).toContain('role="dialog" aria-modal="true"');
    expect(markup).toContain("مسیرهای اصلی");
    expect(markup).toContain("محیط‌ها و ابزارها");
    expect(markup).toContain("فراسو و راهنما");

    expect(markup).toContain('id="main-content" tabindex="-1" class="site-main"');
    expect(markup).toContain("محتوای آزمون");
  });

  it("shows route context and useful parent navigation on nested pages", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/ai-studio/prompts"]}>
        <SiteShell><h1>آزمایش</h1></SiteShell>
      </MemoryRouter>,
    );
    expect(markup).toContain('class="site-context-bar"');
    expect(markup).toContain('aria-label="مسیر صفحه"');
    expect(markup).toContain("AI Studio");
    expect(markup).toContain("آزمایشگاه پرامپت");
    expect(markup).toContain("محیط هوش مصنوعی");
    expect(markup).toContain('href="/search"');
  });

  it("keeps a single accessible dark/light control and removes the extra theme menu", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <SiteShell><h1>محتوای آزمون</h1></SiteShell>
      </MemoryRouter>,
    );

    expect(markup).toContain('aria-label="حالت روشن"');
    expect(markup).toContain('class="icon-button mode-toggle"');
    expect(markup).not.toContain("theme-picker");
    expect(markup).not.toContain("theme-options");
    expect(markup).not.toContain("انتخاب رنگ و سبک نمایش");
  });
});

describe("Fraso responsive and color-accessibility safeguards", () => {
  it("keeps the header above page content without expensive decorative blur layers", () => {
    expect(css).toMatch(/\.site-header\s*\{[^}]*z-index:\s*30/s);
    expect(css).toMatch(/\.site-main,\s*\.site-footer\s*\{[^}]*z-index:\s*1/s);
    expect(css).toMatch(/\.ambient\s*\{[^}]*display:\s*none/s);
    expect(css).toMatch(/backdrop-filter:\s*none\s*!important/);
  });

  it("keeps the redesigned hero visual static and avoids blurred orbit effects", () => {
    expect(css).toMatch(/\.hero-art\s*\{[^}]*background:\s*var\(--panel\)/s);
    expect(css).toMatch(/\.orbit,\s*\.art-grid,\s*\.art-note,\s*\.art-coordinate\s*\{[^}]*display:\s*none/s);
    expect(css).toMatch(/\.hero-art-symbol\s*\{[^}]*max-width:\s*480px/s);
  });

  it("uses a grouped hamburger drawer on smaller screens and keeps the drawer keyboard-accessible", () => {
    const correctionBlock = css.slice(css.lastIndexOf("/* FARASOO responsive hamburger navigation"));
    expect(correctionBlock).toMatch(/@media \(max-width: 1060px\)/);
    expect(correctionBlock).toMatch(/\.primary-nav\s*\{\s*display:\s*none !important/s);
    expect(correctionBlock).toMatch(/\.menu-toggle\s*\{[^}]*display:\s*inline-flex/s);
    expect(correctionBlock).toMatch(/\.site-nav-drawer\.is-open/);
    expect(correctionBlock).toMatch(/\.site-nav-groups\s*\{[^}]*grid-template-columns/s);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/:where\(a, button, input, textarea, select, \[tabindex\]\):focus-visible/);
  });
  it("removes the retired multi-palette picker and theme attributes from shipped CSS", () => {
    for (const selector of [
      ".theme-picker", ".theme-trigger", ".theme-dot", ".theme-menu",
      ".theme-option", ".theme-swatch", ".theme-check", ".swatch-grove",
      ".swatch-clay", ".swatch-iris",
    ]) {
      expect(css).not.toContain(selector);
    }
    expect(css).not.toContain("data-theme=");
    expect(css).not.toContain("data-atmosphere");
  });

  it("uses the light lavender-blue palette with accessible contrast", () => {
    const light = ruleBody('html[data-mode="light"]');
    const background = cssColor(light, "--bg");
    const textColor = cssColor(light, "--text");
    const muted = cssColor(light, "--muted");
    const faint = cssColor(light, "--faint");
    const accent = cssColor(light, "--accent");
    const accentInk = cssColor(light, "--accent-ink");

    expect(background).toBe("#f6f6fb");
    expect(accent).toBe("#6956d8");
    expect(contrastRatio(textColor, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(muted, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(faint, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accent, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accentInk, accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("uses the refreshed charcoal-lavender dark palette with accessible contrast", () => {
    const dark = ruleBody('html[data-mode="dark"]');
    const background = cssColor(dark, "--bg");
    const textColor = cssColor(dark, "--text");
    const muted = cssColor(dark, "--muted");
    const faint = cssColor(dark, "--faint");
    const accent = cssColor(dark, "--accent");
    const accentInk = cssColor(dark, "--accent-ink");

    expect(background).toBe("#10131b");
    expect(accent).toBe("#a99bff");

    expect(contrastRatio(textColor, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(muted, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(faint, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accent, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accentInk, accent)).toBeGreaterThanOrEqual(4.5);
  });
});
