import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AiStudio from "./ai-studio";

describe("FARASOO AI Studio", () => {
  it("renders provider management and live chat controls", () => {
    const markup = renderToStaticMarkup(<AiStudio />);
    expect(markup).toContain("FARASOO / AI STUDIO");
    expect(markup).toContain("اتصال‌های من");
    expect(markup).toContain("گفت‌وگوهای اخیر");
    expect(markup).toContain("انتخاب اتصال");
    expect(markup).toContain("انتخاب مدل");
    expect(markup).toContain("خروجی TXT");
    expect(markup).toContain("پاک‌کردن");
    expect(markup).toContain("حذف نشست");
    expect(markup).toContain("نیازمند حساب بزرگسال");
  });

  it("does not expose an API key input before an eligible session is loaded", () => {
    const markup = renderToStaticMarkup(<AiStudio />);
    expect(markup).not.toContain('type="password"');
    expect(markup).not.toContain("apiKey");
    expect(markup).toContain("کلیدها در localStorage ذخیره نمی‌شوند");
    expect(markup).toContain("AES-256-GCM");
    expect(markup).toContain("متن پیام به ارائه‌دهندهٔ انتخاب‌شده ارسال می‌شود");
  });
});
