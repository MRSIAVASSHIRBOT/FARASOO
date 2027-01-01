import { betterAuth } from "better-auth";
import type { CloudflareRuntimeContext } from "./cloudflare-context";

type RuntimeEnv = CloudflareRuntimeContext["env"];
type AuthEnv = RuntimeEnv & {
  PRIVATE_DB?: D1Database;
  BETTER_AUTH_SECRET?: string;
  RESEND_API_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  AUTH_ENABLED?: string;
  AUTH_BASE_URL?: string;
  AUTH_EMAIL_FROM?: string;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char] || char));
}

type TransactionalEmail = { to: string; subject: string; text: string; html: string };

async function sendTransactionalEmail(env: AuthEnv, message: TransactionalEmail): Promise<string> {
  if (!env.RESEND_API_KEY) throw new Error("Resend API key is not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      from: env.AUTH_EMAIL_FROM || "FARASOO <no-reply@mail.farasoo.cv>",
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("Resend email request failed with HTTP " + response.status);
  const result = await response.json() as { id?: string };
  if (typeof result.id !== "string" || !result.id) {
    throw new Error("Resend did not return an email identifier");
  }
  return result.id;
}

export function isAuthReady(env: AuthEnv): boolean {
  return Boolean(env.PRIVATE_DB)
    && typeof env.BETTER_AUTH_SECRET === "string"
    && env.BETTER_AUTH_SECRET.length >= 32
    && typeof env.RESEND_API_KEY === "string"
    && env.RESEND_API_KEY.length > 0;
}

export function getGoogleSocialProviders(
  env: Pick<AuthEnv, "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET">,
) {
  if (!env.GOOGLE_CLIENT_ID?.trim() || !env.GOOGLE_CLIENT_SECRET?.trim()) return undefined;
  return {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      requireEmailVerification: true,
      disableSignUp: true,
      disableImplicitSignUp: true,
    },
  };
}

export const PUBLIC_SIGN_UP_ENABLED = false;

export function hasTrustedAdultEligibility(value: unknown): boolean {
  return typeof value === "string"
    && /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,3})?Z$/.test(value)
    && Number.isFinite(Date.parse(value));
}

export function createAuth(env: AuthEnv) {
  if (!env.PRIVATE_DB) throw new Error("Private auth database is unavailable");
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("Auth secret is not configured");
  }
  if (!env.RESEND_API_KEY) throw new Error("Resend API key is not configured");

  const baseURL = env.AUTH_BASE_URL || "https://farasoo.cv";
  const socialProviders = getGoogleSocialProviders(env);
  return betterAuth({
    database: env.PRIVATE_DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins: ["https://farasoo.cv", "https://www.farasoo.cv"],
    ...(socialProviders ? { socialProviders } : {}),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      sendResetPassword: async ({ user, url }) => {
        const generatedUrl = new URL(url, baseURL);
        const segments = generatedUrl.pathname.split("/").filter(Boolean);
        const token = generatedUrl.searchParams.get("token")
          || (segments.length >= 2 ? segments[segments.length - 1] : "");
        if (!token || token === "reset-password") {
          throw new Error("Reset-password URL did not contain a token");
        }
        const resetLink = new URL("/account", baseURL);
        resetLink.searchParams.set("token", token);
        const safeUrl = escapeHtml(resetLink.toString());
        await sendTransactionalEmail(env, {
          to: user.email,
          subject: "بازیابی گذرواژه حساب FARASOO",
          text: "برای تعیین گذرواژه جدید، این پیوند را باز کنید: " + resetLink.toString(),
          html: '<div dir="rtl" style="font-family:Arial,sans-serif;line-height:2"><h2>بازیابی گذرواژه FARASOO</h2><p>برای تعیین گذرواژه جدید روی پیوند زیر بزنید:</p><p><a href="' + safeUrl + '">تغییر گذرواژه</a></p><p>اگر این درخواست را شما ثبت نکرده‌اید، این ایمیل را نادیده بگیرید.</p></div>',
        });
      },
      autoSignIn: false,
      // Keep public account creation closed until a trusted eligibility policy is implemented and reviewed.
      disableSignUp: !PUBLIC_SIGN_UP_ENABLED,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    emailVerification: {
      expiresIn: 3600,
      autoSignInAfterVerification: false,
      sendOnSignUp: true,
      sendOnSignIn: true,
      sendVerificationEmail: async ({ user, url }) => {
        const safeUrl = escapeHtml(url);
        await sendTransactionalEmail(env, {
          to: user.email,
          subject: "تأیید نشانی ایمیل در FARASOO",
          text: "برای تأیید ایمیل خود، این پیوند را باز کنید: " + url
            + "\n\nاگر شما در FARASOO ثبت‌نام نکرده‌اید، این پیام را نادیده بگیرید.",
          html: '<div dir="rtl" style="font-family:Arial,sans-serif;line-height:2"><h2>تأیید ایمیل FARASOO</h2><p>برای تأیید نشانی ایمیل خود روی پیوند زیر بزنید:</p><p><a href="' + safeUrl + '">تأیید ایمیل</a></p><p>این پیوند تا یک ساعت معتبر است. اگر شما ثبت‌نام نکرده‌اید، ایمیل را نادیده بگیرید.</p></div>',
        });
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/request-password-reset": { window: 60, max: 3 },
        "/send-verification-email": { window: 60, max: 3 },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
  });
}

/**
 * Returns the authenticated, email-verified user.
 * Provider access additionally requires a server-stored trusted eligibility timestamp.
 */
export async function getAuthenticatedAdultOwner(
  request: Request,
  env: AuthEnv,
): Promise<{ userId: string; email: string } | null> {
  if (!isAuthReady(env) || !env.PRIVATE_DB) return null;
  const auth = createAuth(env);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || !session.user.emailVerified) return null;
  const eligibility = await env.PRIVATE_DB.prepare(
    "SELECT adultEligibilityVerifiedAt FROM user WHERE id = ? LIMIT 1",
  ).bind(session.user.id).first<{ adultEligibilityVerifiedAt: string | null }>();
  if (!eligibility || !hasTrustedAdultEligibility(eligibility.adultEligibilityVerifiedAt)) return null;
  return { userId: session.user.id, email: session.user.email };
}
