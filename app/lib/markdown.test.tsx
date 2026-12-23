import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarkdownContent } from "./markdown";

describe("safe Markdown rendering for published lessons", () => {
  it("renders fenced examples as code blocks and official HTTPS references as safe external links", () => {
    const source = [
      "## نمونهٔ اجرایی تکمیلی",
      "",
      "```python",
      'print("Fraso")',
      "```",
      "",
      "- [Python documentation](https://docs.python.org/3/tutorial/)",
    ].join("\n");
    const markup = renderToStaticMarkup(<MarkdownContent source={source} />);

    expect(markup).toContain("<pre><code>print(&quot;Fraso&quot;)</code></pre>");
    expect(markup).toContain("python");
    expect(markup).toContain("کپی کد");
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('href="https://docs.python.org/3/tutorial/"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
  });

  it("does not interpret raw HTML as executable markup", () => {
    const markup = renderToStaticMarkup(
      <MarkdownContent source={'<script>alert("x")</script> and <img src=x onerror=alert(1)>'} />,
    );

    expect(markup).not.toContain("<script>");
    expect(markup).not.toContain("<img");
    expect(markup).toContain("&lt;script&gt;");
    expect(markup).toContain("&lt;img");
  });

  it("keeps insecure and malformed Markdown links as text", () => {
    const markup = renderToStaticMarkup(
      <MarkdownContent source="[unsafe](javascript:alert(1)) [good](https://example.test/guide)" />,
    );

    expect(markup).not.toContain('href="javascript:');
    expect(markup).toContain('href="https://example.test/guide"');
  });
});
