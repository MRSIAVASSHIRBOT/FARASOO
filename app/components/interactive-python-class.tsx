import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { InteractiveLearningActivity } from "./interactive-learning-activity";
import {
  getPythonSceneAtTime,
  pythonClassChapters,
  pythonClassTotalDuration,
} from "../lib/python-class";

function formatTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
}

const speeds = [1, 1.25, 1.5, 2];

export function InteractivePythonClass() {
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setCurrentTime((value) => {
        const next = Math.min(pythonClassTotalDuration, value + 0.1 * speeds[speedIndex]);
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing, speedIndex]);

  useEffect(() => {
    if (currentTime >= pythonClassTotalDuration) setPlaying(false);
  }, [currentTime]);

  const active = useMemo(() => getPythonSceneAtTime(currentTime), [currentTime]);

  useEffect(() => {
    if (active.scene.activity) setPlaying(false);
  }, [active.scene.id]);
  const sceneProgress = Math.min(1, Math.max(0, (currentTime - active.start) / active.scene.duration));
  const typedLength = Math.floor(active.scene.code.length * sceneProgress);
  const visibleCode = active.scene.code.slice(0, typedLength);
  const outputCount = Math.ceil(active.scene.output.length * Math.max(0, (sceneProgress - 0.58) / 0.42));
  const visibleOutput = active.scene.output.slice(0, outputCount);
  const chapterIndex = pythonClassChapters.findIndex((chapter) => chapter.id === active.chapter.id);
  const sceneIndex = active.chapter.scenes.findIndex((scene) => scene.id === active.scene.id);
  const progressPercent = (currentTime / pythonClassTotalDuration) * 100;

  function seek(seconds: number) {
    setCurrentTime(Math.min(pythonClassTotalDuration, Math.max(0, seconds)));
  }

  const jumpToChapter = useCallback((index: number) => {
    const safeIndex = Math.max(0, Math.min(pythonClassChapters.length - 1, index));
    const offset = pythonClassChapters.slice(0, safeIndex)
      .flatMap((chapter) => chapter.scenes)
      .reduce((total, scene) => total + scene.duration, 0);
    setCurrentTime(offset);
    setPlaying(false);
  }, []);

  // The playback clock updates at 10 fps. Keep static chapter navigation
  // nodes stable between scene ticks; they only need to refresh at chapter
  // boundaries, not for every code-animation frame.
  const chapterRail = useMemo(() => (
    <aside className="python-class-rail" aria-label="فصل‌های کلاس">
      <div className="python-class-rail-heading"><span>نقشهٔ کلاس</span><small>{chapterIndex + 1} از ۶</small></div>
      {pythonClassChapters.map((chapter, index) => (
        <button
          className={"python-class-chapter" + (chapter.id === active.chapter.id ? " is-active" : "")}
          key={chapter.id}
          type="button"
          onClick={() => jumpToChapter(index)}
          aria-current={chapter.id === active.chapter.id ? "step" : undefined}
        >
          <span className="python-class-chapter-number">{String(index + 1).padStart(2, "0")}</span>
          <span className="python-class-chapter-copy"><strong>{chapter.title}</strong><small>{chapter.scenes.length} صحنه</small></span>
        </button>
      ))}
    </aside>
  ), [active.chapter.id, chapterIndex, jumpToChapter]);

  const chapterMarkers = useMemo(() => (
    <div className="python-class-timeline-chapters">
      {pythonClassChapters.map((chapter, index) => (
        <button
          type="button"
          key={chapter.id}
          onClick={() => jumpToChapter(index)}
          aria-label={"رفتن به فصل " + (index + 1)}
        />
      ))}
    </div>
  ), [jumpToChapter]);

  function togglePlayback() {
    if (currentTime >= pythonClassTotalDuration) setCurrentTime(0);
    setPlaying((value) => !value);
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select")) return;
    if (event.code === "Space") {
      event.preventDefault();
      togglePlayback();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      seek(currentTime - 5);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      seek(currentTime + 5);
    }
  }

  async function toggleFullscreen() {
    if (!playerRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (playerRef.current.requestFullscreen) {
      await playerRef.current.requestFullscreen();
    }
  }

  return (
    <section className="python-class-section" aria-labelledby="python-class-title">
      <div className="python-class-intro">
        <span className="eyebrow">FRASO INTERACTIVE CLASS / PYTHON</span>
        <div className="python-class-heading-row">
          <div>
            <h2 id="python-class-title">کلاس تعاملی پایتون</h2>
            <p>مفهوم را ببین، کد را دنبال کن، خروجی نمونه را تحلیل کن و بعد خودت تمرینش کن.</p>
          </div>
          <div className="python-class-meta"><span>۶ فصل</span><span>۲۴ صحنه</span><span>{formatTime(pythonClassTotalDuration)}</span></div>
        </div>
      </div>

      <div className="python-class-layout">
        {chapterRail}

        <div className="python-class-player" ref={playerRef} tabIndex={0} onKeyDown={handleKeys} aria-label="پخش‌کنندهٔ کلاس تعاملی پایتون">
          <div className="python-class-player-top">
            <div><span className="python-class-live-dot" /> کلاس تعاملی <span className="python-class-separator">/</span> {active.chapter.title}</div>
            <span className="python-class-scene-count">صحنهٔ {sceneIndex + 1} از {active.chapter.scenes.length}</span>
          </div>

          <div className="python-class-studio">
            <section className="python-class-code-panel" aria-label="نمایش کد پایتون">
              <div className="python-class-panel-head"><span className="python-class-file-icon">Py</span><strong>main.py</strong><small>نمایش آموزشی</small></div>
              <pre className="python-class-code"><code>{visibleCode}<span className="python-class-caret" aria-hidden="true" /></code></pre>
              <div className="python-class-code-foot"><span>Python 3</span><span>{Math.round(sceneProgress * 100)}٪ صحنه</span></div>
            </section>
            <section className="python-class-terminal-panel" aria-label="خروجی نمونه">
              <div className="python-class-panel-head"><span className="python-class-terminal-icon">›_</span><strong>terminal</strong><small>خروجی نمونه</small></div>
              <div className="python-class-terminal-body">
                <div className="python-class-terminal-prompt">$ python main.py</div>
                {visibleOutput.length > 0 ? visibleOutput.map((line, index) => <div className="python-class-output-line" key={index}>{line}</div>) : <div className="python-class-terminal-wait">{playing ? "در حال نمایش صحنه…" : "برای مشاهدهٔ خروجی، پخش را آغاز کن."}</div>}
                {visibleOutput.length > 0 && visibleOutput.length < active.scene.output.length && <span className="python-class-terminal-caret" />}
              </div>
            </section>
          </div>

          <div className="python-class-caption-area">
            <div className="python-class-caption-label">زیرنویس آموزشی فارسی</div>
            {subtitlesOn ? <p aria-live="polite">{active.scene.caption}</p> : <p className="python-class-caption-muted">زیرنویس خاموش است.</p>}
            <small>{active.scene.explanation}</small>
          </div>

          {active.scene.activity && (
            <InteractiveLearningActivity
              key={active.scene.activity.id}
              activity={active.scene.activity}
            />
          )}

          <div className="python-class-timeline">
            <div className="python-class-time-row"><span>{formatTime(currentTime)}</span><span>{formatTime(pythonClassTotalDuration)}</span></div>
            <input
              aria-label="موقعیت در کلاس"
              type="range"
              min={0}
              max={pythonClassTotalDuration}
              step={0.1}
              value={currentTime}
              onChange={(event) => seek(Number(event.target.value))}
              style={{ "--python-class-progress": progressPercent + "%" } as CSSProperties}
            />
            {chapterMarkers}
          </div>

          <div className="python-class-controls">
            <div className="python-class-control-group">
              <button type="button" className="python-class-play" onClick={togglePlayback} aria-label={playing ? "توقف" : "پخش"}>{playing ? "Ⅱ" : "▶"} <span>{playing ? "توقف" : "شروع کلاس"}</span></button>
              <button type="button" onClick={() => seek(currentTime - 5)} aria-label="پنج ثانیه قبل">−۵ ثانیه</button>
              <button type="button" onClick={() => seek(currentTime + 5)} aria-label="پنج ثانیه بعد">+۵ ثانیه</button>
            </div>
            <div className="python-class-control-group">
              <button type="button" onClick={() => setSpeedIndex((value) => (value + 1) % speeds.length)} aria-label="تغییر سرعت پخش">{speeds[speedIndex]}×</button>
              <button type="button" className={subtitlesOn ? "is-enabled" : ""} onClick={() => setSubtitlesOn((value) => !value)} aria-pressed={subtitlesOn}>زیرنویس</button>
              <button type="button" onClick={() => void toggleFullscreen()}>تمام‌صفحه</button>
            </div>
          </div>
          <div className="python-class-player-hint">میان‌برها: Space برای پخش/توقف · کلیدهای ← و → برای جابه‌جایی ۵ ثانیه‌ای</div>
        </div>
      </div>
      <p className="python-class-disclaimer">این پلیر، نمایش آموزشی زمان‌بندی‌شده است؛ خروجی ترمینال در این نسخه نمونهٔ ازپیش‌تعریف‌شده است و کد را اجرا نمی‌کند. برای اجرای واقعی کد از آزمایشگاه عملی استفاده کن.</p>
    </section>
  );
}
