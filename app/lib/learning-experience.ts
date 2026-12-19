export type LearningTrack = "software" | "ai" | "systems";

export type LearningChoiceOption = {
  id: string;
  label: string;
};

export type LearningChoiceActivity = {
  id: string;
  kind: "single-choice";
  prompt: string;
  options: LearningChoiceOption[];
  correctOptionId: string;
  correctFeedback: string;
  incorrectFeedback: string;
  explanation: string;
};

export type LearningActivity = LearningChoiceActivity;

export type LearningScene = {
  id: string;
  title: string;
  caption: string;
  explanation: string;
  duration: number;
  activity?: LearningActivity;
};

export type LearningChapter<TScene extends LearningScene = LearningScene> = {
  id: string;
  title: string;
  scenes: TScene[];
};

export type LearningExperience<TScene extends LearningScene = LearningScene> = {
  id: string;
  title: string;
  track: LearningTrack;
  chapters: LearningChapter<TScene>[];
};

export type TimedLearningScene<TScene extends LearningScene = LearningScene> = {
  chapter: LearningChapter<TScene>;
  scene: TScene;
  start: number;
  end: number;
};

export function getLearningExperienceTotalDuration<TScene extends LearningScene>(
  experience: LearningExperience<TScene>,
): number {
  return experience.chapters.reduce(
    (chapterTotal, chapter) => chapterTotal + chapter.scenes.reduce(
      (sceneTotal, scene) => sceneTotal + scene.duration,
      0,
    ),
    0,
  );
}

export function getLearningSceneAtTime<TScene extends LearningScene>(
  experience: LearningExperience<TScene>,
  seconds: number,
): TimedLearningScene<TScene> {
  const chapters = experience.chapters;
  const lastChapter = chapters[chapters.length - 1];
  const lastScene = lastChapter?.scenes[lastChapter.scenes.length - 1];

  if (!lastChapter || !lastScene) {
    throw new Error("A learning experience must contain at least one scene.");
  }

  const safeTime = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  let start = 0;

  for (const chapter of chapters) {
    for (const scene of chapter.scenes) {
      const end = start + scene.duration;
      if (safeTime < end) return { chapter, scene, start, end };
      start = end;
    }
  }

  return {
    chapter: lastChapter,
    scene: lastScene,
    start: Math.max(0, getLearningExperienceTotalDuration(experience) - lastScene.duration),
    end: getLearningExperienceTotalDuration(experience),
  };
}

export function evaluateLearningChoice(
  activity: LearningChoiceActivity,
  selectedOptionId: string,
): { correct: boolean; feedback: string; explanation: string } | null {
  const selectedOption = activity.options.find((option) => option.id === selectedOptionId);
  if (!selectedOption) return null;

  const correct = selectedOption.id === activity.correctOptionId;
  return {
    correct,
    feedback: correct ? activity.correctFeedback : activity.incorrectFeedback,
    explanation: activity.explanation,
  };
}
