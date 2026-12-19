import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MarkdownContent } from "./markdown";

describe("safe Markdown content", () => {
  it("renders headings, paragraphs, emphasis, code and lists", () => {
    const html = renderToStaticMarkup(
      <MarkdownContent source={"# عنوان\n\nیک **متن مهم** و `کد`.\n\n- مورد اول\n- مورد دوم"} />,
    );
    expect(html).toContain("<h2>عنوان</h2>");
    expect(html).toContain("<strong>متن مهم</strong>");
    expect(html).toContain("<code>کد</code>");
    expect(html).toContain("<ul><li>مورد اول</li><li>مورد دوم</li></ul>");
  });

  it("renders only safe HTTP(S) links and escapes raw HTML", () => {
    const html = renderToStaticMarkup(
      <MarkdownContent source={'[منبع](https://example.org) [نامعتبر](javascript:alert(1)) <script>alert(1)</script>'} />,
    );
    expect(html).toContain('href="https://example.org/"');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
  });

  it("renders fenced code without interpreting its contents", () => {
    const html = renderToStaticMarkup(
      <MarkdownContent source={"```python\nprint(1)\n```"} />,
    );
    expect(html).toContain("<pre><code>print(1)</code></pre>");
  });
});
