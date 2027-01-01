export const PROMPT_LIBRARY_SCHEMA = "farasoo.ai-prompt-library";
export const PROMPT_LIBRARY_VERSION = 1;
export const MAX_PROMPTS = 60;
export const MAX_PROMPT_CONTENT = 12_000;
export const MAX_PROMPT_VERSIONS = 20;
export const MAX_PROMPT_IMPORT_BYTES = 100 * 1024;

export type PromptCategory = "writing" | "research" | "learning" | "engineering" | "planning" | "general";
export type PromptVersion = { version:number; content:string; note:string; createdAt:string };
export type PromptTemplate = {
  id:string;
  name:string;
  category:PromptCategory;
  description:string;
  content:string;
  versions:PromptVersion[];
  createdAt:string;
  updatedAt:string;
};
export type PromptLibraryExport = {
  schema:typeof PROMPT_LIBRARY_SCHEMA;
  version:number;
  exportedAt:string;
  prompts:PromptTemplate[];
};

const CATEGORIES:PromptCategory[]=["writing","research","learning","engineering","planning","general"];
const encoder=new TextEncoder();
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
const cleanText=(value:unknown,max:number,field:string,allowEmpty=false):string=>{
  if(typeof value!=="string")throw new TypeError("Invalid "+field);
  const text=value.trim();
  if((!allowEmpty&&!text)||text.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))throw new TypeError("Invalid "+field);
  return text;
};
const validDate=(value:unknown):string=>{
  if(typeof value!=="string"||!Number.isFinite(Date.parse(value)))throw new TypeError("Invalid prompt date");
  return new Date(value).toISOString();
};
const validId=(value:unknown):string=>{
  if(typeof value!=="string"||!/^[A-Za-z0-9_-]{8,80}$/.test(value))throw new TypeError("Invalid prompt id");
  return value;
};
export function extractPromptVariables(content:string):string[]{
  const found=new Set<string>();
  for(const match of content.matchAll(/\{\{\s*([A-Za-z][A-Za-z0-9_]{0,39})\s*\}\}/g))found.add(match[1]);
  return [...found];
}
export function renderPromptTemplate(content:string,values:Record<string,string>):string{
  if(typeof content!=="string"||content.length>MAX_PROMPT_CONTENT)throw new TypeError("Invalid prompt content");
  const variables=extractPromptVariables(content);
  for(const variable of variables){
    const value=values[variable];
    if(typeof value!=="string"||!value.trim())throw new TypeError("متغیر «"+variable+"» را تکمیل کنید.");
  }
  return content.replace(/\{\{\s*([A-Za-z][A-Za-z0-9_]{0,39})\s*\}\}/g,(_match,name:string)=>values[name].trim());
}
export function createPromptTemplate(input:{
  name:string;category:PromptCategory;description?:string;content:string;note?:string;id?:string;now?:string;
}):PromptTemplate{
  const now=validDate(input.now||new Date().toISOString());
  const content=cleanText(input.content,MAX_PROMPT_CONTENT,"prompt content");
  return {
    id:input.id||crypto.randomUUID().replace(/-/g,""),
    name:cleanText(input.name,100,"prompt name"),
    category:CATEGORIES.includes(input.category)?input.category:"general",
    description:cleanText(input.description||"",240,"prompt description",true),
    content,
    versions:[{version:1,content,note:cleanText(input.note||"نسخهٔ اولیه",240,"version note"),createdAt:now}],
    createdAt:now,
    updatedAt:now,
  };
}
export function savePromptVersion(prompt:PromptTemplate,input:{
  name:string;category:PromptCategory;description:string;content:string;note?:string;now?:string;
}):PromptTemplate{
  const name=cleanText(input.name,100,"prompt name");
  const description=cleanText(input.description,240,"prompt description",true);
  const content=cleanText(input.content,MAX_PROMPT_CONTENT,"prompt content");
  const category=CATEGORIES.includes(input.category)?input.category:"general";
  const now=validDate(input.now||new Date().toISOString());
  let versions=prompt.versions;
  if(content!==prompt.content){
    const nextVersion=(versions.at(-1)?.version||0)+1;
    versions=[...versions,{version:nextVersion,content,note:cleanText(input.note||"ویرایش محتوا",240,"version note"),createdAt:now}].slice(-MAX_PROMPT_VERSIONS);
  }
  return {...prompt,name,category,description,content,versions,updatedAt:now};
}
export function validatePromptLibrary(value:unknown):PromptTemplate[]{
  if(!Array.isArray(value)||value.length>MAX_PROMPTS)throw new TypeError("Invalid prompt library");
  const ids=new Set<string>();
  return value.map((item)=>{
    if(!isRecord(item))throw new TypeError("Invalid prompt record");
    const id=validId(item.id);
    if(ids.has(id))throw new TypeError("Duplicate prompt id");
    ids.add(id);
    const category=CATEGORIES.includes(item.category as PromptCategory)?item.category as PromptCategory:"general";
    const content=cleanText(item.content,MAX_PROMPT_CONTENT,"prompt content");
    if(!Array.isArray(item.versions)||item.versions.length<1||item.versions.length>MAX_PROMPT_VERSIONS)throw new TypeError("Invalid prompt versions");
    const versions=item.versions.map((version,index)=>{
      if(!isRecord(version)||!Number.isInteger(version.version)||Number(version.version)<1)throw new TypeError("Invalid prompt version");
      return {
        version:Number(version.version),
        content:cleanText(version.content,MAX_PROMPT_CONTENT,"version content"),
        note:cleanText(version.note||"",240,"version note",true),
        createdAt:validDate(version.createdAt),
      };
    });
    if(versions.at(-1)?.content!==content)throw new TypeError("Latest prompt version must match current content");
    return {
      id,
      name:cleanText(item.name,100,"prompt name"),
      category,
      description:cleanText(item.description||"",240,"prompt description",true),
      content,
      versions,
      createdAt:validDate(item.createdAt),
      updatedAt:validDate(item.updatedAt),
    };
  });
}
export function serializePromptLibrary(prompts:PromptTemplate[],now=new Date().toISOString()):string{
  const validated=validatePromptLibrary(prompts);
  return JSON.stringify({schema:PROMPT_LIBRARY_SCHEMA,version:PROMPT_LIBRARY_VERSION,exportedAt:validDate(now),prompts:validated},null,2);
}
export function parsePromptLibraryImport(raw:string):PromptTemplate[]{
  if(typeof raw!=="string"||encoder.encode(raw).byteLength>MAX_PROMPT_IMPORT_BYTES)throw new RangeError("فایل واردشده بیش از اندازه بزرگ است.");
  let parsed:unknown;
  try{parsed=JSON.parse(raw);}catch{throw new TypeError("فایل JSON معتبر نیست.");}
  if(!isRecord(parsed)||parsed.schema!==PROMPT_LIBRARY_SCHEMA||parsed.version!==PROMPT_LIBRARY_VERSION)throw new TypeError("نسخه یا قالب فایل با کتابخانهٔ فراسو سازگار نیست.");
  return validatePromptLibrary(parsed.prompts);
}
export function createStarterPrompts(now=new Date().toISOString()):PromptTemplate[]{
  const items=[
    ["تحلیل‌گر پژوهش","research","تحلیل مستند و تفکیک واقعیت از برداشت","نقش تو تحلیل‌گر پژوهش دقیق است. موضوع «{{topic}}» را با ساختار روشن بررسی کن. واقعیت‌های قابل اتکا، ابهام‌ها، دیدگاه‌های متفاوت و پرسش‌های باز را جدا کن. اگر منبعی در اختیار نداری، منبع نساز و محدودیت را شفاف بگو."],
    ["مربی یادگیری","learning","آموزش مرحله‌ای با مثال و سنجش فهم","در نقش مربی موضوع «{{topic}}» را برای سطح «{{level}}» آموزش بده. ابتدا پیش‌نیازها را کوتاه توضیح بده، سپس از مثال‌های ساده به پیچیده برو و در پایان سه تمرین با پاسخ تشریحی ارائه کن."],
    ["بازبین کد","engineering","بازبینی کد با اولویت امنیت و صحت","کد زیر را از نظر صحت، امنیت، کارایی، نگه‌داری‌پذیری و آزمون‌پذیری بررسی کن. فقط مشکلات واقعی و قابل استناد را گزارش بده، شدت هر مورد را مشخص کن و برای هرکدام اصلاح کم‌ریسک پیشنهاد بده. کد یا رفتار اجراشده را جعل نکن."],
    ["نویسندهٔ حرفه‌ای","writing","تولید متن دقیق با مخاطب و لحن مشخص","متنی دربارهٔ «{{subject}}» برای مخاطب «{{audience}}» با لحن «{{tone}}» بنویس. ادعاهای بی‌پشتوانه اضافه نکن، از تکرار دوری کن و خروجی را با ساختار خوانا ارائه بده."],
    ["طراح برنامه","planning","تبدیل هدف به برنامهٔ اجرایی قابل سنجش","هدف «{{goal}}» را به یک برنامهٔ اجرایی تبدیل کن. مراحل، وابستگی‌ها، معیار پذیرش، ریسک‌ها و تعریف پایان کار را مشخص کن. فرض‌ها را جدا از واقعیت‌ها بنویس و کار را به گام‌های کوچک تقسیم کن."],
    ["توضیح‌دهندهٔ مفاهیم","general","توضیح روشن و ساختاریافته","مفهوم «{{concept}}» را با زبان روشن توضیح بده. تعریف، چرایی اهمیت، سازوکار، یک مثال ملموس و برداشت‌های اشتباه رایج را پوشش بده. اگر پاسخ به اطلاعات روز نیاز دارد، تاریخ و محدودیت دانسته‌ها را مشخص کن."],
  ] as const;
  return items.map(([name,category,description,content],index)=>createPromptTemplate({
    id:"starter_"+String(index+1).padStart(2,"0"),
    name,category,description,content,now,
    note:"قالب آمادهٔ اولیه",
  }));
}
