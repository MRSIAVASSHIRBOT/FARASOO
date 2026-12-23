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
    expect(markup).toContain('id="main-content" tabindex="-1" class="site-main"');
    expect(markup).toContain("محتوای آزمون");
  });

  it("gives icon controls accessible names and exposes the theme toggle state", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <SiteShell><h1>محتوای آزمون</h1></SiteShell>
      </MemoryRouter>,
    );

    expect(markup).toContain('aria-label="حالت روشن"');
    expect(markup).toContain('aria-label="انتخاب رنگ و سبک نمایش"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-controls="theme-options"');
  });
});

describe("Fraso responsive and color-accessibility safeguards", () => {
  it("keeps the header and its popovers above the main content stacking context", () => {
    expect(css).toMatch(/\.site-header\s*\{[^}]*z-index:\s*30/s);
    expect(css).toMatch(/\.site-main,\s*\.site-footer\s*\{[^}]*z-index:\s*1/s);
    expect(css).toMatch(/\.theme-picker\s*\{[^}]*position:\s*relative/s);
  });

  it("anchors the mobile theme picker inside the viewport and keeps its options scrollable", () => {
    const correctionBlock = css.slice(css.lastIndexOf("/* Fraso mobile and visual-identity corrections"));
    expect(correctionBlock).toMatch(/\.theme-picker\s*\{[^}]*position:\s*relative/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*inset-inline-start:\s*auto/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*inset-inline-end:\s*auto/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*left:\s*0/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*right:\s*auto/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*max-width:\s*calc\(100vw - 28px\)/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*max-height:\s*min\(72vh, 520px\)/s);
    expect(correctionBlock).toMatch(/\.theme-menu\s*\{[^}]*overflow-y:\s*auto/s);
  });

  it("keeps the mobile primary navigation visible and horizontally scrollable", () => {
    const correctionBlock = css.slice(css.lastIndexOf("/* Fraso quality corrections"));
    expect(correctionBlock).toMatch(/\.site-header\s*\{[^}]*flex-wrap:\s*wrap/s);
    expect(correctionBlock).toMatch(/\.primary-nav\s*\{[^}]*display:\s*flex/s);
    expect(correctionBlock).toMatch(/\.primary-nav\s*\{[^}]*overflow-x:\s*auto/s);
    expect(correctionBlock).toMatch(/\.primary-nav \.nav-link\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toMatch(/:where\(a, button, input, textarea, select, \[tabindex\]\):focus-visible/);
  });

  it("keeps light-mode text, muted labels, and all four theme accents at WCAG AA contrast", () => {
    const light = ruleBody('html[data-mode="light"]');
    const lightBackground = cssColor(light, "--bg");
    const lightText = cssColor(light, "--text");
    const lightMuted = cssColor(light, "--muted");
    const lightFaint = cssColor(light, "--faint");
    const lightInk = cssColor(light, "--accent-ink");

    expect(contrastRatio(lightText, lightBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(lightMuted, lightBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(lightFaint, lightBackground)).toBeGreaterThanOrEqual(4.5);

    for (const theme of ["lagoon", "grove", "clay", "iris"]) {
      const themeTokens = ruleBody(`html[data-mode="light"][data-theme="${theme}"]`);
      const accent = cssColor(themeTokens, "--accent");
      const accent2 = cssColor(themeTokens, "--accent2");
      expect(contrastRatio(accent, lightBackground), `${theme} accent on light surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(accent2, lightBackground), `${theme} accent2 on light surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(lightInk, accent), `${theme} text on accent`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps dark-mode text and theme accents readable", () => {
    const dark = ruleBody('html[data-mode="dark"]');
    const darkBackground = cssColor(dark, "--bg");
    const darkText = cssColor(dark, "--text");
    const darkMuted = cssColor(dark, "--muted");
    const darkFaint = cssColor(dark, "--faint");
    const darkInk = cssColor(dark, "--accent-ink");

    expect(contrastRatio(darkText, darkBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkMuted, darkBackground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkFaint, darkBackground)).toBeGreaterThanOrEqual(4.5);

    for (const theme of ["lagoon", "grove", "clay", "iris"]) {
      const themeTokens = ruleBody(`html[data-theme="${theme}"]`);
      const accent = cssColor(themeTokens, "--accent");
      expect(contrastRatio(darkInk, accent), `${theme} text on accent`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
