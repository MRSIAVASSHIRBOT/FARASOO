import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LearningBackupPanel } from "./learning-backup-panel";

describe("learning backup controls", () => {
  it("explains local backup, privacy, and non-destructive restore", () => {
    const markup = renderToStaticMarkup(<LearningBackupPanel />);
    expect(markup).toContain("دانلود نسخهٔ پشتیبان");
    expect(markup).toContain("بازیابی از فایل پشتیبان");
    expect(markup).toContain("رمزنگاری نشده");
    expect(markup).toContain("داده‌های فعلی را حذف نمی‌کند");
    expect(markup).toContain('type="file"');
  });
});
