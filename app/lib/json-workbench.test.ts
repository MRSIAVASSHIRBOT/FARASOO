import { describe, expect, it } from "vitest";
import { inspectJsonInput, MAX_JSON_INPUT_BYTES, serializeJsonValue } from "./json-workbench";

function errorCode(input: string): string | null {
  const result = inspectJsonInput(input);
  return result.ok ? null : result.code;
}

describe("local JSON workbench", () => {
  it("parses valid JSON and measures values and depth", () => {
    const result = inspectJsonInput('{"name":"FARASOO","active":true,"items":[1,2]}');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.nodes).toBe(6);
      expect(result.depth).toBe(2);
    }
  });
  it("rejects empty, malformed and oversized input before parsing", () => {
    expect(errorCode(" ")).toBe("empty_input");
    expect(errorCode("{bad json")).toBe("invalid_json");
    expect(errorCode(" ".repeat(MAX_JSON_INPUT_BYTES + 1))).toBe("input_too_large");
  });
  it("enforces depth and node limits", () => {
    const deep = "[".repeat(65) + "0" + "]".repeat(65);
    expect(errorCode(deep)).toBe("too_deep");
    expect(errorCode(JSON.stringify(Array(10_000).fill(0)))).toBe("too_many_nodes");
  });
  it("formats and compacts without storing the input", () => {
    const parsed = inspectJsonInput('{"a":1,"b":[true,false]}');
    if (!parsed.ok) throw new Error("Expected valid JSON input");
    expect(serializeJsonValue(parsed.value, "pretty").text).toContain("\n");
    expect(serializeJsonValue(parsed.value, "compact").text).toBe('{"a":1,"b":[true,false]}');
  });
});
