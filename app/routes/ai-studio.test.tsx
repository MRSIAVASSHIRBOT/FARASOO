import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AiStudio from "./ai-studio";

describe("FARASOO AI Studio", () => {
  it("renders session controls and clearly identifies the non-live state", () => {
    const markup = renderToStaticMarkup(<AiStudio />);
    expect(markup).toContain("FARASOO / AI STUDIO");
    expect(markup).toContain("گفت‌وگوهای اخیر");
    expect(markup).toContain("خروجی TXT");
    expect(markup).toContain("پاک‌کردن پیام‌ها");
    expect(markup).toContain("حذف نشست");
    expect(markup).toContain("اتصال زنده هنوز فعال نیست");
    expect(markup).toContain("پاسخ‌ها فعلاً نمایشی‌اند");
  });

  it("does not render credential inputs or claim a live provider connection", () => {
    const markup = renderToStaticMarkup(<AiStudio />);
    expect(markup).not.toContain('type="password"');
    expect(markup).not.toContain("apiKey");
    expect(markup).toContain("هیچ پیام به سرویس خارجی ارسال نمی‌شود");
    expect(markup).toContain("نگهداری امن اسرار");
  });
});
