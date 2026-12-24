import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LegacyAcademyCourseView } from "./legacy-academy-course";
import { getLegacyAcademyCourse } from "../lib/legacy-academy-courses";
import { LEGACY_ACADEMY_PROGRESS_KEY } from "../lib/legacy-academy-state";

function course() {
  const value = getLegacyAcademyCourse("javascript");
  if (!value) throw new Error("Missing JavaScript course fixture");
  return value;
}

describe("legacy Academy native course view", () => {
  it("renders all five lesson guides and the safe code examples", async () => {
    render(<LegacyAcademyCourseView course={course()} />);
    expect(screen.getByText("JavaScript از مقدماتی تا کاربردی")).toBeTruthy();
    expect(screen.getByText("DOM و رویدادها")).toBeTruthy();
    expect(screen.getByText(/document\.createElement/)).toBeFalsy();
    expect(screen.getAllByText("مفاهیم اصلی")).toHaveLength(5);
    expect(screen.getAllByRole("checkbox")).toHaveLength(5);
  });

  it("restores and writes progress using the exact legacy storage key", async () => {
    window.localStorage.setItem(LEGACY_ACADEMY_PROGRESS_KEY, JSON.stringify({
      javascript: [0, 1],
      _meta: { lastCourse: "javascript", lastLesson: 1, updatedAt: "2026-12-22T00:00:00.000Z" },
    }));
    render(<LegacyAcademyCourseView course={course()} />);
    await waitFor(() => expect(screen.getAllByRole("checkbox")[0]).toBeChecked());
    fireEvent.click(screen.getAllByRole("checkbox")[2]);
    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(LEGACY_ACADEMY_PROGRESS_KEY) ?? "{}");
      expect(saved.javascript).toEqual([0, 1, 2]);
      expect(saved._meta.lastCourse).toBe("javascript");
    });
  });
});
