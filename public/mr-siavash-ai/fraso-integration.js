(()=>{
 "use strict";
 if(!document.querySelector('link[data-fraso-identity-css]')){
  const style=document.createElement("link");
  style.rel="stylesheet";
  style.href="/mr-siavash-ai/fraso-integration.css";
  style.dataset.frasoIdentityCss="1";
  document.head.append(style);
 }
 const replacements=[{"pattern":"MR_SIAVASH_EL_AGENT","replacement":"SIA"},{"pattern":"MR_SIAVASH_HUB_AI","replacement":"KHERADVAR"},{"pattern":"MR_SIAVASH_EL_AI(?!_BOT)","replacement":"DANIK"},{"pattern":"MR_SIAVASH_AI","replacement":"FARASOO"}];
 for(const item of replacements){
  const pattern=new RegExp(item.pattern,"g");
  document.title=document.title.replace(pattern,item.replacement);
  document.querySelectorAll("meta[content]").forEach(meta=>{
   const value=meta.getAttribute("content");
   if(value)meta.setAttribute("content",value.replace(pattern,item.replacement));
  });
 }
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  const parent=node.parentElement;
  if(!parent||parent.closest("code,pre,script,style,kbd,samp,textarea"))continue;
  let value=node.nodeValue||"";
  for(const item of replacements)value=value.replace(new RegExp(item.pattern,"g"),item.replacement);
  if(value!==node.nodeValue)node.nodeValue=value;
 }
 document.querySelectorAll("[aria-label],[alt],[title]").forEach(node=>{
  for(const attr of ["aria-label","alt","title"]){
   const value=node.getAttribute(attr);
   if(!value)continue;
   let updated=value;
   for(const item of replacements)updated=updated.replace(new RegExp(item.pattern,"g"),item.replacement);
   if(updated!==value)node.setAttribute(attr,updated);
  }
 });
 document.querySelectorAll(".brand-name,.footer-brand").forEach(node=>{node.textContent="FARASOO"});
 document.querySelectorAll(".brand[aria-label]").forEach(node=>node.setAttribute("aria-label","فراسو، صفحهٔ اصلی"));
 document.querySelectorAll(".footer-note").forEach(node=>{
  for(const item of replacements)node.textContent=node.textContent.replace(new RegExp(item.pattern,"g"),item.replacement);
 });
 if(document.body?.dataset.page!=="ai-academy"&&!document.querySelector(".fraso-host-banner")){
  const link=document.createElement("a");
  link.className="fraso-host-banner";
  link.href="/";
  link.setAttribute("aria-label","بازگشت به وب‌سایت اصلی فراسو");
  const mark=document.createElement("strong");
  mark.className="fraso-host-banner-mark";
  mark.textContent="فراسو";
  const note=document.createElement("span");
  note.className="fraso-host-banner-note";
  note.textContent="وب‌سایت اصلی · بازگشت به صفحهٔ یکپارچه";
  link.append(mark,note);
  document.body.prepend(link);
 }
})();