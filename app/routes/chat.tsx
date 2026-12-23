import { Link } from "react-router";
import type { Route } from "./+types/chat";
import { createSocialMetadata } from "../lib/seo";
import "../components/chat-readiness.css";

const pageTitle = "گفت‌وگوی چندمدلی | فراسو";
const pageDescription = "وضعیت آماده‌سازی محیط گفت‌وگوی چندمدلی فراسو؛ تا زمان تأیید و اتصال مدل‌ها، هیچ پیام یا داده‌ای ارسال نمی‌شود.";

export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  { name: "robots", content: "noindex,follow" },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

export default function ChatReadiness() {
  return (
    <div className="chat-readiness page-wrap">
      <header className="chat-readiness-hero">
        <div className="chat-readiness-intro">
          <span className="eyebrow">FARASOO / MULTI-MODEL CHAT</span>
          <p className="chat-readiness-overline">فضایی برای پرسیدن، بررسی و ساختن</p>
          <h1>گفت‌وگوی چندمدلی،<br /><em>با انتخاب و کنترل خودت.</em></h1>
          <p className="chat-readiness-lead">
            هدف این بخش، فراهم‌کردن یک محیط متنی برای کار با مدل‌های ابری و محلی است؛
            با انتخاب صریح مدل، شفافیت دربارهٔ مقصد داده‌ها و نگهداری اختیاری گفتگو در دستگاه.
          </p>
          <div className="chat-readiness-tags" aria-label="ویژگی‌های طراحی‌شده">
            <span>متن‌محور در نسخهٔ نخست</span>
            <span>مهمان‌محور</span>
            <span>انتخاب صریح مدل</span>
          </div>
        </div>

        <aside className="chat-readiness-status" role="status" aria-live="polite">
          <div className="chat-readiness-status-heading">
            <span className="chat-readiness-status-dot" aria-hidden="true" />
            <span>وضعیت فعلی</span>
          </div>
          <strong>هنوز آمادهٔ استفاده نیست</strong>
          <p>
            در حال حاضر هیچ مدل ابریِ تأییدشده‌ای به FARASOO متصل نیست و
            اتصال مدل محلی نیز راه‌اندازی نشده است.
          </p>
          <div className="chat-readiness-status-foot">
            ارسال پیام تا تکمیل اتصال و آزمون‌ها غیرفعال می‌ماند.
          </div>
        </aside>
      </header>

      <section className="chat-readiness-section" aria-labelledby="chat-readiness-steps-title">
        <div className="chat-readiness-section-heading">
          <span className="eyebrow">IMPLEMENTATION CHECKPOINTS</span>
          <h2 id="chat-readiness-steps-title">پیش از شروع، چه چیزهایی باید تکمیل شود؟</h2>
          <p>این موارد دروازه‌های واقعی انتشار هستند، نه قابلیت‌هایی که اکنون فعال باشند.</p>
        </div>

        <div className="chat-readiness-grid">
          <article className="chat-readiness-card">
            <span className="chat-readiness-card-index">01</span>
            <h3>اتصال امن مدل ابری</h3>
            <p>
              انتخاب ارائه‌دهنده پس از بررسی حریم خصوصی، شرایط استفاده، محدودیت سنی،
              هزینه و امکان کنترل مصرف انجام می‌شود.
            </p>
            <span className="chat-readiness-card-state">در انتظار ارزیابی و تأیید</span>
          </article>

          <article className="chat-readiness-card">
            <span className="chat-readiness-card-index">02</span>
            <h3>اتصال مدل محلی</h3>
            <p>
              پل ارتباطی محلی باید با اجازهٔ صریح کاربر، دسترسی محدود و امکان قطع اتصال
              طراحی و آزموده شود؛ نه با نشانی شبکهٔ دلخواه.
            </p>
            <span className="chat-readiness-card-state">هنوز راه‌اندازی نشده</span>
          </article>

          <article className="chat-readiness-card">
            <span className="chat-readiness-card-index">03</span>
            <h3>تجربه و سابقهٔ گفتگو</h3>
            <p>
              رابط گفتگو و ذخیره‌سازی اختیاری در همان مرورگر باید با کنترل‌های حریم خصوصی،
              دسترس‌پذیری و بازیابی داده پیاده‌سازی و بررسی شود.
            </p>
            <span className="chat-readiness-card-state">در مرحلهٔ طراحی و پیاده‌سازی</span>
          </article>
        </div>
      </section>

      <section className="chat-readiness-privacy" aria-labelledby="chat-readiness-privacy-title">
        <span className="eyebrow">DATA TRANSPARENCY</span>
        <h2 id="chat-readiness-privacy-title">فعلاً هیچ پیامی ارسال نمی‌شود.</h2>
        <p>
          این صفحه فقط وضعیت آماده‌سازی را نمایش می‌دهد. در آن کادر ورود پیام وجود ندارد،
          متنی از شما دریافت یا در مرورگر ذخیره نمی‌شود و هیچ درخواستی به مدل یا ارائه‌دهندهٔ
          بیرونی فرستاده نمی‌شود.
        </p>
      </section>

      <div className="chat-readiness-actions">
        <Link to="/workspace" className="button button-primary">رفتن به دفتر محلی <ArrowIcon /></Link>
        <Link to="/academy" className="button button-outline">ادامهٔ یادگیری <ArrowIcon /></Link>
      </div>
    </div>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10h11m-4-4 4 4-4 4" />
    </svg>
  );
}
