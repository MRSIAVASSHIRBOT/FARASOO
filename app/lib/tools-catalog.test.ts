import { describe, expect, it } from "vitest";
import { filterTools, toolCatalogue } from "./tools-catalog";

describe("native tools catalogue", () => {
  it("contains only internal native links", () => {
    for (const tool of toolCatalogue) {
      expect(tool.href.startsWith("/")).toBe(true);
      expect(tool.href.startsWith("/mr-siavash-ai/")).toBe(false);
      expect(tool.href.startsWith("http")).toBe(false);
    }
  });
  it("filters by category and normalized Persian search", () => {
    expect(filterTools("","developer").map((tool)=>tool.id)).toEqual(["json","subtitle-studio","lab"]);
    expect(filterTools("JSON","developer").map((tool)=>tool.id)).toEqual(["json"]);
    expect(filterTools("  پایتون ","learning").map((tool)=>tool.id)).toEqual(["academy","learn"]);\n    expect(filterTools("مرکز محتوا","learning").map((tool)=>tool.id)).toEqual(["content"]);\n    expect(filterTools("نمونه‌کار","workspace").map((tool)=>tool.id)).toEqual(["studio"]);\n    expect(filterTools("UAI","ai").map((tool)=>tool.id)).toEqual(["agent"]);
  });
  it("returns an empty result for a missing tool", () => {
    expect(filterTools("not-a-tool")).toEqual([]);
  });
});
