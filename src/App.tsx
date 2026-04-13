import { useState, useEffect, useCallback } from "react";
import { questions, sections } from "./data/questions";
import type { Question } from "./data/questions";

// ─── Types ────────────────────────────────────────────────────────────────────
type Screen = "home" | "quiz" | "results";
type Answers = Record<number, string>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function getSectionBg(color: string) {
  const map: Record<string, string> = {
    blue: "from-blue-900/60 to-blue-800/30 border-blue-700/50",
    green: "from-emerald-900/60 to-emerald-800/30 border-emerald-700/50",
    yellow: "from-yellow-900/60 to-yellow-800/30 border-yellow-700/50",
    red: "from-rose-900/60 to-rose-800/30 border-rose-700/50",
    purple: "from-violet-900/60 to-violet-800/30 border-violet-700/50",
  };
  return map[color] ?? map.purple;
}

function getSectionBadge(color: string) {
  const map: Record<string, string> = {
    blue: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    green: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    yellow: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
    red: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    purple: "bg-violet-500/20 text-violet-300 border-violet-500/40",
  };
  return map[color] ?? map.purple;
}

function getSectionAccent(color: string) {
  const map: Record<string, string> = {
    blue: "text-blue-400",
    green: "text-emerald-400",
    yellow: "text-yellow-400",
    red: "text-rose-400",
    purple: "text-violet-400",
  };
  return map[color] ?? map.purple;
}

function getGrade(pct: number): { label: string; color: string; emoji: string } {
  if (pct >= 90) return { label: "Outstanding", color: "text-emerald-400", emoji: "🏆" };
  if (pct >= 75) return { label: "Excellent", color: "text-green-400", emoji: "🌟" };
  if (pct >= 60) return { label: "Good", color: "text-yellow-400", emoji: "👍" };
  if (pct >= 40) return { label: "Average", color: "text-orange-400", emoji: "📚" };
  return { label: "Needs Improvement", color: "text-rose-400", emoji: "💪" };
}

// ─── Sub‑Components ───────────────────────────────────────────────────────────

function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-slate-400 mb-1">
        <span>Question {current} of {total}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function Timer({ seconds }: { seconds: number }) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const isWarning = seconds <= 60;
  return (
    <div className={`flex items-center gap-1.5 text-sm font-mono font-semibold px-3 py-1 rounded-full border ${isWarning ? "text-rose-400 border-rose-500/40 bg-rose-500/10 animate-pulse" : "text-slate-300 border-slate-600 bg-slate-800"}`}>
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
      </svg>
      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
    </div>
  );
}

function OptionButton({
  letter,
  text,
  state,
  onClick,
}: {
  letter: string;
  text: string;
  state: "default" | "selected" | "correct" | "wrong" | "reveal";
  onClick: () => void;
}) {
  const base =
    "w-full flex items-center gap-3 text-left px-4 py-3 rounded-xl border transition-all duration-200 cursor-pointer group";

  const styles = {
    default:
      "bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-700/70 hover:border-slate-500 hover:text-white",
    selected:
      "bg-indigo-600/30 border-indigo-500 text-indigo-200",
    correct:
      "bg-emerald-600/30 border-emerald-500 text-emerald-200",
    wrong:
      "bg-rose-600/30 border-rose-500 text-rose-200",
    reveal:
      "bg-emerald-600/20 border-emerald-600/50 text-emerald-300",
  };

  const circleStyles = {
    default: "bg-slate-700 text-slate-400 group-hover:bg-indigo-600/40 group-hover:text-indigo-300",
    selected: "bg-indigo-600 text-white",
    correct: "bg-emerald-600 text-white",
    wrong: "bg-rose-600 text-white",
    reveal: "bg-emerald-700 text-white",
  };

  return (
    <button className={`${base} ${styles[state]}`} onClick={onClick} disabled={state === "correct" || state === "wrong" || state === "reveal"}>
      <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${circleStyles[state]}`}>
        {letter}
      </span>
      <span className="text-sm leading-snug">{text}</span>
      {state === "correct" && (
        <svg className="ml-auto w-5 h-5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
      {state === "wrong" && (
        <svg className="ml-auto w-5 h-5 text-rose-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      )}
      {state === "reveal" && (
        <svg className="ml-auto w-5 h-5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
    </button>
  );
}

// ─── Home Screen ──────────────────────────────────────────────────────────────
function HomeScreen({ onStart }: { onStart: (ids: number[], sectionName: string) => void }) {
  const [selected, setSelected] = useState(0); // index into sections array

  const handleStart = () => {
    const sec = sections[selected];
    const filtered = questions.filter(
      (q) => q.id >= sec.range[0] && q.id <= sec.range[1]
    );
    onStart(
      filtered.map((q) => q.id),
      sec.name
    );
  };

  return (
    <div className="min-h-screen bg-[#0d1117] flex flex-col items-center justify-center p-6">
      {/* Glow blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-700/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-700/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-900/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-2xl shadow-violet-900/50 mb-5">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight mb-2">
            English MCQ Quiz
          </h1>
          <p className="text-slate-400 text-base">
            SSC‑I Level &nbsp;•&nbsp; 100 Questions &nbsp;•&nbsp; Dark Mode
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Total Questions", value: "100", icon: "📝" },
            { label: "Sections", value: "4", icon: "📚" },
            { label: "Instant Feedback", value: "Yes", icon: "⚡" },
          ].map((s) => (
            <div key={s.label} className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-4 text-center">
              <div className="text-2xl mb-1">{s.icon}</div>
              <div className="text-xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-slate-400 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Section selector */}
        <div className="bg-slate-900/80 border border-slate-700/60 rounded-2xl p-6 mb-6 backdrop-blur-sm">
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">
            Choose a Section
          </h2>
          <div className="space-y-2">
            {sections.map((sec, idx) => {
              const count =
                idx === 0
                  ? 100
                  : sec.range[1] - sec.range[0] + 1;
              const active = selected === idx;
              return (
                <button
                  key={sec.name}
                  onClick={() => setSelected(idx)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all duration-200 ${
                    active
                      ? `bg-gradient-to-r ${getSectionBg(sec.color)} border-opacity-100`
                      : "bg-slate-800/40 border-slate-700/50 hover:bg-slate-700/40 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${active ? "bg-current" : "bg-slate-600"} ${getSectionAccent(sec.color)}`} />
                    <span className={`font-medium text-sm ${active ? "text-white" : "text-slate-300"}`}>
                      {sec.name}
                    </span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${getSectionBadge(sec.color)}`}>
                    {count} Qs
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Start button */}
        <button
          onClick={handleStart}
          className="w-full py-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-lg rounded-2xl shadow-xl shadow-violet-900/40 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          Start Quiz 🚀
        </button>

        <p className="text-center text-slate-600 text-xs mt-4">
          Answers are revealed instantly after each selection
        </p>
      </div>
    </div>
  );
}

// ─── Quiz Screen ──────────────────────────────────────────────────────────────
function QuizScreen({
  questionIds,
  onFinish,
}: {
  questionIds: number[];
  sectionName: string;
  onFinish: (answers: Answers, timeTaken: number) => void;
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [showReview, setShowReview] = useState(false);

  const quizQuestions = questionIds.map((id) => questions.find((q) => q.id === id)!);
  const current: Question = quizQuestions[currentIdx];
  const isLast = currentIdx === quizQuestions.length - 1;
  const answeredCount = Object.keys(answers).length;

  // Timer
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const handleSelect = useCallback(
    (letter: string) => {
      if (revealed) return;
      setSelected(letter);
      setRevealed(true);
      setAnswers((prev) => ({ ...prev, [current.id]: letter }));
    },
    [revealed, current.id]
  );

  const handleNext = () => {
    if (isLast) {
      onFinish(answers, seconds);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelected(null);
      setRevealed(false);
    }
  };

  const handleJump = (idx: number) => {
    setCurrentIdx(idx);
    const qId = quizQuestions[idx].id;
    const existing = answers[qId];
    setSelected(existing ?? null);
    setRevealed(!!existing);
    setShowReview(false);
  };

  const getOptionState = (letter: string) => {
    if (!revealed) return selected === letter ? "selected" : "default";
    if (letter === current.answer) return "correct";
    if (letter === selected && selected !== current.answer) return "wrong";
    return "default";
  };

  return (
    <div className="min-h-screen bg-[#0d1117] flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-[#0d1117]/95 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-4">
          <div className="flex-1">
            <ProgressBar current={answeredCount} total={quizQuestions.length} />
          </div>
          <Timer seconds={seconds} />
          <button
            onClick={() => setShowReview((v) => !v)}
            className="px-3 py-1 text-xs font-medium rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
          >
            {showReview ? "Back" : "Review"}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6">
        {/* Section badge */}
        <div className="flex items-center gap-2 mb-5">
          <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${getSectionBadge(current.sectionColor)}`}>
            {current.section}
          </span>
          <span className="text-xs text-slate-500">Q{current.id} / 100</span>
        </div>

        {/* Review panel overlay */}
        {showReview ? (
          <div className="bg-slate-900/80 border border-slate-700 rounded-2xl p-5 backdrop-blur-sm">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Question Navigator</h3>
            <div className="grid grid-cols-10 gap-1.5">
              {quizQuestions.map((q, idx) => {
                const ans = answers[q.id];
                const isCorrect = ans === q.answer;
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    onClick={() => handleJump(idx)}
                    className={`aspect-square flex items-center justify-center rounded-lg text-xs font-semibold transition-all ${
                      isCurrent
                        ? "ring-2 ring-violet-400 bg-violet-600/30 text-violet-300"
                        : ans
                        ? isCorrect
                          ? "bg-emerald-600/30 text-emerald-400 border border-emerald-600/40"
                          : "bg-rose-600/30 text-rose-400 border border-rose-600/40"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700"
                    }`}
                  >
                    {q.id}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-4 mt-4 text-xs text-slate-400">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-600/30 border border-emerald-600/40 inline-block" /> Correct</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-rose-600/30 border border-rose-600/40 inline-block" /> Wrong</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-800 border border-slate-700 inline-block" /> Unanswered</span>
            </div>
          </div>
        ) : (
          <>
            {/* Question card */}
            <div className={`bg-gradient-to-br ${getSectionBg(current.sectionColor)} border rounded-2xl p-6 mb-5`}>
              <div className="flex items-start gap-3">
                <div className={`flex-shrink-0 w-8 h-8 rounded-lg bg-slate-900/60 flex items-center justify-center text-sm font-bold ${getSectionAccent(current.sectionColor)}`}>
                  {currentIdx + 1}
                </div>
                <p className="text-white font-medium text-base leading-relaxed pt-1">
                  {current.question}
                </p>
              </div>
            </div>

            {/* Options */}
            <div className="space-y-3 mb-6">
              {current.options.map((opt, i) => {
                const letter = OPTION_LETTERS[i];
                return (
                  <OptionButton
                    key={letter}
                    letter={letter}
                    text={opt}
                    state={getOptionState(letter)}
                    onClick={() => handleSelect(letter)}
                  />
                );
              })}
            </div>

            {/* Feedback banner */}
            {revealed && (
              <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border mb-5 text-sm font-medium animate-fade-in ${
                selected === current.answer
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/40 text-rose-300"
              }`}>
                {selected === current.answer ? (
                  <>
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Correct! Well done 🎉
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Incorrect! The correct answer is <strong className="ml-1 text-emerald-400">{current.answer}) {current.options[OPTION_LETTERS.indexOf(current.answer as typeof OPTION_LETTERS[number])]}</strong>
                  </>
                )}
              </div>
            )}

            {/* Next / Finish button */}
            {revealed && (
              <button
                onClick={handleNext}
                className="w-full py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-base rounded-xl shadow-lg shadow-violet-900/30 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]"
              >
                {isLast ? "Finish Quiz 🏁" : "Next Question →"}
              </button>
            )}

            {/* Skip (unanswered) */}
            {!revealed && !isLast && (
              <button
                onClick={() => {
                  setCurrentIdx((i) => i + 1);
                  setSelected(null);
                  setRevealed(false);
                }}
                className="w-full mt-2 py-2 text-sm text-slate-500 hover:text-slate-300 transition-colors"
              >
                Skip this question →
              </button>
            )}
          </>
        )}
      </main>
    </div>
  );
}

// ─── Results Screen ───────────────────────────────────────────────────────────
function ResultsScreen({
  answers,
  timeTaken,
  questionIds,
  sectionName,
  onRestart,
  onHome,
}: {
  answers: Answers;
  timeTaken: number;
  questionIds: number[];
  sectionName: string;
  onRestart: () => void;
  onHome: () => void;
}) {
  const [tab, setTab] = useState<"summary" | "review">("summary");

  const quizQuestions = questionIds.map((id) => questions.find((q) => q.id === id)!);
  const total = quizQuestions.length;
  const correct = quizQuestions.filter((q) => answers[q.id] === q.answer).length;
  const wrong = quizQuestions.filter(
    (q) => answers[q.id] && answers[q.id] !== q.answer
  ).length;
  const skipped = total - correct - wrong;
  const pct = Math.round((correct / total) * 100);
  const grade = getGrade(pct);

  const mins = Math.floor(timeTaken / 60);
  const secs = timeTaken % 60;

  // Section‑wise breakdown
  const sectionStats = sections
    .filter((s) => s.name !== "All Sections")
    .map((sec) => {
      const qs = quizQuestions.filter((q) => q.id >= sec.range[0] && q.id <= sec.range[1]);
      if (qs.length === 0) return null;
      const c = qs.filter((q) => answers[q.id] === q.answer).length;
      return { name: sec.name, color: sec.color, correct: c, total: qs.length };
    })
    .filter(Boolean) as { name: string; color: string; correct: number; total: number }[];

  return (
    <div className="min-h-screen bg-[#0d1117] pb-16">
      {/* Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-72 bg-violet-800/15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-10">
        {/* Score hero */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">{grade.emoji}</div>
          <h1 className="text-3xl font-extrabold text-white mb-1">Quiz Complete!</h1>
          <p className={`text-lg font-semibold ${grade.color}`}>{grade.label}</p>
          <p className="text-slate-500 text-sm mt-1">{sectionName}</p>

          {/* Big score ring */}
          <div className="relative inline-flex items-center justify-center mt-6 mb-4">
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#1e293b" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="url(#scoreGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - pct / 100)}`}
                className="transition-all duration-1000"
              />
              <defs>
                <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute text-center">
              <div className="text-4xl font-extrabold text-white">{pct}%</div>
              <div className="text-xs text-slate-400">{correct}/{total}</div>
            </div>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: "Correct", value: correct, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-700/40" },
            { label: "Wrong", value: wrong, color: "text-rose-400", bg: "bg-rose-500/10 border-rose-700/40" },
            { label: "Skipped", value: skipped, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-700/40" },
            { label: "Time", value: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-700/40" },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl border p-3 text-center ${s.bg}`}>
              <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-slate-400 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-800/60 rounded-xl p-1 mb-5 border border-slate-700/50">
          {(["summary", "review"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg capitalize transition-all ${
                tab === t
                  ? "bg-violet-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t === "summary" ? "📊 Summary" : "📋 Review Answers"}
            </button>
          ))}
        </div>

        {/* Summary tab */}
        {tab === "summary" && (
          <div className="space-y-3">
            {sectionStats.map((sec) => {
              const p = Math.round((sec.correct / sec.total) * 100);
              return (
                <div key={sec.name} className={`bg-gradient-to-r ${getSectionBg(sec.color)} border rounded-xl p-4`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-200">{sec.name}</span>
                    <span className={`text-sm font-bold ${getSectionAccent(sec.color)}`}>
                      {sec.correct}/{sec.total}
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-700/60 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        sec.color === "blue" ? "bg-blue-500" :
                        sec.color === "green" ? "bg-emerald-500" :
                        sec.color === "yellow" ? "bg-yellow-500" : "bg-rose-500"
                      }`}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                  <div className="text-right text-xs text-slate-400 mt-1">{p}%</div>
                </div>
              );
            })}
          </div>
        )}

        {/* Review tab */}
        {tab === "review" && (
          <div className="space-y-4">
            {quizQuestions.map((q, idx) => {
              const userAns = answers[q.id];
              const correct = userAns === q.answer;
              const skipped = !userAns;
              return (
                <div
                  key={q.id}
                  className={`rounded-xl border p-4 ${
                    skipped
                      ? "bg-slate-800/40 border-slate-700"
                      : correct
                      ? "bg-emerald-900/20 border-emerald-700/40"
                      : "bg-rose-900/20 border-rose-700/40"
                  }`}
                >
                  <div className="flex items-start gap-2 mb-3">
                    <span className="text-xs font-bold text-slate-500 mt-0.5 flex-shrink-0">Q{idx + 1}</span>
                    <p className="text-sm text-slate-200 leading-snug">{q.question}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {q.options.map((opt, i) => {
                      const letter = OPTION_LETTERS[i];
                      const isCorrectOpt = letter === q.answer;
                      const isUser = letter === userAns;
                      return (
                        <div
                          key={letter}
                          className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg border ${
                            isCorrectOpt
                              ? "bg-emerald-600/20 border-emerald-600/40 text-emerald-300"
                              : isUser && !isCorrectOpt
                              ? "bg-rose-600/20 border-rose-600/40 text-rose-300"
                              : "bg-slate-800/40 border-slate-700/40 text-slate-400"
                          }`}
                        >
                          <span className={`font-bold ${isCorrectOpt ? "text-emerald-400" : isUser ? "text-rose-400" : "text-slate-500"}`}>
                            {letter}.
                          </span>
                          {opt}
                          {isCorrectOpt && <span className="ml-auto">✓</span>}
                          {isUser && !isCorrectOpt && <span className="ml-auto">✗</span>}
                        </div>
                      );
                    })}
                  </div>
                  {skipped && (
                    <p className="mt-2 text-xs text-yellow-400/80">
                      ⚠ Skipped — Correct: <strong>{q.answer}) {q.options[OPTION_LETTERS.indexOf(q.answer as typeof OPTION_LETTERS[number])]}</strong>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={onHome}
            className="flex-1 py-3 bg-slate-800 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-semibold rounded-xl transition-all"
          >
            🏠 Home
          </button>
          <button
            onClick={onRestart}
            className="flex-1 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-violet-900/30 transition-all"
          >
            🔄 Try Again
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [quizIds, setQuizIds] = useState<number[]>([]);
  const [quizSection, setQuizSection] = useState("All Sections");
  const [finalAnswers, setFinalAnswers] = useState<Answers>({});
  const [finalTime, setFinalTime] = useState(0);

  const handleStart = (ids: number[], section: string) => {
    setQuizIds(ids);
    setQuizSection(section);
    setFinalAnswers({});
    setFinalTime(0);
    setScreen("quiz");
  };

  const handleFinish = (answers: Answers, time: number) => {
    setFinalAnswers(answers);
    setFinalTime(time);
    setScreen("results");
  };

  const handleRestart = () => {
    setFinalAnswers({});
    setFinalTime(0);
    setScreen("quiz");
  };

  const handleHome = () => {
    setScreen("home");
  };

  if (screen === "home") return <HomeScreen onStart={handleStart} />;
  if (screen === "quiz")
    return (
      <QuizScreen
        questionIds={quizIds}
        sectionName={quizSection}
        onFinish={handleFinish}
      />
    );
  return (
    <ResultsScreen
      answers={finalAnswers}
      timeTaken={finalTime}
      questionIds={quizIds}
      sectionName={quizSection}
      onRestart={handleRestart}
      onHome={handleHome}
    />
  );
}
