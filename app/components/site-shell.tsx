import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";

type ThemeName = "lagoon" | "grove" | "clay" | "iris";
type ModeName = "dark" | "light";
type AtmosphereName = "studio" | "orbit";
const themes: { id: ThemeName; label: string; note: string }[] = [
  { id: "lagoon", label: "دریا", note: "فیروزه‌ای" },
  { id: "grove", label: "جنگل", note: "سبز آرام" },
  { id: "clay", label: "خاک", note: "گرم و روشن" },
  { id: "iris", label: "زنبق", note: "بنفش ملایم" },
];
const atmospheres: { id: AtmosphereName; label: string; note: string }[] = [
  { id: "studio", label: "استودیو آرام", note: "مینیمال و متمرکز" },
  { id: "orbit", label: "مدار پویا", note: "فنی و آینده‌نگر" },
];
const navItems = [
  { to: "/", label: "خانه", end: true },
  { to: "/resume", label: "رزومه", end: false, prefetch: "render" },
  { to: "/academy", label: "آکادمی", end: false },
  { to: "/news", label: "خبر و مقاله", end: false },
  { to: "/workspace", label: "فضای کار", end: false },
  { to: "/search", label: "جست‌وجو", end: false },
  { to: "/about", label: "درباره", end: false },
  { to: "/mr-siavash-ai/", label: "MR_SIAVASH_AI", external: true },
  { to: "/telegram", label: "ربات تلگرام", end: false },
];

export function SiteShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>("lagoon");
  const [mode, setMode] = useState<ModeName>("dark");
  const [atmosphere, setAtmosphere] = useState<AtmosphereName>("studio");
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const themePickerRef = useRef<HTMLDivElement>(null);
  const themeTriggerRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  // Read saved preferences before allowing the defaults to be written back.
  // This prevents the first render from overwriting the user's prior choices.
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("fraso-theme");
      const savedMode = window.localStorage.getItem("fraso-mode");
      const savedAtmosphere = window.localStorage.getItem("fraso-atmosphere");
      if (themes.some((item) => item.id === savedTheme)) setTheme(savedTheme as ThemeName);
      if (savedMode === "light" || savedMode === "dark") setMode(savedMode);
      if (atmospheres.some((item) => item.id === savedAtmosphere)) setAtmosphere(savedAtmosphere as AtmosphereName);
    } catch {
      // Keep the accessible defaults when browser storage is unavailable.
    } finally {
      setPreferencesReady(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.mode = mode;
    document.documentElement.dataset.atmosphere = atmosphere;

    if (!preferencesReady) return;
    try {
      window.localStorage.setItem("fraso-theme", theme);
      window.localStorage.setItem("fraso-mode", mode);
      window.localStorage.setItem("fraso-atmosphere", atmosphere);
    } catch {
      // Theme selection still works for the current page without persistence.
    }
  }, [theme, mode, atmosphere, preferencesReady]);

  useEffect(() => {
    setThemeOpen(false);
    if (!window.matchMedia("(max-width: 700px)").matches) return;

    document.querySelector<HTMLElement>("#primary-navigation [aria-current='page']")
      ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
  }, [location.pathname]);

  useEffect(() => {
    if (!themeOpen) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !themePickerRef.current?.contains(event.target)) {
        setThemeOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setThemeOpen(false);
        themeTriggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePress);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [themeOpen]);

  return <div className="site-frame">
    <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
    <div className="ambient ambient-one" aria-hidden="true" />
    <div className="ambient ambient-two" aria-hidden="true" />
    <header className="site-header">
      <Link to="/" className="brand-lockup" aria-label="فراسو، صفحهٔ اصلی"><span className="brand-mark">ف</span><span className="brand-copy"><strong>فراسو</strong><small>ARIA · AI CO-CREATOR</small></span></Link>
      
      <nav id="primary-navigation" className="primary-nav" aria-label="ناوبری اصلی">
        {navItems.map((item) => item.external
          ? <a
              key={item.to}
              href={item.to}
              className={location.pathname.startsWith(item.to) ? "nav-link is-active" : "nav-link"}
              aria-current={location.pathname.startsWith(item.to) ? "page" : undefined}
            >{item.label}</a>
          : <NavLink key={item.to} to={item.to} end={item.end} prefetch={item.to === "/resume" ? "render" : "intent"} className={({ isActive }) => isActive ? "nav-link is-active" : "nav-link"}>{item.label}</NavLink>)}
      </nav>
      <div className="header-actions">
        <button className="icon-button mode-toggle" type="button" onClick={() => setMode((value) => value === "dark" ? "light" : "dark")} aria-label={mode === "dark" ? "حالت روشن" : "حالت تاریک"} title={mode === "dark" ? "حالت روشن" : "حالت تاریک"}>{mode === "dark" ? <SunIcon /> : <MoonIcon />}</button>
        <div className="theme-picker" ref={themePickerRef}>
          <button className="theme-trigger" type="button" ref={themeTriggerRef} aria-label="انتخاب رنگ و سبک نمایش" aria-expanded={themeOpen} aria-controls="theme-options" onClick={() => setThemeOpen((value) => !value)}><span className="theme-dot" /> پوسته <ChevronIcon /></button>
          {themeOpen && <div className="theme-menu" id="theme-options" role="group" aria-label="انتخاب رنگ و سبک"><div className="theme-menu-label">رنگ امضای فراسو</div>{themes.map((item) => <button className={`theme-option ${theme === item.id ? "is-selected" : ""}`} type="button" key={item.id} aria-pressed={theme === item.id} onClick={() => setTheme(item.id)}><span className={`theme-swatch swatch-${item.id}`} /><span><strong>{item.label}</strong><small>{item.note}</small></span>{theme === item.id && <span className="theme-check">✓</span>}</button>)}<div className="theme-menu-divider" /><div className="theme-menu-label">حال‌وهوای طراحی</div><div className="atmosphere-options">{atmospheres.map((item) => <button className={`atmosphere-option ${atmosphere === item.id ? "is-selected" : ""}`} type="button" key={item.id} aria-pressed={atmosphere === item.id} onClick={() => setAtmosphere(item.id)}><strong>{item.label}</strong><small>{item.note}</small></button>)}</div></div>}
        </div>
        <Link to="/workspace" className="header-cta">بازکردن دفتر کار <ArrowIcon /></Link>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="site-main">{children}</main>
    <footer className="site-footer">
      <div className="footer-top"><div><span className="eyebrow">A PLACE TO THINK & BUILD</span><h2>از یادگیری تا ساختن؛ <em>یک قدم جلوتر.</em></h2></div><Link to="/" className="footer-mark" aria-label="بازگشت به خانه"><svg className="footer-symbol" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15" /><path d="M24 3v8m0 26v8M3 24h8m26 0h8M9.2 9.2l5.7 5.7m18.2 18.2 5.7 5.7m0-29.4-5.7 5.7M14.9 33.1l-5.7 5.7" /></svg></Link></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} فراسو · همکاری انسان و هوش مصنوعی</span><span>ساخته‌شده برای یادگیری، تجربه و خلق‌کردن.</span><div className="footer-legal-links"><Link to="/telegram">ربات تلگرام</Link><Link to="/privacy">حریم خصوصی</Link><Link to="/terms">شرایط استفاده</Link><Link to="/about">دربارهٔ این فضا <ArrowIcon /></Link></div></div>
    </footer>
  </div>;
}

function SunIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>; }
function MoonIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.7 8.7 0 1 0 20.2 15.1Z" /></svg>; }
function ChevronIcon() { return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>; }
function ArrowIcon() { return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>; }
