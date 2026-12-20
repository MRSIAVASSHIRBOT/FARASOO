import { memo, useState } from "react";
import { evaluateLearningChoice } from "../lib/learning-experience";
import type { LearningChoiceActivity } from "../lib/learning-experience";

type InteractiveLearningActivityProps = {
  activity: LearningChoiceActivity;
};

// The Python class clock updates its parent ten times per second. The activity
// owns independent input state, so skip those parent-driven re-renders while
// its static activity definition remains unchanged.
export const InteractiveLearningActivity = memo(function InteractiveLearningActivity({
  activity,
}: InteractiveLearningActivityProps) {
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const result = submitted ? evaluateLearningChoice(activity, selectedOptionId) : null;

  return (
    <section className="learning-activity" aria-labelledby={activity.id + "-prompt"}>
      <div className="learning-activity-heading">
        <span className="learning-activity-kicker">ACTIVE RECALL / CHECKPOINT</span>
        <span className="learning-activity-type">تمرین کوتاه</span>
      </div>
      <fieldset className="learning-activity-fieldset" disabled={submitted}>
        <legend id={activity.id + "-prompt"}>{activity.prompt}</legend>
        <div className="learning-activity-options">
          {activity.options.map((option) => (
            <label className="learning-activity-option" key={option.id}>
              <input
                type="radio"
                name={activity.id}
                value={option.id}
                checked={selectedOptionId === option.id}
                onChange={() => setSelectedOptionId(option.id)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="learning-activity-actions">
        {!submitted ? (
          <button
            className="learning-activity-submit"
            type="button"
            disabled={!selectedOptionId}
            onClick={() => setSubmitted(true)}
          >
            بررسی پاسخ
          </button>
        ) : (
          <button
            className="learning-activity-retry"
            type="button"
            onClick={() => {
              setSelectedOptionId("");
              setSubmitted(false);
            }}
          >
            تلاش دوباره
          </button>
        )}
      </div>
      {result && (
        <div
          className={"learning-activity-feedback " + (result.correct ? "is-correct" : "is-incorrect")}
          role="status"
          aria-live="polite"
        >
          <strong>{result.feedback}</strong>
          <p>{result.explanation}</p>
        </div>
      )}
    </section>
  );
});
