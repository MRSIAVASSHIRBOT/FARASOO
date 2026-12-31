import { betterAuth } from "better-auth";
import type { CloudflareRuntimeContext } from "./cloudflare-context";

type RuntimeEnv = CloudflareRuntimeContext["env"];
type AuthEmailMessage = { from:string; to:string; subject:string; html:string; text:string };
type AuthEmailBinding = { send(message:AuthEmailMessage):Promise<{messageId:string}> };
type AuthEnv = RuntimeEnv & {
  PRIVATE_DB?: D1Database;
  BETTER_AUTH_SECRET?: string;
  AUTH_ENABLED?: string;
  AUTH_BASE_URL?: string;
  AUTH_EMAIL_FROM?: string;
  EMAIL?: AuthEmailBinding;
};

export const ADULT_TERMS_VERSION = "2027-01";

function escapeHtml(value:string):string {
  return value.replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] || char));
}
function requireEmailSender(env:AuthEnv):{binding:AuthEmailBinding;from:string} {
  if(!env.EMAIL || !env.AUTH_EMAIL_FROM) throw new Error("Transactional email is not configured");
  return {binding:env.EMAIL,from:env.AUTH_EMAIL_FROM};
}
function emailLinkHtml(greeting:string,url:string,button:string):string {
  const safeUrl=escapeHtml(url);
  return "<!doctype html><html lang=\"fa\" dir=\"rtl\"><body style=\"font-family:Arial,sans-serif;line-height:2;color:#202124\"><main style=\"max-width:560px;margin:32px auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px\"><h2>FARASOO / فراسو</h2><p>"+greeting+"</p><p><a href=\""+safeUrl+"\" style=\"display:inline-block;padding:12px 18px;background:#222;color:#fff;text-decoration:none;border-radius:8px\">"+button+"</a></p><p>اگر این درخواست از طرف شما نبوده، این پیام را نادیده بگیرید.</p></main></body></html>";
}
async function sendAuthEmail(env:AuthEnv,input:{to:string;subject:string;greeting:string;url:string;button:string}):Promise<void> {
  const {binding,from}=requireEmailSender(env);
  const html=emailLinkHtml(input.greeting,input.url,input.button);
  const text=input.greeting+"\n\n"+input.url+"\n\nاگر این درخواست از طرف شما نبوده، این پیام را نادیده بگیرید.";
  await binding.send({from,to:input.to,subject:input.subject,html,text});
}

export function isAuthReady(env:AuthEnv):boolean {
  return env.AUTH_ENABLED==="true"
    && Boolean(env.PRIVATE_DB)
    && typeof env.BETTER_AUTH_SECRET==="string"
    && env.BETTER_AUTH_SECRET.length>=32
    && Boolean(env.EMAIL)
    && env.AUTH_EMAIL_VERIFIED==="true"
    && typeof env.AUTH_EMAIL_FROM==="string"
    && env.AUTH_EMAIL_FROM.includes("@");
}

// Build an auth instance per request; Cloudflare bindings are request-scoped.
export function createAuth(env:AuthEnv) {
  if(!env.PRIVATE_DB) throw new Error("Private auth database is unavailable");
  if(!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length<32) throw new Error("Auth secret is not configured");
  const baseURL=env.AUTH_BASE_URL || "https://farasoo.cv";
  return betterAuth({
    database:env.PRIVATE_DB,
    secret:env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins:["https://farasoo.cv","https://www.farasoo.cv"],
    emailAndPassword:{
      enabled:true,
      requireEmailVerification:true,
      autoSignIn:false,
      disableSignUp:true,
      minPasswordLength:12,
      maxPasswordLength:128,
      sendResetPassword:async({user,url})=>{
        await sendAuthEmail(env,{to:user.email,subject:"بازنشانی گذرواژهٔ FARASOO",greeting:"برای بازنشانی گذرواژهٔ حساب فراسو درخواست ثبت شده است.",url,button:"بازنشانی گذرواژه"});
      },
    },
    emailVerification:{
      sendOnSignUp:true,
      sendVerificationEmail:async({user,url})=>{
        await sendAuthEmail(env,{to:user.email,subject:"تأیید نشانی ایمیل در FARASOO",greeting:"برای فعال‌سازی حساب فراسو، نشانی ایمیل خود را تأیید کنید.",url,button:"تأیید ایمیل"});
      },
    },
    user:{
      additionalFields:{
        adultEligibilityVerifiedAt:{type:"string",required:false,input:false,returned:false},
        termsVersion:{type:"string",required:false,input:false,returned:false},
      },
    },
    rateLimit:{
      enabled:true,
      storage:"database",
      window:60,
      max:60,
      customRules:{
        "/sign-in/email":{window:60,max:5},
        "/sign-up/email":{window:60,max:3},
        "/request-password-reset":{window:60,max:3},
        "/send-verification-email":{window:60,max:3},
      },
    },
    advanced:{ipAddress:{ipAddressHeaders:["cf-connecting-ip"]}},
  });
}

export async function getAuthenticatedAdultOwner(request:Request,env:AuthEnv):Promise<{userId:string;email:string}|null> {
  if(!isAuthReady(env) || !env.PRIVATE_DB) return null;
  const auth=createAuth(env,false);
  const session=await auth.api.getSession({headers:request.headers});
  if(!session || !session.user.emailVerified) return null;
  const eligibility=await env.PRIVATE_DB.prepare(
    "SELECT adultEligibilityVerifiedAt, termsVersion FROM user WHERE id = ? LIMIT 1",
  ).bind(session.user.id).first<{adultEligibilityVerifiedAt:string|null;termsVersion:string|null}>();
  if(!eligibility?.adultEligibilityVerifiedAt || eligibility.termsVersion!==ADULT_TERMS_VERSION) return null;
  return {userId:session.user.id,email:session.user.email};
}
