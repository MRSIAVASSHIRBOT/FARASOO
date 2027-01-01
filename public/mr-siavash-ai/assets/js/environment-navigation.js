(()=>{"use strict";
function environmentNavigation(){
 const body=document.body;
 const page=body?.dataset.environmentPage||body?.dataset.routeFamily||"";
 if(!page||body.dataset.environmentNavigation==="ready")return;
 const actions=document.querySelector(".topbar-actions")||document.querySelector(".studio-topbar")||document.querySelector(".topbar");
 const hero=document.querySelector("header.hero");
 const mount=actions||hero;
 if(!mount)return;
 const routes=[
  {group:"شروع",items:[["خانه","./index.html","home"],["مسیرهای یادگیری","./learn.html","learn"],["آکادمی","./academy.html","academy"],["Python","./python.html","python"]]},
  {group:"محیط‌ها",items:[["AI Workspace","./ai-workspace.html","ai-workspace"],["استودیو","./studio.html","studio"],["استودیوی زیرنویس","./subtitle-studio.html","subtitle-studio"],["ابزارها","./tools.html","tools"]]},
  {group:"مطالعه و پروژه",items:[["پروژه‌ها","./projects.html","projects"],["دانش‌نامه","./knowledge.html","knowledge"],["پژوهش","./research.html","research"],["آزمایشگاه","./lab.html","lab"]]},
  {group:"اطلاعات",items:[["ارتباط","./contact.html","contact"],["حریم خصوصی","./privacy.html","privacy"]]}
 ];
 const details=document.createElement("details");
 details.className="environment-navigation";
 details.setAttribute("data-environment-navigation","true");
 const summary=document.createElement("summary");
 summary.setAttribute("aria-label","بازکردن فهرست همهٔ بخش‌های سایت");
 const glyph=document.createElement("span");glyph.className="environment-navigation-glyph";glyph.setAttribute("aria-hidden","true");glyph.textContent="▦";
 const label=document.createElement("span");label.textContent="بخش‌ها";
 summary.append(glyph,label);
 const menu=document.createElement("div");menu.className="environment-navigation-menu";
 const heading=document.createElement("strong");heading.className="environment-navigation-title";heading.textContent="به کدام بخش می‌روی؟";
 const intro=document.createElement("p");intro.className="environment-navigation-intro";intro.textContent="مسیرهای اصلی و محیط‌های تعاملی در یک فهرست.";
 menu.append(heading,intro);
 for(const group of routes){
  const section=document.createElement("section");section.className="environment-navigation-group";
  const title=document.createElement("h2");title.textContent=group.group;
  const list=document.createElement("nav");list.setAttribute("aria-label",group.group);
  for(const [text,href,key] of group.items){
   const link=document.createElement("a");link.href=href;link.textContent=text;
   if(page===key||(page==="academy-content-studio"&&key==="academy"))link.setAttribute("aria-current","page");
   list.append(link);
  }
  section.append(title,list);menu.append(section);
 }
 details.append(summary,menu);
 if(actions){
  if(actions.classList.contains("studio-topbar")){
   const back=actions.querySelector(".studio-back");
   actions.insertBefore(details,back||null);
  }else if(actions.classList.contains("topbar-actions")){
   actions.prepend(details);
  }else{
   const back=actions.querySelector('a[href="./academy.html"],a[href="./index.html"]');
   actions.insertBefore(details,back||actions.firstChild);
  }
 }else{
  const wrap=document.createElement("div");wrap.className="environment-navigation-anchor";wrap.append(details);mount.prepend(wrap);
 }
 const close=()=>{details.open=false};
 document.addEventListener("click",event=>{if(details.open&&!details.contains(event.target))close()});
 details.addEventListener("keydown",event=>{if(event.key==="Escape"&&details.open){event.preventDefault();close();summary.focus()}});
 details.querySelectorAll("a[href]").forEach(link=>link.addEventListener("click",close));
 body.dataset.environmentNavigation="ready";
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

function bootEnvironment(){environmentNavigation();pageContext();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bootEnvironment,{once:true});else bootEnvironment();
})();
