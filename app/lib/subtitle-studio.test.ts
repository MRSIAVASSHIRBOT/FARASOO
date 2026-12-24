import { describe, expect, it } from "vitest";
import {
  MAX_SUBTITLE_FILE_BYTES,
  parseSubtitles,
  serializeSrt,
  serializeVtt,
  shiftCueTimings,
  validateCues,
} from "./subtitle-studio-core.mjs";

describe("native subtitle studio core", () => {
  it("imports SRT with BOM, CRLF and Persian text", () => {
    const source = "\uFEFF1\r\n00:00:01,000 --> 00:00:02,500\r\nسلام دنیا\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nخط دوم";
    const cues = parseSubtitles(source, "srt");
    expect(cues).toHaveLength(2);
    expect([cues[0].start, cues[0].end, cues[0].text]).toEqual([1, 2.5, "سلام دنیا"]);
  });

  it("imports WebVTT identifiers, settings and minute-only timestamps", () => {
    const source = "WEBVTT\n\nintro\n00:01.250 --> 00:03.000 align:start\nWelcome\n";
    const cues = parseSubtitles(source, "vtt");
    expect(cues[0]).toMatchObject({
      start: 1.25, end: 3, text: "Welcome",
      vttIdentifier: "intro", vttSettings: ["align:start"],
    });
  });

  it("round-trips SRT and WebVTT exports", () => {
    const cues = [
      { id: "a", start: 0.125, end: 1.875, text: "یک\nدو" },
      { id: "b", start: 2, end: 4.25, text: "Three" },
    ];
    expect(parseSubtitles(serializeSrt(cues), "srt").map(({start,end,text}) => [start,end,text]))
      .toEqual(cues.map(({start,end,text}) => [start,end,text]));
    expect(parseSubtitles(serializeVtt(cues), "vtt").map(({start,end,text}) => [start,end,text]))
      .toEqual(cues.map(({start,end,text}) => [start,end,text]));
  });

  it("rejects malformed, empty and reversed cues", () => {
    expect(() => parseSubtitles("1\n00:00:02,000 --> 00:00:01,000\nمتن", "srt")).toThrow(/بعد از زمان شروع/);
    expect(() => parseSubtitles("1\n00:00:01,000 --> 00:00:02,000\n", "srt")).toThrow(/متن خالی/);
    expect(() => parseSubtitles("WEBVTT\n\n00:61.000 --> 00:62.000\ntext", "vtt")).toThrow(/خارج از محدوده/);
    expect(() => parseSubtitles("00:00:01,000 --> 00:00:02,000\ntext", "vtt")).toThrow(/سرآیند WEBVTT/);
  });

  it("bounds imports by bytes and cue count", () => {
    expect(() => parseSubtitles("x".repeat(MAX_SUBTITLE_FILE_BYTES + 1), "srt")).toThrow(/۲ مگابایت/);
    const tooMany = Array.from({length: 1001}, (_, index) =>
      String(index + 1) + "\n00:00:01,000 --> 00:00:02,000\ntext"
    ).join("\n\n");
    expect(() => parseSubtitles(tooMany, "srt")).toThrow(/۱۰۰۰/);
  });

  it("reports quality warnings without turning them into structural errors", () => {
    const report = validateCues([
      { id: "first", start: 0, end: 2, text: "A".repeat(50) },
      { id: "second", start: 1.5, end: 4, text: "B".repeat(80) },
    ], {videoDurationSeconds: 3});
    const codes = report.warnings.map(issue => issue.code);
    expect(report.valid).toBe(true);
    for (const code of ["overlap","reading_speed","long_line","beyond_video"]) expect(codes).toContain(code);
  });

  it("blocks export when structural validation fails", () => {
    const cues = [{id:"bad",start:2,end:1,text:""}];
    expect(validateCues(cues).valid).toBe(false);
    expect(() => serializeSrt(cues)).toThrow(/خطاهای ساختاری/);
    expect(() => serializeVtt(cues)).toThrow(/خطاهای ساختاری/);
  });

  it("shifts every cue atomically without mutating source records", () => {
    const cues = [
      {id:"first",start:0.125,end:1.875,text:"one"},
      {id:"second",start:2,end:4.25,text:"two"},
    ];
    const shifted = shiftCueTimings(cues,0.375);
    expect(shifted.map(cue => [cue.id,cue.start,cue.end])).toEqual([
      ["first",0.5,2.25],["second",2.375,4.625],
    ]);
    expect(cues[0].start).toBe(0.125);
    expect(cues[1].end).toBe(4.25);
  });

  it("refuses a negative start and invalid offsets without partial mutation", () => {
    const cues = [{id:"first",start:1,end:2,text:"one"},{id:"second",start:0.1,end:1,text:"two"}];
    expect(() => shiftCueTimings(cues,-0.2)).toThrow(/قبل از زمان صفر/);
    expect(cues.map(cue => [cue.start,cue.end])).toEqual([[1,2],[0.1,1]]);
    for (const offset of [Number.NaN,Number.POSITIVE_INFINITY,-86400.001,86400.001]) {
      expect(() => shiftCueTimings(cues,offset)).toThrow();
    }
  });

  it("preserves safe WebVTT identifiers/settings and replaces duplicates", () => {
    const cues = [
      {id:"one",start:0,end:1,text:"First",vttIdentifier:"chapter-1",vttSettings:["align:evil","position:101%","size:80%"]},
      {id:"two",start:1,end:2,text:"Second",vttIdentifier:"chapter-1",vttSettings:["align:center"]},
    ];
    const output = serializeVtt(cues);
    expect(output).toContain("chapter-1\n");
    expect(output).toContain("cue-2\n");
    expect(output).not.toMatch(/align:evil|position:101%/);
    expect(parseSubtitles(output,"vtt").map(cue => cue.vttIdentifier)).toEqual(["chapter-1","cue-2"]);
  });
});
