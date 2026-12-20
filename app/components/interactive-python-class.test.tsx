import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InteractivePythonClass } from "./interactive-python-class";

describe("interactive Python class navigation", () => {
  it("renders all chapter navigation controls and timeline markers", () => {
    const markup = renderToStaticMarkup(<InteractivePythonClass />);

    expect(markup).toContain('aria-label="فصل‌های کلاس"');
    expect(markup).toContain('aria-label="پخش‌کنندهٔ کلاس تعاملی پایتون"');
    expect((markup.match(/class="python-class-chapter(?:\\s|")/g) ?? [])).toHaveLength(6);
    expect((markup.match(/aria-label="رفتن به فصل /g) ?? [])).toHaveLength(6);
    expect(markup).toContain("میان‌برها: Space برای پخش/توقف");
  });
});
