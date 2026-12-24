import type { Route } from "./+types/contact";
import { createSocialMetadata } from "../lib/seo";

const pageTitle = "ارتباط | فراسو";
const pageDescription = "راه‌های رسمی ارتباط، دنبال‌کردن مطالب، مشاهدهٔ ویدئوها و بررسی کد پروژه‌های فراسو.";
const channels = [
  { title: "دستیار تلگرام و فضای شخصی", description: "برای شروع گفت‌وگو، دریافت راهنمای سایت با دستور /website و دسترسی مالک به Mini App.", handle: "@MR_SIAVASH_EL_AI_BOT", href: "https://t.me/MR_SIAVASH_EL_AI_BOT?start=website", action: "ورود به ربات و فضای شخصی" },
  { title: "تلگرام؛ حساب ارتباطی", description: "برای پیام‌ها و ارتباط از طریق حساب اصلی.", handle: "@MR_SIAVASH_IR_BOT", href: "https://t.me/MR_SIAVASH_IR_BOT", action: "مشاهدهٔ حساب تلگرام" },
  { title: "تلگرام؛ مطالب پروژه", description: "برای دنبال‌کردن به‌روزرسانی‌ها و مطالب مرتبط با پروژه.", handle: "@MR_SIAVASH_AI", href: "https://t.me/MR_SIAVASH_AI", action: "مشاهدهٔ کانال تلگرام" },
  { title: "اینستاگرام", description: "برای محتوای کوتاه، نکته‌های آموزشی و اطلاع‌رسانی.", handle: "@MR_SIAVASH_AI", href: "https://instagram.com/MR_SIAVASH_AI", action: "مشاهدهٔ اینستاگرام" },
  { title: "یوتیوب", description: "برای ویدئوها و محتوای تصویری آموزشی.", handle: "@MR_SIAVASH_EL_IR_BOT", href: "https://youtube.com/@MR_SIAVASH_EL_IR_BOT", action: "مشاهدهٔ کانال یوتیوب" },
  { title: "گیت‌هاب", description: "برای مشاهدهٔ کدها، مخزن‌ها و روند توسعهٔ پروژه‌ها.", handle: "MRSIAVASSHIRBOT", href: "https://github.com/MRSIAVASSHIRBOT", action: "مشاهدهٔ مخزن‌ها" },
];
export const meta: Route.MetaFunction = ({ location }) => [
  { title: pageTitle }, { name: "description", content: pageDescription },
  ...createSocialMetadata(pageTitle, pageDescription, location.pathname),
];
export default function Contact() {
  return <div className="page-wrap">
    <section className="page-hero"><span className="eyebrow">CONTACT / OFFICIAL CHANNELS</span><h1>راه‌های <em>ارتباط.</em></h1><p className="page-lead">{pageDescription} کاربرد هر حساب مشخص شده است.</p></section>
    <section className="content-section">
      <div className="section-topline"><div><span className="eyebrow">PUBLIC CHANNELS</span><h2>مسیرهای <em>رسمی</em></h2></div></div>
      <div className="path-grid">{channels.map((channel) => <article className="path-card contact-card" key={channel.href}>
        <div><span className="card-overline">{channel.title}</span><h3>{channel.handle}</h3><p>{channel.description}</p></div>
        <a className="text-link" href={channel.href} target="_blank" rel="noopener noreferrer">{channel.action} ↗</a>
      </article>)}</div>
    </section>
    <section className="about-statement contact-security-note"><span className="eyebrow">SECURITY REMINDER</span><h2>اطلاعات حساس را در پیام‌ها نفرست.</h2><p>رمز عبور، کد یک‌بارمصرف، کلید API و اطلاعات بازیابی حساب را برای هیچ‌کس ارسال نکن؛ حتی اگر پیام ظاهراً از یک حساب آشنا آمده باشد.</p></section>
  </div>;
}
