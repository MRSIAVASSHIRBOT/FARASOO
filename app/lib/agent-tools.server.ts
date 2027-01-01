/**
 * AS5 safe tool registry.
 * Only deterministic, bounded, local computations are executable here.
 * No network, filesystem, shell, browser, account or external side effects.
 */
export type AgentToolName="calculator"|"text_analyze"|"text_transform"|"json_inspect"|"date_time";
export type AgentToolCall={name:AgentToolName;arguments:Record<string,unknown>};
export type AgentToolResult={ok:true;tool:AgentToolName;summary:string;data:unknown}|{ok:false;tool:AgentToolName;error:string};
export const AGENT_TOOL_DEFINITIONS=[
 {name:"calculator",description:"Evaluate a basic arithmetic expression. Supports parentheses, + - * / % ^ and unary signs.",parameters:{expression:"string"}},
 {name:"text_analyze",description:"Count characters, words, lines and estimate reading time for supplied text.",parameters:{text:"string"}},
 {name:"text_transform",description:"Apply a simple local text transformation: trim, uppercase, lowercase, or reverse.",parameters:{text:"string",operation:"trim|uppercase|lowercase|reverse"}},
 {name:"json_inspect",description:"Parse and summarize a JSON value without executing it.",parameters:{json:"string"}},
 {name:"date_time",description:"Return the current UTC date, time and Unix timestamp.",parameters:{}},
] as const;
function boundedString(value:unknown,max:number):string {
 if(typeof value!=="string"||value.length>max)throw new TypeError("ورودی ابزار معتبر نیست یا بیش از حد بزرگ است.");
 return value;
}
function calculate(source:string):number {
 if(source.length>256)throw new RangeError("عبارت محاسباتی بیش از حد طولانی است.");
 const tokens=source.match(/\s*(?:\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[()+\-*/%^])\s*/g);
 if(!tokens||tokens.join("").replace(/\s/g,"")!==source.replace(/\s/g,""))throw new TypeError("عبارت فقط می‌تواند شامل عدد و عملگرهای ریاضی باشد.");
 if(tokens.length>128)throw new RangeError("تعداد اجزای عبارت بیش از حد مجاز است.");
 const clean=tokens.map(t=>t.trim()).filter(Boolean);let index=0;
 const peek=()=>clean[index];
 const take=()=>clean[index++];
 const primary=():number=>{
  const token=take();
  if(token==="+")return primary();
  if(token==="-")return -primary();
  if(token==="("){const value=expression();if(take()!==")")throw new TypeError("پرانتز بسته نشده است.");return value;}
  if(token===undefined||!/^(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(token))throw new TypeError("عدد معتبر نیست.");
  return Number(token);
 };
 const power=():number=>{const left=primary();if(peek()==="^"){take();const right=unary();if(Math.abs(right)>12)throw new RangeError("توان خارج از محدودهٔ مجاز است.");return left**right;}return left;};
 const unary=():number=>{if(peek()==="+"){take();return unary();}if(peek()==="-"){take();return -unary();}return power();};
 const term=():number=>{let value=unary();while(["*","/","%"].includes(peek()||"")){const op=take(),right=unary();if((op==="/"||op==="%")&&right===0)throw new RangeError("تقسیم بر صفر مجاز نیست.");value=op==="*"?value*right:op==="/ "?value/right:op==="/"?value/right:value%right;}return value;};
 const expression=():number=>{let value=term();while(peek()==="+"||peek()==="-"){const op=take(),right=term();value=op==="+"?value+right:value-right;}return value;};
 const result=expression();
 if(index!==clean.length||!Number.isFinite(result)||Math.abs(result)>1e100)throw new RangeError("نتیجه یا ساختار عبارت خارج از محدوده است.");
 return Number(result.toPrecision(12));
}
export function executeAgentTool(name:unknown,args:unknown,now:()=>Date=new Date):AgentToolResult {
 if(!AGENT_TOOL_DEFINITIONS.some(item=>item.name===name))throw new TypeError("ابزار در فهرست مجاز نیست.");
 if(!args||typeof args!=="object"||Array.isArray(args))throw new TypeError("آرگومان ابزار معتبر نیست.");
 const input=args as Record<string,unknown>,tool=name as AgentToolName;
 try {
  if(tool==="calculator"){
   const expression=boundedString(input.expression,256),value=calculate(expression);
   return {ok:true,tool,summary:"محاسبه انجام شد.",data:{expression,result:value}};
  }
  if(tool==="text_analyze"){
   const text=boundedString(input.text,8000),words=text.trim()?text.trim().split(/\s+/u).length:0,characters=[...text].length,lines=text?text.split(/\r\n|\r|\n/).length:0;
   return {ok:true,tool,summary:"متن تحلیل شد.",data:{characters,words,lines,estimatedReadingMinutes:Math.ceil(words/200)}};
  }
  if(tool==="text_transform"){
   const text=boundedString(input.text,8000),operation=input.operation;
   if(!["trim","uppercase","lowercase","reverse"].includes(String(operation)))throw new TypeError("نوع تبدیل پشتیبانی نمی‌شود.");
   const value=operation==="trim"?text.trim():operation==="uppercase"?text.toLocaleUpperCase():operation==="lowercase"?text.toLocaleLowerCase():[...text].reverse().join("");
   return {ok:true,tool,summary:"تبدیل متن انجام شد.",data:{text:value}};
  }
  if(tool==="json_inspect"){
   const raw=boundedString(input.json,12000);let value:unknown;
   try{value=JSON.parse(raw);}catch{throw new TypeError("JSON معتبر نیست.");}
   const type=value===null?"null":Array.isArray(value)?"array":typeof value;
   const keys=value&&typeof value==="object"&&!Array.isArray(value)?Object.keys(value as object).slice(0,100):undefined;
   return {ok:true,tool,summary:"JSON با موفقیت تجزیه شد.",data:{valid:true,type,...(keys?{keys,keyCount:Object.keys(value as object).length}:{}),...(Array.isArray(value)?{itemCount:value.length}:{})}};
  }
  const date=now(),timestamp=Math.floor(date.getTime()/1000);
  return {ok:true,tool,summary:"زمان UTC دریافت شد.",data:{iso:date.toISOString(),unixTimestamp:timestamp}};
 }catch(error){return {ok:false,tool,error:error instanceof Error?error.message:"اجرای ابزار ناموفق بود."};}
}
export function parseAgentDecision(raw:string):{type:"final";answer:string}|{type:"tool_call";name:AgentToolName;arguments:Record<string,unknown>} {
 if(raw.length>20_000)throw new RangeError("پاسخ عامل بیش از حد بزرگ است.");
 let parsed:unknown;
 try{parsed=JSON.parse(raw.trim());}catch{return {type:"final",answer:raw.trim()};}
 if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return {type:"final",answer:raw.trim()};
 const data=parsed as Record<string,unknown>;
 if(data.type==="final"&&typeof data.answer==="string")return {type:"final",answer:data.answer.slice(0,12_000)};
 if(data.type==="tool_call"&&typeof data.name==="string"&&data.arguments&&typeof data.arguments==="object"&&!Array.isArray(data.arguments)&&AGENT_TOOL_DEFINITIONS.some(item=>item.name===data.name)){
  return {type:"tool_call",name:data.name as AgentToolName,arguments:data.arguments as Record<string,unknown>};
 }
 return {type:"final",answer:raw.trim()};
}
