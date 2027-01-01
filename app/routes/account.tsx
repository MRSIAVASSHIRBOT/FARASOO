import { useEffect, useState, type FormEvent } from "react";
import { useLoaderData, useLocation, useNavigate } from "react-router";
import { cloudflareContext } from "../lib/cloudflare-context";
import type { Route } from "./+types/account";
import { createSocialMetadata } from "../lib/seo";

const title = "حساب کاربری | FARASOO";
const description = "ثبت‌نام و ورود به فراسو با ایمیل، گذرواژه یا حساب گوگل.";
const VERIFY_CALLBACK = "https://farasoo.cv/account?verified=1";
const RESET_CALLBACK = "https://farasoo.cv/account?reset=1";

export function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  return {
    googleSignInEnabled: Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()),
  };
}

export const meta: Route.MetaFunction = ({ location }) => [
  { title },
  { name: "description", content: description },
  { name: "robots", content: "noindex,nofollow" },
  ...createSocialMetadata(title, description, location.pathname),
];

type User = { id: string; name: string; email: string };
type AuthPayload = { user?: User | null; session?: unknown };
type AuthResult = { message?: string; error?: string; code?: string; user?: User };
type Mode = "signin" | "signup" | "forgot" | "reset";

const styles = ".account-page{max-width:760px;margin:0 auto;padding:54px 24px 80px}.account-card{border:1px solid var(--line);border-radius:18px;background:var(--panel);padding:24px}.account-page h1{font-size:clamp(30px,4vw,46px);margin:12px 0}.account-muted{color:var(--muted);font-size:12px;line-height:2.1}.account-form{display:flex;flex-direction:column;gap:12px;margin-top:20px}.account-form label{font-size:11px;color:var(--muted)}.account-form input{width:100%;padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:12px}.account-form button,.account-session button,.account-link{padding:11px 14px;border:1px solid var(--accent);border-radius:9px;background:var(--accent);color:var(--accent-ink);font:inherit;font-size:11px;cursor:pointer}.account-form button:disabled{opacity:.5;cursor:not-allowed}.account-google-button{width:100%;margin:16px 0 8px;padding:12px 14px;border:1px solid var(--line);border-radius:9px;background:var(--bg2);color:var(--text);font:inherit;font-size:12px;font-weight:600;cursor:pointer}.account-google-button:disabled{opacity:.5;cursor:not-allowed}.account-divider{display:flex;align-items:center;gap:12px;margin:10px 0;color:var(--muted);font-size:11px}.account-divider:before,.account-divider:after{content:'';height:1px;flex:1;background:var(--line)}.account-status{margin-top:18px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg2);font-size:11px;line-height:2}.account-error{border-color:#b56b6b}.account-success{border-color:#579a76}.account-session{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.account-session button,.account-link{border-color:var(--line);background:var(--bg2);color:var(--text)}.account-links{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}.account-link{border:0;background:transparent;padding:4px 0;color:var(--accent);text-decoration:underline}.account-hint{font-size:11px;color:var(--muted);line-height:2;margin-top:12px}";

async function postAuth(path: string, payload: Record<string, string>): Promise<AuthResult> {
  const response = await fetch("/api/auth/" + path, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({})) as AuthResult;
  if (!response.ok) throw new Error(data.message || data.error || "درخواست انجام نشد.");
  return data;
}

export default function AccountPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);
  const resetToken = query.get("token") || query.get("resetToken") || "";
  const [mode, setMode] = useState<Mode>(resetToken ? "reset" : "signin");
  const [status, setStatus] = useState<"loading" | "disabled" | "signed-out" | "signed-in">("loading");
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(query.get("verified") === "1" ? "نشانی ایمیل شما با موفقیت تأیید شد. اکنون می‌توانید وارد شوید." : "");
  const [messageKind, setMessageKind] = useState<"error" | "success">("success");
  const [verificationPending, setVerificationPending] = useState(false);

  async function refreshSession() {
    try {
      const response = await fetch("/api/auth/get-session", {
        credentials: "same-origin",
        headers: { accept: "application/json" },
      });
      if (response.status === 503) {
        setStatus("disabled");
        setUser(null);
        return;
      }
      if (!response.ok) {
        setStatus("signed-out");
        setUser(null);
        return;
      }
      const data = await response.json() as AuthPayload;
      if (data.user) {
        setUser(data.user);
        setStatus("signed-in");
      } else {
        setUser(null);
        setStatus("signed-out");
      }
    } catch {
      // Session discovery is non-critical: allow sign-in/sign-up forms to render.
      // Auth mutations remain protected and validated by the server.
      setStatus("signed-out");
      setUser(null);
    }
  }

  useEffect(() => {
    if (resetToken) setMode("reset");
    if (query.get("verified") === "1") {
      setMessage("نشانی ایمیل شما با موفقیت تأیید شد. اکنون می‌توانید وارد شوید.");
      setMessageKind("success");
    }
    void refreshSession();
  }, [location.search]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        await postAuth("sign-up/email", {
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: VERIFY_CALLBACK,
        });
        setPassword("");
        setVerificationPending(true);
        setMode("signin");
        setMessage("حساب ساخته شد. برای فعال‌شدن ورود، پیوند تأیید را از ایمیل خود باز کنید.");
        setMessageKind("success");
      } else if (mode === "signin") {
        const data = await postAuth("sign-in/email", { email: email.trim(), password });
        setPassword("");
        if (data.user) {
          setUser(data.user);
          setStatus("signed-in");
          setMessage("ورود با موفقیت انجام شد.");
          setMessageKind("success");
        } else {
          await refreshSession();
          setMessage("درخواست ورود انجام شد؛ وضعیت نشست بررسی شد.");
          setMessageKind("success");
        }
      } else if (mode === "forgot") {
        await postAuth("request-password-reset", {
          email: email.trim(),
          redirectTo: RESET_CALLBACK,
        });
        setMessage("اگر این ایمیل در فراسو ثبت شده باشد، پیوند بازیابی برای آن ارسال می‌شود.");
        setMessageKind("success");
      } else {
        if (!resetToken) throw new Error("پیوند بازیابی معتبر نیست یا منقضی شده است.");
        await postAuth("reset-password", { newPassword: password, token: resetToken });
        setPassword("");
        setMessage("گذرواژه با موفقیت تغییر کرد. اکنون وارد حساب شوید.");
        setMessageKind("success");
        navigate("/account", { replace: true });
        setMode("signin");
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : "درخواست انجام نشد.";
      setMessage(text);
      setMessageKind("error");
      if (mode === "signin" && /not verified|email.*verif|verify/i.test(text)) {
        setVerificationPending(true);
      }
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!email.trim() || busy) return;
    setBusy(true);
    try {
      await postAuth("send-verification-email", {
        email: email.trim(),
        callbackURL: VERIFY_CALLBACK,
      });
      setMessage("درخواست ارسال دوبارهٔ ایمیل تأیید ثبت شد. صندوق ورودی و پوشهٔ هرزنامه را بررسی کنید.");
      setMessageKind("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ارسال ایمیل انجام نشد.");
      setMessageKind("error");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ provider: "google", callbackURL: "/account" }),
      });
      const data = await response.json().catch(() => ({})) as {
        url?: string;
        message?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(data.message || data.error || "شروع ورود با گوگل انجام نشد.");
      if (typeof data.url !== "string" || !data.url) {
        throw new Error("نشانی انتقال به گوگل از سرویس احراز هویت دریافت نشد.");
      }
      window.location.assign(data.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ورود با گوگل انجام نشد.");
      setMessageKind("error");
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setMessage("");
    try {
      await postAuth("sign-out", {});
      setUser(null);
      setStatus("signed-out");
      setMessage("از حساب خارج شدید.");
      setMessageKind("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خروج از حساب انجام نشد.");
      setMessageKind("error");
    } finally {
      setBusy(false);
    }
  }

  const formTitle = mode === "signup" ? "ساخت حساب جدید"
    : mode === "forgot" ? "بازیابی گذرواژه"
    : mode === "reset" ? "تعیین گذرواژهٔ جدید"
    : "ورود به حساب";

  return (
    <main className="account-page">
      <style>{styles}</style>
      <span className="eyebrow">FARASOO / ACCOUNT</span>
      <h1>حساب کاربری</h1>
      <p className="account-muted">با ایمیل، گذرواژه یا حساب گوگل وارد فراسو شوید یا حساب جدید بسازید.</p>

      {status === "loading" && <div className="account-card account-status">در حال بررسی وضعیت حساب…</div>}
      {status === "disabled" && <div className="account-card account-status">سرویس حساب کاربری موقتاً در دسترس نیست. تنظیمات پایگاه داده و ارسال امن ایمیل باید در سرور فعال باشند.</div>}

      {status === "signed-in" && user && (
        <section className="account-card">
          <div className="account-session">
            <div><strong>{user.name}</strong><p className="account-muted">{user.email}</p></div>
            <button type="button" disabled={busy} onClick={() => void signOut()}>خروج از حساب</button>
          </div>
          <p className="account-muted">حساب پایه برای امکانات عمومی فراسو است. قابلیت‌های محدودشده، از جمله اتصال برخی ارائه‌دهندگان، همچنان کنترل دسترسی مستقل و سمت سرور دارند.</p>
        </section>
      )}

      {status === "signed-out" && (
        <section className="account-card">
          <h2>{formTitle}</h2>
          <form className="account-form" onSubmit={(event) => void submitAuth(event)}>
            {mode === "signup" && (
              <label>نام نمایشی
                <input type="text" autoComplete="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
              </label>
            )}
            {mode !== "reset" && (
              <label>ایمیل
                <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
            )}
            {mode !== "forgot" && (
              <label>{mode === "reset" ? "گذرواژهٔ جدید" : "گذرواژه"}
                <input
                  type="password"
                  autoComplete={mode === "reset" || mode === "signup" ? "new-password" : "current-password"}
                  required minLength={12} maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
            )}
            <button type="submit" disabled={busy || (mode === "reset" && !resetToken)}>
              {busy ? "لطفاً صبر کنید…" : mode === "signup" ? "ساخت حساب"
                : mode === "forgot" ? "ارسال پیوند بازیابی"
                : mode === "reset" ? "ذخیرهٔ گذرواژهٔ جدید" : "ورود به حساب"}
            </button>
          </form>

          {mode === "signup" && <p className="account-hint">گذرواژه باید حداقل ۱۲ نویسه داشته باشد. پس از ثبت‌نام، تأیید ایمیل برای ورود الزامی است.</p>}
          {mode === "signin" && (
            <div className="account-links">
              <button className="account-link" type="button" onClick={() => setMode("forgot")}>گذرواژه را فراموش کرده‌اید؟</button>
              <button className="account-link" type="button" onClick={() => setMode("signup")}>ساخت حساب جدید</button>
            </div>
          )}
          {mode === "signup" && <div className="account-links"><button className="account-link" type="button" onClick={() => setMode("signin")}>قبلاً حساب ساخته‌اید؟ ورود</button></div>}
          {mode === "forgot" && <div className="account-links"><button className="account-link" type="button" onClick={() => setMode("signin")}>بازگشت به ورود</button></div>}
          {mode === "reset" && !resetToken && <p className="account-hint">پیوند بازیابی معتبر نیست. از بخش بازیابی گذرواژه، پیوند تازه دریافت کنید.</p>}
          {verificationPending && email.trim() && (
            <div className="account-links">
              <button className="account-link" type="button" disabled={busy} onClick={() => void resendVerification()}>ارسال دوبارهٔ ایمیل تأیید</button>
            </div>
          )}
        </section>
      )}

      {message && <p className={"account-status " + (messageKind === "error" ? "account-error" : "account-success")} role="status">{message}</p>}
    </main>
  );
}
