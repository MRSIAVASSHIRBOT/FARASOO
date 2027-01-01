(()=>{"use strict";const root=document.documentElement,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];const store={get(k,d=null){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}};
function theme(){
 const b=$("#themeToggle"),stored=store.get("mrsiavash-palette","brand");
 const aliases={classic:"brand",boy:"masculine",girl:"feminine"};
 const p=aliases[stored]||stored;
 const colors={brand:["#0b1518","#f3f7f4"],masculine:["#0d1724","#edf5f9"],feminine:["#1a1422","#fff2f8"],neutral:["#181a1d","#f3f4f6"]};
 root.dataset.palette=colors[p]?p:"brand";
 store.set("mrsiavash-palette",root.dataset.palette);
 const palette=colors[root.dataset.palette];
 if(!document.querySelector('link[data-visual-themes-css]')){const l=document.createElement("link");l.rel="stylesheet";l.href="./assets/css/visual-themes.css";l.dataset.visualThemesCss="1";document.head.append(l)}
 const meta=$('meta[name="theme-color"]'),apply=t=>{const light=t==="light";root.dataset.theme=light?"light":"dark";if(b){b.setAttribute("aria-label",light?"فعال‌کردن تم تیره":"فعال‌کردن تم روشن");b.setAttribute("aria-pressed",String(light));const i=$("[data-theme-icon]",b);if(i)i.textContent=light?"☾":"☼"}if(meta)meta.content=palette[light?1:0]};
 apply(store.get("mrsiavash-theme","dark"));
 b?.addEventListener("click",()=>{const t=root.dataset.theme==="dark"?"light":"dark";apply(t);store.set("mrsiavash-theme",t)});
 const a=$(".header-actions");if(!a)return;
 const x=document.createElement("button");x.type="button";x.id="visualThemeLoad";x.className="icon-button";x.setAttribute("aria-label","انتخاب تم سایت");x.textContent="◈";a.insertBefore(x,b||a.firstChild);
 x.addEventListener("click",()=>{const s=document.createElement("script");s.src="./assets/js/visual-themes.js";s.onload=()=>{const picker=$("#visualThemePicker");if(picker){x.remove();picker.open=true;picker.querySelector("summary")?.focus()}};document.head.append(s)});
}
function navigation(){
 const toggle=$("#menuToggle");
 if(!toggle)return;
 let pending,initialized=false;
 const load=()=>pending||(pending=new Promise((resolve,reject)=>{
  root.classList.add("site-navigation-loading");
  let link=document.querySelector('link[data-site-navigation-css]');
  if(!link){link=document.createElement("link");link.rel="stylesheet";link.href="./assets/css/site-navigation.css";link.dataset.siteNavigationCss="1";document.head.append(link)}
  if(window.initSiteNavigation)return resolve();
  let script=document.querySelector('script[data-site-navigation-script]');
  if(script){if(window.initSiteNavigation)return resolve();script.addEventListener("load",resolve,{once:true});script.addEventListener("error",reject,{once:true});return}
  script=document.createElement("script");script.src="./assets/js/site-navigation.js";script.async=true;script.dataset.siteNavigationScript="1";script.onload=resolve;script.onerror=reject;document.head.append(script);
 }).then(()=>{if(!initialized&&window.initSiteNavigation){window.initSiteNavigation();initialized=true}root.classList.remove("site-navigation-loading")}).catch(error=>{root.classList.remove("site-navigation-loading");pending=null;console.error("Site navigation bootstrap failed",error)}));
 toggle.addEventListener("click",async()=>{if(initialized){if(document.querySelector("#siteNavDrawer")?.classList.contains("is-open"))window.closeSiteNavigation?.();else window.openSiteNavigation?.();return}await load();window.openSiteNavigation?.()});
 void load();
}
function projectCatalog(){
 if(!document.querySelector("[data-project-status]"))return;
 const script=document.createElement("script");
 script.src="./assets/js/project-catalog.js";script.async=true;
 document.head.append(script);
}
function year(){const y=$("#currentYear");if(y)y.textContent=new Intl.DateTimeFormat("fa-IR-u-nu-latn",{year:"numeric"}).format(new Date())}
function reveal(){const els=$$("[data-reveal]");if(!("IntersectionObserver"in window)||matchMedia("(prefers-reduced-motion: reduce)").matches){els.forEach(e=>e.classList.add("is-visible"));return}root.classList.add("js-ready");const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");io.unobserve(e.target)}}),{threshold:.08,rootMargin:"0px 0px -25px 0px"});els.forEach(e=>io.observe(e))}
function progress(){const checks=$$("[data-track][data-lesson]");const update=track=>{const group=checks.filter(c=>c.dataset.track===track),done=group.filter(c=>c.checked).length,total=group.length,pct=total?Math.round(done/total*100):0,card=$('[data-progress-group="'+CSS.escape(track)+'"]');if(!card)return;const fill=$("[data-progress-fill]",card),value=$("[data-progress-value]",card),count=$("[data-progress-count]",card),bar=$('[role="progressbar"]',card);if(fill)fill.style.width=pct+"%";if(value)value.textContent=done===0?"شروع نشده":pct.toLocaleString("fa-IR")+"٪";if(count)count.textContent=done===0?"هنوز مرحله‌ای ثبت نشده":done.toLocaleString("fa-IR")+" از "+total.toLocaleString("fa-IR")+" مرحله";if(bar)bar.setAttribute("aria-valuenow",String(pct))};checks.forEach(c=>{const key="mrsiavash-progress-"+c.dataset.track;try{const saved=JSON.parse(store.get(key,"[]"));c.checked=Array.isArray(saved)&&saved.includes(c.dataset.lesson)}catch{c.checked=false}c.addEventListener("change",()=>{const track=c.dataset.track,key="mrsiavash-progress-"+track,done=checks.filter(x=>x.dataset.track===track&&x.checked).map(x=>x.dataset.lesson);const ok=store.set(key,JSON.stringify(done)),s=$("[data-progress-status]");if(s)s.textContent=ok?"پیشرفت در این مرورگر ذخیره شد.":"ذخیره‌سازی مرورگر در دسترس نیست.";update(track)})});[...new Set(checks.map(c=>c.dataset.track))].forEach(update)}
function normalize(v){return v.toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ").trim()}
function knowledge(){const input=$("#knowledgeSearch"),filters=$$("[data-category-filter]"),articles=$$(".article[data-category]");if(!input||!articles.length)return;let category="all";const apply=()=>{const q=normalize(input.value);let visible=0;articles.forEach(a=>{const show=(category==="all"||a.dataset.category===category)&&(!q||normalize(a.textContent).includes(q));a.hidden=!show;if(show)visible++});const empty=$("#knowledgeEmpty"),count=$("#knowledgeResultCount");if(empty)empty.hidden=visible!==0;if(count)count.textContent=visible.toLocaleString("fa-IR")+" مطلب"};input.addEventListener("input",apply);filters.forEach(b=>b.addEventListener("click",()=>{category=b.dataset.categoryFilter;filters.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));apply()}));apply()}
function siteExperience(){if(document.querySelector("script[data-site-experience]"))return;const s=document.createElement("script");s.src="./assets/js/site-experience.js";s.async=true;s.dataset.siteExperience="1";document.head.append(s)}
function privacyAnalytics(){
 const consentKey="mrsiavash-privacy-analytics-v1";
 const endpoint="https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1/analytics/events";
 const routes={home:"home",identity:"identity",learn:"learn",projects:"projects",knowledge:"knowledge",research:"research","ai-engineering":"research","software-engineering":"research",cybersecurity:"research",lab:"research",academy:"academy",python:"python",tools:"tools","json-workbench":"json_workbench",content:"content",studio:"studio","subtitle-studio":"subtitle_studio",contact:"contact",privacy:"privacy"};
 const route=routes[document.body?.dataset.page||""];
 const checkbox=$("#privacyAnalyticsConsent"),save=$("#saveAnalyticsConsent"),status=$("#privacyAnalyticsStatus");
 const read=()=>{try{return localStorage.getItem(consentKey)==="granted"}catch{return false}};
 const write=granted=>{try{localStorage.setItem(consentKey,granted?"granted":"denied");return true}catch{return false}};
 const setStatus=granted=>{if(status)status.textContent=granted?"رضایت فعال است؛ آمار فقط به‌صورت تجمیعی ارسال می‌شود.":"رضایت غیرفعال است؛ هیچ رویدادی ارسال نمی‌شود."};
 const send=(event="page_view",eventRoute=route)=>{if(!eventRoute||!read())return;try{void fetch(endpoint,{method:"POST",mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",keepalive:true,headers:{"Content-Type":"application/json"},body:JSON.stringify({consent:true,event,route:eventRoute})}).catch(()=>{})}catch{}};
 let consented=read();
 if(checkbox)checkbox.checked=consented;
 setStatus(consented);
 save?.addEventListener("click",()=>{const previous=consented;const next=Boolean(checkbox?.checked);if(!write(next)){if(checkbox)checkbox.checked=false;setStatus(false);if(status)status.textContent="ذخیره انتخاب در این مرورگر ممکن نشد؛ آمار ارسال نمی‌شود.";return}consented=next;setStatus(next);if(next&&!previous)send()});
 if(consented)send();
 document.addEventListener("click",event=>{
  if(route==="tools"&&event.target?.closest?.("[data-tool-card] a"))send("tool_open","tools");
  if(route==="content"&&event.target?.closest?.(".content-card-link"))send("content_open","content");
 });
}

function pageContext(){
 const body=document.body;
 const page=body?.dataset.page||body?.dataset.environmentPage||body?.dataset.routeFamily||"";
 if(!page||page==="home"||page==="ai-academy"||document.querySelector(".legacy-page-context"))return;
 const contexts={
  learn:["مسیرهای یادگیری","یادگیری و برنامه‌ریزی","نقشهٔ مسیرها و چک‌لیست‌های پیشرفت؛ هر مرحله را با تمرین و بازبینی کامل کن."],
  academy:["آکادمی","یادگیری و تمرین","دوره‌ها و مسیرهای آموزشی با سرفصل، تمرین و فعالیت‌های مرحله‌ای."],
  python:["Python از صفر","یادگیری و تمرین","درس‌های ساختاریافته، نمونه‌کد و تمرین عملی؛ اجرای کد دلخواه در این صفحه فعال نیست."],
  projects:["پروژه‌ها","ساخت و مهندسی","محصول‌ها، نقش هر مخزن و شواهد عمومی توسعه را مرور کن."],
  knowledge:["دانش‌نامه","مطالعه و مرجع","راهنماهای فنی، یادداشت‌ها و منابع برای مطالعهٔ عمیق‌تر."],
  research:["پژوهش","پرسش و شواهد","پرسش، روش، داده و محدودیت را پیش از نتیجه از هم جدا کن."],
  tools:["ابزارها","جعبه‌ابزار","کاربرد و وضعیت هر ابزار را پیش از استفاده بررسی کن."],
  content:["مرکز محتوا","تحریریه و انتشار","محتوای منتشرشده، منابع و تاریخچهٔ بازبینی را پیدا کن."],
  studio:["استودیوی دیجیتال","ساخت و خلق","محیط‌های ساخت و ابزارهای دیجیتال در یک فضای یکپارچه."],
  "ai-workspace":["AI Workspace","محیط هوش مصنوعی","وضعیت سرویس‌ها و مرز قابلیت‌ها را ببین؛ اتصال‌ها فقط در صورت پیکربندی و مجوز معتبر کار می‌کنند."],
  agent:["رابط عامل‌ها","قرارداد و یکپارچگی","منابع عمومی و قواعد خواندن آن‌ها؛ کشف محتوا مجوز اجرای ابزار نیست."],
  identity:["پروفایل دیجیتال","هویت و شواهد","حوزه‌های تمرکز، پروژه‌ها و پیوندهای عمومی قابل بررسی."],
  contact:["ارتباط","پشتیبانی و بازخورد","راه‌های ارتباط رسمی و ثبت بازخورد دربارهٔ تجربهٔ سایت."],
  privacy:["حریم خصوصی","اعتماد و داده","انتخاب‌های حریم خصوصی، داده‌های مورد استفاده و شیوهٔ پردازش."],
  "ai-engineering":["مهندسی هوش مصنوعی","مهندسی و ارزیابی","از صورت‌بندی مسئله تا ارزیابی، استقرار محدود و پایش."],
  "software-engineering":["مهندسی نرم‌افزار","مهندسی و کیفیت","معماری، پیاده‌سازی، آزمون و نگه‌داری نرم‌افزار."],
  cybersecurity:["امنیت دفاعی","امنیت و اعتماد","شناخت ریسک، کنترل‌های دفاعی و ارزیابی فقط در محیط مجاز."],
  lab:["آزمایشگاه فنی","آزمایش و تجربه","ثبت روش، مشاهده و شواهد برای آزمایش‌های قابل تکرار."],
  "json-workbench":["کارگاه JSON","ابزار توسعه","اعتبارسنجی و قالب‌بندی ساختار JSON در مرورگر."],
  "subtitle-studio":["استودیوی زیرنویس","ابزار رسانه","ویرایش متن و زمان‌بندی زیرنویس با کنترل کیفیت محلی."],
  news:["خبر و مقاله","تحریریه و منابع","خبرها و یادداشت‌ها همراه با تاریخ انتشار، زمینه و منبع قابل پیگیری."],
  "news-detail":["متن مقاله","تحریریه و منابع","تاریخ، متن و ارجاع‌ها را کنار هم بخوان؛ منبع اصلی را جداگانه بررسی کن."],
  "site-map":["نقشهٔ سایت","راهنمای پیمایش","فهرست دسته‌بندی‌شدهٔ صفحه‌ها برای رسیدن سریع به مقصد مناسب."],
  "legacy-app":["محیط قدیمی","سازگاری و انتقال","این محیط برای حفظ دسترسی به ابزارهای قدیمی نگه‌داری می‌شود؛ مسیرهای اصلی از منوی فراسو در دسترس‌اند."],
  "404":["صفحه پیدا نشد","راهنمای بازگشت","نشانی واردشده در دسترس نیست؛ از خانه، نقشهٔ سایت یا جست‌وجو کمک بگیر."],
  "kali-linux":["کالی لینوکس و امنیت دفاعی","آموزش دفاعی","آموزش مفاهیم سیستم و امنیت با تأکید بر محیط مجاز و ایمن."],
  "ai-engineering":["مهندسی هوش مصنوعی","مهندسی و ارزیابی","از صورت‌بندی مسئله تا ارزیابی، استقرار محدود و پایش."],
  "academy-content-studio":["استودیوی محتوای آکادمی","ساخت و انتشار","مدیریت محتوا و بازبینی پیش از انتشار."],
  "admin-support":["مرکز پشتیبانی","مدیریت داخلی","نمای مدیریتی محدود؛ داده‌های پشتیبانی باید فقط برای افراد مجاز نمایش داده شوند."],
 };
 const info=contexts[page]||["بخش فراسو","راهنمای استفاده","برای دسترسی به سایر بخش‌ها از منوی سایت یا نقشهٔ صفحه‌ها استفاده کن."];
 const main=document.querySelector("#main")||document.querySelector("main")||document.querySelector("[role='main']");
 if(!main)return;
 const bar=document.createElement("section");
 bar.className="legacy-page-context";
 bar.setAttribute("aria-label","راهنمای صفحه");
 const breadcrumb=document.createElement("nav");
 breadcrumb.setAttribute("aria-label","مسیر صفحه");
 const home=document.createElement("a");
 home.href="/mr-siavash-ai/index.html";
 home.textContent="فراسو";
 const separator=document.createElement("span");
 separator.setAttribute("aria-hidden","true");
 separator.textContent="/";
 const current=document.createElement("span");
 current.textContent=info[0];
 current.setAttribute("aria-current","page");
 breadcrumb.append(home,separator,current);
 const detail=document.createElement("div");
 detail.className="legacy-page-context-detail";
 const section=document.createElement("span");
 section.className="legacy-page-context-section";
 section.textContent=info[1];
 const description=document.createElement("p");
 description.textContent=info[2];
 const link=document.createElement("a");
 link.href="/mr-siavash-ai/site-map.html";
 link.textContent="نقشهٔ بخش‌ها ↗";
 detail.append(section,description,link);
 bar.append(breadcrumb,detail);
 const header=document.querySelector(".site-header");
 if(header?.parentNode)header.insertAdjacentElement("afterend",bar);
 else main.insertAdjacentElement("beforebegin",bar);
}

function serviceWorker(){if("serviceWorker"in navigator){navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{})}}
serviceWorker();theme();navigation();pageContext();projectCatalog();year();reveal();progress();knowledge();privacyAnalytics();siteExperience()})();