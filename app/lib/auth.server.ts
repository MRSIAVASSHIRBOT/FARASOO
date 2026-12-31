import { betterAuth } from "better-auth";
import type { CloudflareRuntimeContext } from "./cloudflare-context";

type RuntimeEnv = CloudflareRuntimeContext["env"];
type AuthEnv = RuntimeEnv & {
  PRIVATE_DB?: D1Database;
  BETTER_AUTH_SECRET?: string;
  AUTH_ENABLED?: string;
  AUTH_BASE_URL?: string;
};

export const ADULT_TERMS_VERSION = "2027-01";

function escapeHtml(value:string):string {
  return value.replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char] || char));
}
export function isAuthReady(env:AuthEnv):boolean {
  return Boolean(env.PRIVATE_DB)
    && typeof env.BETTER_AUTH_SECRET==="string"
    && env.BETTER_AUTH_SECRET.length>=32;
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
      requireEmailVerification:false,
      sendResetPassword:async({user,url})=>{
        if(!env.EMAIL) throw new Error("Cloudflare Email Service binding is unavailable");
        const safeUrl=escapeHtml(url);
        await env.EMAIL.send({
          from:"FARASOO <no-reply@notify.farasoo.cv>",
          to:user.email,
          subject:"بازیابی گذرواژه حساب FARASOO",
          text:`برای تعیین گذرواژه جدید، این پیوند را باز کنید: ${url}`,
          html:`<div dir="rtl" style="font-family:Arial,sans-serif;line-height:2"><h2>بازیابی گذرواژه FARASOO</h2><p>برای تعیین گذرواژه جدید روی پیوند زیر بزنید:</p><p><a href="${safeUrl}">تغییر گذرواژه</a></p><p>اگر این درخواست را شما ثبت نکرده‌اید، این ایمیل را نادیده بگیرید.</p></div>`,
        });
      },
      autoSignIn:false,
      disableSignUp:false,
      minPasswordLength:12,
      maxPasswordLength:128,
    },
    emailVerification:{
      expiresIn:3600,
      autoSignInAfterVerification:false,
      sendVerificationEmail:async({user,url})=>{
        if(!env.EMAIL) throw new Error("Cloudflare Email Service binding is unavailable");
        const safeUrl=escapeHtml(url);
        await env.EMAIL.send({
          from:"FARASOO <no-reply@notify.farasoo.cv>",
          to:user.email,
          subject:"تأیید نشانی ایمیل در FARASOO",
          text:`برای تأیید ایمیل خود، این پیوند را باز کنید: ${url}\n\nاگر شما در FARASOO ثبت‌نام نکرده‌اید، این پیام را نادیده بگیرید.`,
          html:`<div dir="rtl" style="font-family:Arial,sans-serif;line-height:2"><h2>تأیید ایمیل FARASOO</h2><p>برای تأیید نشانی ایمیل خود روی پیوند زیر بزنید:</p><p><a href="${safeUrl}">تأیید ایمیل</a></p><p>این پیوند تا یک ساعت معتبر است. اگر شما ثبت‌نام نکرده‌اید، ایمیل را نادیده بگیرید.</p></div>`,
        });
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
  const auth=createAuth(env);
  const session=await auth.api.getSession({headers:request.headers});
  if(!session || !session.user.emailVerified) return null;
  const eligibility=await env.PRIVATE_DB.prepare(
    "SELECT adultEligibilityVerifiedAt, termsVersion FROM user WHERE id = ? LIMIT 1",
  ).bind(session.user.id).first<{adultEligibilityVerifiedAt:string|null;termsVersion:string|null}>();
  if(!eligibility?.adultEligibilityVerifiedAt || eligibility.termsVersion!==ADULT_TERMS_VERSION) return null;
  return {userId:session.user.id,email:session.user.email};
}
