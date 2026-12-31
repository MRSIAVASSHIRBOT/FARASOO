import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AiStudio from "./ai-studio";

describe("FARASOO AI Studio preview", () => {
  it("renders the multi-model interface and clearly identifies demo-only behavior", () => {
    const markup = renderToStaticMarkup(<AiStudio />);

    expect(markup).toContain("FARASOO / AI STUDIO");
    expect(markup).toContain("OpenAI");
    expect(markup).toContain("Anthropic");
    expect(markup).toContain("Google");
    expect(markup).toContain("DeepSeek");
    expect(markup).toContain("پیش‌نمایش محلی");
    expect(markup).toContain("هیچ پیام یا اطلاعاتی به سرویس خارجی ارسال نمی‌شود.");
    expect(markup).toContain("پاسخ‌ها ساختگی‌اند");
  });

  it("does not render a credential field or claim a live connection", () => {
    const markup = renderToStaticMarkup(<AiStudio />);

    expect(markup).not.toContain('type="password"');
    expect(markup).not.toContain("apiKey");
    expect(markup).toContain("بدون اتصال زنده");
    expect(markup).toContain("هیچ درخواست شبکه‌ای ارسال نمی‌کند");
  });
});
