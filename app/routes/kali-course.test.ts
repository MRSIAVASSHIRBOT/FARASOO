import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");

describe("Kali Linux defensive course integration", () => {
  it("preserves the full Persian course structure and standalone page identity", async () => {
    const course = await read("../../public/kali-linux.html");
    expect(course).toContain('<html lang="fa" dir="rtl">');
    expect(course).toContain("<title>کالی لینوکس و امنیت دفاعی | فراسو</title>");
    expect((course.match(/title:"فصل/g) ?? []).length).toBe(8);
    expect((course.match(/id:"\\d+-\\d+"/g) ?? []).length).toBe(43);
    expect(course).not.toContain("MR_SIAVASH_AI/kali-linux.html");
  });

  it("keeps the terminal simulator local-only and output-safe", async () => {
    const course = await read("../../public/kali-linux.html");
    expect(course).toContain("fraso_www_kali_course_progress_v1");
    expect(course).toContain("o.textContent = res.out");
    expect(course).not.toMatch(/o\\.innerHTML\\s*=\\s*res\\.out/);
    expect(course).toContain("127.0.0.1");
    expect(course).toContain("هیچ ترافیک شبکه‌ای ارسال نمی‌شود");
    expect(course).not.toMatch(/^\\s*(?:msfvenom|meterpreter|hydra|aircrack-ng|airodump-ng)\\s+/im);
    expect(course).not.toMatch(/--os-shell|--file-read|rm -rf|shred -u|wipe -rf/i);
    expect(course).not.toMatch(/new Function\\s*\\(|\\beval\\s*\\(/);
  });

  it("links the course from both the home page and the academy", async () => {
    const [home, academy] = await Promise.all([
      read("./home.tsx"),
      read("./academy.tsx"),
    ]);
    expect(home).toContain('href="/kali-linux.html"');
    expect(academy).toContain('href="/kali-linux.html"');
    expect(home).toContain("۸ فصل · ۴۳ درس");
    expect(academy).toContain("۸ فصل · ۴۳ درس");
  });
});
