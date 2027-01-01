import type { Route } from "./+types/telegram";
import { createSocialMetadata } from "../lib/seo";
import { buildTelegramBotStartUrl } from "../lib/content";

const pageTitle = "اتصال به ربات تلگرامی | فراسو";
const pageDescription = "ورود مستقیم به DANIK از فراسو و گفت‌وگو دربارهٔ مطالب سایت؛ دسترسی به کانال رسمی، راهنمای استفاده و مسیرهای ارتباطی.";
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle },
  { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];

export default function TelegramConnection() {
  const botUrl = buildTelegramBotStartUrl();

  return <div className="page-wrap legal-page telegram-connection-page">
    <section className="page-hero">
      <span className="eyebrow">FRASO × DANIK</span>
      <h1>فراسو در وب؛<br /><em>دستیار در تلگرام.</em></h1>
      <p className="page-lead">از این صفحه می‌توانی مستقیماً وارد گفت‌وگو با ربات رسمی DANIK شوی. ربات در تلگرام اجرا می‌شود و برای شروع، نیازی به ساخت حساب در فراسو نداری.</p>
      <div className="telegram-connection-actions">
        <a className="button button-primary" href={botUrl} target="_blank" rel="noopener noreferrer">
          شروع گفت‌وگو با ربات <span aria-hidden="true">↗</span>
        </a>
        <a className="button button-outline" href="https://t.me/MR_SIAVASH_EL_AI_BOT?text=%2Fguide" target="_blank" rel="noopener noreferrer">
          بازکردن راهنمای ربات <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="telegram-connection-identity">
        <span className="telegram-connection-mark" aria-hidden="true">✈</span>
        <div><strong>DANIK</strong><small>@MR_SIAVASH_EL_AI_BOT</small></div>
        <span className="telegram-connection-status">ربات رسمی</span>
      </div>
    </section>

    <section className="telegram-connection-grid">
      <article className="editorial-card">
        <span className="eyebrow">01 / OPEN</span>
        <h2>ربات را باز کن.</h2>
        <p>دکمهٔ شروع را بزن و در تلگرام فرمان <code>/start</code> یا <code>/guide</code> را ارسال کن تا منو و راهنمای ربات را ببینی.</p>
      </article>
      <article className="editorial-card">
        <span className="eyebrow">02 / ASK</span>
        <h2>دربارهٔ مقاله‌ها بپرس.</h2>
        <p>در بخش خبر و مقاله، دکمهٔ «پرسش دربارهٔ این مطلب در ربات» متن و پیوند مقاله را در کادر پیام تلگرام آماده می‌کند. قبل از ارسال می‌توانی آن را ویرایش کنی.</p>
      </article>
      <article className="editorial-card">
        <span className="eyebrow">03 / CONTROL</span>
        <h2>ارسال همیشه دست خودت است.</h2>
        <p>بازکردن لینک به‌تنهایی پیامی نمی‌فرستد. متن آماده فقط پس از فشردن دکمهٔ ارسال در تلگرام فرستاده می‌شود؛ سایت به توکن یا نشست تلگرام دسترسی ندارد.</p>
      </article>
    </section>

    <section className="telegram-connection-boundary">
      <span className="eyebrow">PRIVACY & ACCOUNT BOUNDARY</span>
      <h2>اتصال لینک، نه ادغام حساب‌ها.</h2>
      <p>در این نسخه، ورود تلگرام حساب فراسو نمی‌سازد و فضای کار، یادداشت‌ها یا پیشرفت آموزشی سایت به ربات منتقل نمی‌شوند. گفت‌وگوی تلگرام و داده‌های خصوصی آن در محدودهٔ خود ربات باقی می‌مانند. قابلیت‌های مالک‌محور ربات فقط برای حساب تلگرامی مجازشده در دسترس‌اند.</p>
      <p>انتشار در کانال نیز خودکار نیست: فرمان مالک <code>/post</code> پیش‌نویس می‌سازد و انتشار فقط پس از تأیید صریح مالک در تلگرام انجام می‌شود.</p>
    </section>
  </div>;
}
