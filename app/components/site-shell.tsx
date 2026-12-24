import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";

type ModeName = "dark" | "light";
type NavigationItem = { to: string; label: string; end?: boolean; external?: boolean };

const navItems: NavigationItem[] = [
  { to: "/", label: "خانه", end: true },
  { to: "/resume", label: "رزومه", end: false },
  { to: "/academy", label: "آکادمی", end: false },
  { to: "/projects", label: "پروژه‌ها", end: false },
  { to: "/news", label: "خبر و مقاله", end: false },
  { to: "/workspace", label: "فضای کار", end: false },
  { to: "/search", label: "جست‌وجو", end: false },
  { to: "/about", label: "درباره", end: false },
  { to: "/telegram", label: "ربات تلگرام", end: false },
  { to: "/chat", label: "گفت‌وگوی هوش مصنوعی", end: false },
];

const navGroups: { title: string; items: NavigationItem[] }[] = [
  { title: "مسیرهای اصلی", items: [navItems[0], navItems[2], navItems[3], navItems[1], navItems[4]] },
  { title: "یادگیری", items: [
      { to: "/learn", label: "مسیرهای یادگیری" },
      navItems[2],
    ] },
  { title: "محیط‌ها و ابزارها", items: [navItems[5], navItems[9], navItems[6], { to: "/tools", label: "ابزارها" }, { to: "/studio", label: "استودیوی دیجیتال" }, { to: "/content", label: "مرکز محتوا" }, { to: "/json-workbench", label: "کارگاه JSON" }, { to: "/subtitle-studio", label: "استودیوی زیرنویس" }, navItems[8]] },
  { title: "دانش و پژوهش", items: [
      { to: "/agent", label: "رابط عامل‌های هوشمند" },
      { to: "/knowledge", label: "دانش‌نامه" },
      { to: "/research", label: "پژوهش" },
    ] },
  { title: "مهندسی و آزمایشگاه", items: [
      { to: "/ai-engineering", label: "مهندسی هوش مصنوعی" },
      { to: "/software-engineering", label: "مهندسی نرم‌افزار" },
      { to: "/cybersecurity", label: "امنیت دفاعی" },
      { to: "/lab", label: "آزمایشگاه فنی" },
    ] },
  {
    title: "فراسو و راهنما",
    items: [
      navItems[7],
      { to: "/identity", label: "پروفایل دیجیتال" },
      { to: "/site-map", label: "نقشهٔ سایت" },
      { to: "/contact", label: "ارتباط" },
      { to: "/privacy", label: "حریم خصوصی" },
      { to: "/terms", label: "شرایط استفاده" },
    ],
  },
];

export function SiteShell({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ModeName>("dark");
  const [preferencesReady, setPreferencesReady] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const adminShortcutRef = useRef({ count: 0, startedAt: 0, timer: 0 as number | 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      const savedMode = window.localStorage.getItem("fraso-mode");
      if (savedMode === "light" || savedMode === "dark") setMode(savedMode);
    } catch {
      // Keep the accessible default when browser storage is unavailable.
    } finally {
      setPreferencesReady(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute("content", mode === "dark" ? "#111316" : "#f6f2ea");

    if (!preferencesReady) return;
    try {
      window.localStorage.setItem("fraso-mode", mode);
    } catch {
      // Mode switching still works for the current page without persistence.
    }
  }, [mode, preferencesReady]);


  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.classList.toggle("site-menu-open", menuOpen);
    return () => document.body.classList.remove("site-menu-open");
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const drawer = drawerRef.current;
    const closeButton = drawer?.querySelector<HTMLButtonElement>(".site-nav-close");
    closeButton?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key !== "Tab" || !drawer) return;
      const items = [...drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')]
        .filter((item) => item.getClientRects().length > 0);
      if (!items.length) {
        event.preventDefault();
        closeButton?.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 700px)").matches) return;

    document.querySelector<HTMLElement>("#primary-navigation [aria-current='page']")
      ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
  }, [location.pathname]);

  return <div className="site-frame">
    <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
    <header className="site-header">
      <Link
        to="/"
        className="brand-lockup"
        aria-label="فراسو، صفحهٔ اصلی"
        onClick={(event) => {
          event.preventDefault();
          const sequence = adminShortcutRef.current;
          const now = Date.now();
          if (sequence.timer) window.clearTimeout(sequence.timer);
          if (now - sequence.startedAt > 2_500) sequence.count = 0;
          sequence.startedAt = now;
          sequence.count += 1;
          if (sequence.count >= 7) {
            sequence.count = 0;
            sequence.startedAt = 0;
            sequence.timer = 0;
            navigate("/admin");
            return;
          }
          sequence.timer = window.setTimeout(() => {
            sequence.count = 0;
            sequence.startedAt = 0;
            sequence.timer = 0;
            navigate("/");
          }, 700);
        }}
      >
        <span className="brand-mark">ف</span>
        <span className="brand-copy">
          <strong>فراسو</strong>
          <small>LEARN · BUILD · SHARE</small>
        </span>
      </Link>

      <nav id="primary-navigation" className="primary-nav" aria-label="ناوبری اصلی">
        {navItems.map((item) => item.external
          ? <a
              key={item.to}
              href={item.to}
              className={location.pathname.startsWith(item.to) ? "nav-link is-active" : "nav-link"}
              aria-current={location.pathname.startsWith(item.to) ? "page" : undefined}
            >{item.label}</a>
          : <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              prefetch="intent"
              className={({ isActive }) => isActive ? "nav-link is-active" : "nav-link"}
            >{item.label}</NavLink>)}
      </nav>

      <div className="header-actions">
        <button
          ref={menuButtonRef}
          className="menu-toggle"
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          aria-label={menuOpen ? "بستن فهرست بخش‌ها" : "بازکردن فهرست بخش‌ها"}
          aria-expanded={menuOpen}
          aria-controls="site-nav-drawer"
        >
          <MenuIcon />
          <span className="menu-toggle-label">بخش‌ها</span>
        </button>
        <button
          className="icon-button mode-toggle"
          type="button"
          onClick={() => setMode((value) => value === "dark" ? "light" : "dark")}
          aria-label={mode === "dark" ? "حالت روشن" : "حالت تاریک"}
          title={mode === "dark" ? "حالت روشن" : "حالت تاریک"}
        >
          {mode === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
        <Link to="/workspace" className="header-cta">فضای کار <ArrowIcon /></Link>
      </div>
    </header>

    <button
      type="button"
      className="site-nav-scrim"
      aria-label="بستن فهرست بخش‌ها"
      hidden={!menuOpen}
      onClick={() => setMenuOpen(false)}
      tabIndex={-1}
    />
    <aside
      id="site-nav-drawer"
      ref={drawerRef}
      className={menuOpen ? "site-nav-drawer is-open" : "site-nav-drawer"}
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-nav-drawer-title"
      aria-hidden={!menuOpen}
      inert={!menuOpen}
    >
      <div className="site-nav-drawer-header">
        <div>
          <span className="site-nav-drawer-eyebrow">FARASOO / NAVIGATION</span>
          <h2 id="site-nav-drawer-title">به کدام بخش می‌رویم؟</h2>
        </div>
        <button
          type="button"
          className="site-nav-close"
          onClick={() => {
            setMenuOpen(false);
            menuButtonRef.current?.focus({ preventScroll: true });
          }}
          aria-label="بستن فهرست بخش‌ها"
        >×</button>
      </div>
      <p className="site-nav-drawer-intro">مسیرها بر اساس کاری که می‌خواهی انجام بدهی دسته‌بندی شده‌اند.</p>
      <div className="site-nav-groups">
        {navGroups.map((group) => <section className="site-nav-group" key={group.title}>
          <h3>{group.title}</h3>
          <nav className="site-nav-group-links" aria-label={group.title}>
            {group.items.map((item) => item.external
              ? <a
                  key={item.to}
                  href={item.to}
                  className={location.pathname.startsWith(item.to) ? "nav-link is-active" : "nav-link"}
                  aria-current={location.pathname.startsWith(item.to) ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >{item.label}</a>
              : <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  prefetch="intent"
                  className={({ isActive }) => isActive ? "nav-link is-active" : "nav-link"}
                  onClick={() => setMenuOpen(false)}
                >{item.label}</NavLink>)}
          </nav>
        </section>)}
      </div>
      <div className="site-nav-drawer-footer">
        <span>یادگیری · ساختن · اثرگذاری</span>
        <Link to="/telegram" className="nav-link site-nav-telegram" onClick={() => setMenuOpen(false)}>گفت‌وگو با DANIK ↗</Link>
      </div>
    </aside>

    <main id="main-content" tabIndex={-1} className="site-main">{children}</main>

    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <span className="eyebrow">A PLACE TO THINK & BUILD</span>
          <h2>از یادگیری تا ساختن؛ <em>یک قدم جلوتر.</em></h2>
        </div>
        <Link to="/" className="footer-mark" aria-label="بازگشت به خانه">
          <svg className="footer-symbol" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="15" />
            <path d="M24 3v8m0 26v8M3 24h8m26 0h8M9.2 9.2l5.7 5.7m18.2 18.2 5.7 5.7m0-29.4-5.7 5.7M14.9 33.1l-5.7 5.7" />
          </svg>
        </Link>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} فراسو · همکاری انسان و هوش مصنوعی</span>
        <span>ساخته‌شده برای یادگیری، تجربه و خلق‌کردن.</span>
        <div className="footer-legal-links">
          <Link to="/telegram">ربات تلگرام</Link>
          <Link to="/site-map">نقشهٔ سایت</Link>
          <Link to="/privacy">حریم خصوصی</Link>
          <Link to="/terms">شرایط استفاده</Link>
          <Link to="/about">دربارهٔ این فضا <ArrowIcon /></Link>
        </div>
      </div>
    </footer>
  </div>;
}

function MenuIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>;
}
function SunIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
  </svg>;
}
function MoonIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.7 8.7 0 1 0 20.2 15.1Z" />
  </svg>;
}
function ArrowIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>;
}
