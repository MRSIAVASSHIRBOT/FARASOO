import { useState, type ReactNode } from "react";

function renderInline(source: string): ReactNode[] {
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  return source.split(pattern).filter(Boolean).map((token, index) => {
    if (token.startsWith("`") && token.endsWith("`")) {
      return <code key={index}>{token.slice(1, -1)}</code>;
    }
    if (token.startsWith("**") && token.endsWith("**")) {
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("*") && token.endsWith("*")) {
      return <em key={index}>{token.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token);
    if (link) {
      try {
        const url = new URL(link[2]);
        if (url.protocol === "https:" || url.protocol === "http:") {
          return <a key={index} href={url.toString()} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
        }
      } catch {
        // Invalid links remain plain text.
      }
    }
    return token;
  });
}

function MarkdownCodeBlock({ source, language }: { source: string; language: string }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  const copyCode = async () => {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(source);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  const announcement =
    copyState === "copied" ? "کد با موفقیت کپی شد." :
    copyState === "failed" ? "کپی خودکار در دسترس نیست؛ کد را انتخاب و دستی کپی کن." :
    "";

  return (
    <div className="markdown-code-block" dir="ltr">
      <div className="markdown-code-toolbar">
        <span className="markdown-code-language">{language || "text"}</span>
        <button
          type="button"
          className="markdown-code-copy"
          onClick={() => void copyCode()}
          aria-label={copyState === "copied" ? "کد کپی شد" : "کپی کد"}
        >
          {copyState === "copied" ? "کپی شد" : copyState === "failed" ? "کپی نشد" : "کپی کد"}
        </button>
      </div>
      <pre><code>{source}</code></pre>
      <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
    </div>
  );
}

/**
 * Render a deliberately small, safe Markdown subset.
 * Raw HTML is never interpreted; React escapes all text content.
 */
export function MarkdownContent({ source }: { source: string }) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let codeLines: string[] = [];
  let codeLanguage = "text";
  let inCode = false;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(<p key={blocks.length}>{renderInline(paragraph.join(" "))}</p>);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (!listType || !listItems.length) return;
    const items = listItems.map((item, index) => <li key={index}>{renderInline(item)}</li>);
    blocks.push(listType === "ol"
      ? <ol key={blocks.length}>{items}</ol>
      : <ul key={blocks.length}>{items}</ul>);
    listItems = [];
    listType = null;
  };

  for (const line of lines) {
    const fence = /^\`\`\`([^\s\`]*)/.exec(line.trim());
    if (fence) {
      flushParagraph();
      flushList();
      if (inCode) {
        blocks.push(
          <MarkdownCodeBlock
            key={blocks.length}
            source={codeLines.join("\n")}
            language={codeLanguage}
          />,
        );
        codeLines = [];
        codeLanguage = "text";
        inCode = false;
      } else {
        codeLanguage = fence[1] || "text";
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const content = renderInline(heading[2]);
      const key = blocks.length;
      if (heading[1].length === 1) blocks.push(<h2 key={key}>{content}</h2>);
      else if (heading[1].length === 2) blocks.push(<h3 key={key}>{content}</h3>);
      else blocks.push(<h4 key={key}>{content}</h4>);
      continue;
    }

    const quote = /^>\s?(.+)$/.exec(line);
    if (quote) {
      flushParagraph();
      flushList();
      blocks.push(<blockquote key={blocks.length}>{renderInline(quote[1])}</blockquote>);
      continue;
    }

    const unordered = /^\s*[-*+]\s+(.+)$/.exec(line);
    const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    const nextType = unordered ? "ul" : ordered ? "ol" : null;
    if (nextType) {
      flushParagraph();
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unordered ?? ordered)![1]);
      continue;
    }

    flushList();
    paragraph.push(line.trim());
  }

  if (inCode) {
    blocks.push(
      <MarkdownCodeBlock
        key={blocks.length}
        source={codeLines.join("\n")}
        language={codeLanguage}
      />,
    );
  }
  flushParagraph();
  flushList();

  return <div className="markdown-content">{blocks}</div>;
}
