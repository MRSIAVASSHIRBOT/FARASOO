export const MAX_SUBTITLE_FILE_BYTES: number;
export const MAX_SUBTITLE_CUES: number;
export const MAX_CUE_TEXT_CHARS: number;

export type SubtitleCue = {
  id: string;
  start: number;
  end: number;
  text: string;
  vttIdentifier?: string;
  vttSettings?: string[];
};

export type SubtitleIssue = {
  code: string;
  cueId: string;
  message: string;
};

export type SubtitleValidationReport = {
  errors: SubtitleIssue[];
  warnings: SubtitleIssue[];
  cueCount: number;
  valid: boolean;
};

export function parseSubtitles(source: string, format?: "srt" | "vtt"): SubtitleCue[];
export function validateCues(
  cues: readonly SubtitleCue[],
  options?: { videoDurationSeconds?: number | null },
): SubtitleValidationReport;
export function serializeSrt(cues: readonly SubtitleCue[]): string;
export function serializeVtt(cues: readonly SubtitleCue[]): string;
export function shiftCueTimings(cues: readonly SubtitleCue[], offsetSeconds: number): SubtitleCue[];
