import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const htmlCourse = readFileSync(
  new URL("../../public/courses/html-course.html.txt", import.meta.url),
  "utf8",
);
const cssCourse = readFileSync(
  new URL("../../public/courses/css-course.html.txt", import.meta.url),
  "utf8",
);

function sceneCounts(markup: string): number[] {
  const chapters = [...markup.matchAll(/\{id:(\d+),title:'([^']+)'[^]*?scenes:\[([\s\S]*?)\]\}/g)];
  return chapters.map((chapter) => (chapter[3].match(/\{at:/g) ?? []).length);
}

describe("standalone course content counts", () => {
  it("keeps the HTML course listing and player aligned at 93 scenes", () => {
    const counts = sceneCounts(htmlCourse);
    expect(counts).toHaveLength(6);
    expect(counts).toEqual([16, 16, 16, 15, 16, 14]);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(93);
    expect(htmlCourse).toContain("۶ فصل، ۹۳ صحنه");
    expect(htmlCourse).toContain("شش فصل، ۹۳ صحنه");
    expect(htmlCourse).not.toContain("۹۶ صحنه");
  });

  it("keeps the CSS course listing and player aligned at 48 scenes", () => {
    const counts = sceneCounts(cssCourse);
    expect(counts).toHaveLength(6);
    expect(counts).toEqual([8, 8, 8, 8, 7, 9]);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(48);
  });
});
