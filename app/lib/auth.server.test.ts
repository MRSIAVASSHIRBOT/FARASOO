import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("better-auth",()=>({
  betterAuth:(options:unknown)=>({options}),
}));

import { createAuth, isAuthReady } from "./auth.server";

type CapturedOptions={
  emailAndPassword:{disableSignUp:boolean;requireEmailVerification:boolean;sendResetPassword:(input:unknown)=>Promise<void>};
  emailVerification:{sendOnSignUp:boolean;sendOnSignIn:boolean;sendVerificationEmail:(input:unknown)=>Promise<void>};
};
const database={} as D1Database;
const env={PRIVATE_DB:database,BETTER_AUTH_SECRET:"x".repeat(48),RESEND_API_KEY:"test-resend-key"};
function options(){return (createAuth(env) as unknown as {options:CapturedOptions}).options;}

afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

describe("FARASOO public account authentication",()=>{
  it("requires the private database, strong auth secret and transactional email key",()=>{
    expect(isAuthReady(env)).toBe(true);
    expect(isAuthReady({...env,RESEND_API_KEY:undefined})).toBe(false);
    expect(isAuthReady({...env,BETTER_AUTH_SECRET:"short"})).toBe(false);
    expect(isAuthReady({...env,PRIVATE_DB:undefined})).toBe(false);
  });

  it("allows basic public registration but requires verified email before sign-in",()=>{
    const config=options();
    expect(config.emailAndPassword.disableSignUp).toBe(false);
    expect(config.emailAndPassword.requireEmailVerification).toBe(true);
    expect(config.emailVerification.sendOnSignUp).toBe(true);
    expect(config.emailVerification.sendOnSignIn).toBe(true);
  });

  it("sends verification email through Resend without exposing the API key",async()=>{
    const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({id:"email_test_123"}),{status:200,headers:{"content-type":"application/json"}}));
    vi.stubGlobal("fetch",fetchMock);
    await options().emailVerification.sendVerificationEmail({user:{email:"person@example.com"},url:"https://farasoo.cv/api/auth/verify-email?token=test"});
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url,init]=fetchMock.mock.calls[0] as [string,RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer test-resend-key");
    expect(String(init.body)).toContain("no-reply@mail.farasoo.cv");
    expect(String(init.body)).not.toContain("test-resend-key");
  });
});
