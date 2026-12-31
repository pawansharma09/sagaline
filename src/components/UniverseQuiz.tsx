import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { hexToRgba } from '../lib/format';
import { hasUniverseQuiz, loadUniverseQuiz } from '../lib/loadQuiz';
import type { PersonalityResult, UniverseQuizData } from '../types/quiz';
import type { UniverseMeta } from '../types/universe';

interface UniverseQuizProps {
  universe: UniverseMeta;
}

type QuizMode = 'lore' | 'personality';

const BEST_SCORE_PREFIX = 'sagaline:quiz-best:';

function readBestScore(slug: string): number | null {
  try {
    const raw = window.localStorage.getItem(`${BEST_SCORE_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveBestScore(slug: string, score: number): void {
  try {
    const existing = readBestScore(slug);
    if (existing === null || score > existing) {
      window.localStorage.setItem(`${BEST_SCORE_PREFIX}${slug}`, String(score));
    }
  } catch {
    // Ignore storage access errors.
  }
}

function getLoreRank(score: number, total: number): string {
  const ratio = score / total;
  if (ratio === 1) return 'Grand Archivist';
  if (ratio >= 0.8) return 'Timeline Scholar';
  if (ratio >= 0.6) return 'Seasoned Watcher';
  if (ratio >= 0.4) return 'Rising Fan';
  return 'Fresh Recruit';
}

export function UniverseQuiz({ universe }: UniverseQuizProps) {
  const available = hasUniverseQuiz(universe.slug);
  const [quizData, setQuizData] = useState<UniverseQuizData | null>(null);
  const [loading, setLoading] = useState(available);
  const [mode, setMode] = useState<QuizMode>('lore');

  // Lore exam state
  const [lorePhase, setLorePhase] = useState<'intro' | 'active' | 'done'>('intro');
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(20);
  const [loreAnswers, setLoreAnswers] = useState<(number | null)[]>([]);
  const [bestScore, setBestScore] = useState<number | null>(() =>
    readBestScore(universe.slug)
  );

  // Personality quiz state
  const [pIndex, setPIndex] = useState(0);
  const [pChoices, setPChoices] = useState<string[]>([]);

  useEffect(() => {
    setBestScore(readBestScore(universe.slug));
    setLorePhase('intro');
    setQIndex(0);
    setSelectedOption(null);
    setTimedOut(false);
    setLoreAnswers([]);
    setPIndex(0);
    setPChoices([]);

    if (!available) {
      setQuizData(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    loadUniverseQuiz(universe.slug)
      .then((data) => {
        if (!cancelled) {
          setQuizData(data);
          setTimeLeft(data?.timePerQuestionSeconds ?? 20);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQuizData(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [universe.slug, available]);

  const activeLoreQ = quizData?.loreQuestions[qIndex];
  const answeredCurrent = selectedOption !== null || timedOut;

  // Countdown timer for active lore exam question
  useEffect(() => {
    if (mode !== 'lore' || lorePhase !== 'active' || answeredCurrent || !quizData) {
      return;
    }
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setTimedOut(true);
          setLoreAnswers((answers) => {
            const next = [...answers];
            next[qIndex] = null;
            return next;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [mode, lorePhase, answeredCurrent, qIndex, quizData]);

  const loreScore = useMemo(() => {
    if (!quizData) return 0;
    return quizData.loreQuestions.reduce((acc, q, idx) => {
      return acc + (loreAnswers[idx] === q.correctIndex ? 1 : 0);
    }, 0);
  }, [quizData, loreAnswers]);

  const personalityResult = useMemo<PersonalityResult | null>(() => {
    if (!quizData || pChoices.length < quizData.personalityQuestions.length) {
      return null;
    }
    const counts = new Map<string, number>();
    for (const id of pChoices) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    let winnerId = quizData.personalityResults[0]?.id;
    let best = -1;
    for (const [id, count] of counts.entries()) {
      if (count > best) {
        best = count;
        winnerId = id;
      }
    }
    return quizData.personalityResults.find((r) => r.id === winnerId) ?? null;
  }, [quizData, pChoices]);

  if (!available) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-surface/80 px-6 py-14 text-center animate-fade-up">
        <span
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: hexToRgba(universe.accentColor, 0.14),
            color: universe.accentColor,
          }}
        >
          <Compass className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold text-ink">
          Quiz &amp; Lore Exam Coming Soon
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
          We are crafting timed trivia and a faction match quiz for{' '}
          {universe.name}. In the meantime, try the quizzes on Marvel, DC, or
          Star Wars.
        </p>
      </div>
    );
  }

  if (loading || !quizData) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-2xl bg-surface/70" />
        <div className="h-72 animate-pulse rounded-2xl bg-surface/70" />
      </div>
    );
  }

  const startLoreExam = () => {
    setQIndex(0);
    setSelectedOption(null);
    setTimedOut(false);
    setLoreAnswers([]);
    setTimeLeft(quizData.timePerQuestionSeconds);
    setLorePhase('active');
  };

  const handleSelectLoreOption = (optionIndex: number) => {
    if (answeredCurrent) return;
    setSelectedOption(optionIndex);
    setLoreAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = optionIndex;
      return next;
    });
  };

  const handleNextLore = () => {
    if (qIndex + 1 >= quizData.loreQuestions.length) {
      saveBestScore(universe.slug, loreScore);
      setBestScore((prev) =>
        prev === null || loreScore > prev ? loreScore : prev
      );
      setLorePhase('done');
    } else {
      setQIndex((prev) => prev + 1);
      setSelectedOption(null);
      setTimedOut(false);
      setTimeLeft(quizData.timePerQuestionSeconds);
    }
  };

  const handleSelectPersonality = (resultId: string) => {
    setPChoices((prev) => [...prev, resultId]);
    setPIndex((prev) => prev + 1);
  };

  const resetPersonality = () => {
    setPIndex(0);
    setPChoices([]);
  };

  const timerPct = Math.max(
    0,
    Math.min(100, (timeLeft / quizData.timePerQuestionSeconds) * 100)
  );

  return (
    <section className="space-y-5 animate-fade-up" aria-label="Universe quiz and lore exam">
      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Quiz mode"
          className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-full border border-white/10 bg-surface p-1"
        >
          <button
            type="button"
            onClick={() => setMode('lore')}
            aria-pressed={mode === 'lore'}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'lore'
                ? 'bg-[#F4F6FA] text-[#08090C] shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Timed Lore Exam</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('personality')}
            aria-pressed={mode === 'personality'}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'personality'
                ? 'bg-[#F4F6FA] text-[#08090C] shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Faction Match</span>
          </button>
        </div>

        {mode === 'lore' && bestScore !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-ink-secondary">
            <Award className="h-3.5 w-3.5 text-amber-300" />
            <span className="tabular-nums">
              Best score: {bestScore}/{quizData.loreQuestions.length}
            </span>
          </span>
        )}
      </div>

      {mode === 'lore' ? (
        lorePhase === 'intro' ? (
          <div className="rounded-2xl border border-white/[0.08] bg-surface p-6 sm:p-8">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                color: universe.accentColor,
                backgroundColor: hexToRgba(universe.accentColor, 0.14),
              }}
            >
              <Clock className="h-3.5 w-3.5" />
              {quizData.loreQuestions.length} questions ·{' '}
              {quizData.timePerQuestionSeconds}s per question
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold text-ink">
              {quizData.loreTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
              {quizData.loreSubtitle}
            </p>
            <button
              type="button"
              onClick={startLoreExam}
              className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-obsidian transition-transform hover:scale-[1.02] sm:w-auto"
              style={{ backgroundColor: universe.accentColor }}
            >
              <span>Start Lore Exam</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : lorePhase === 'active' && activeLoreQ ? (
          <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-surface">
            {/* Timer progress bar */}
            <div className="h-1.5 w-full bg-white/[0.06]">
              <div
                className="h-full transition-all duration-1000 ease-linear"
                style={{
                  width: `${timerPct}%`,
                  backgroundColor:
                    timeLeft <= 5 && !answeredCurrent
                      ? '#F43F5E'
                      : universe.accentColor,
                }}
              />
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold tabular-nums text-ink">
                    Question {qIndex + 1} of {quizData.loreQuestions.length}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 capitalize text-ink-secondary">
                    {activeLoreQ.difficulty}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display font-bold tabular-nums ${
                    timeLeft <= 5 && !answeredCurrent
                      ? 'bg-rose-500/20 text-rose-200'
                      : 'bg-white/[0.06] text-ink'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {timeLeft}s
                </span>
              </div>

              <h3 className="mt-5 font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
                {activeLoreQ.question}
              </h3>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {activeLoreQ.options.map((option, idx) => {
                  const isCorrect = idx === activeLoreQ.correctIndex;
                  const isSelected = idx === selectedOption;
                  let styleClasses =
                    'border-white/[0.1] bg-obsidian/45 text-ink hover:border-white/25 hover:bg-white/[0.06]';

                  if (answeredCurrent) {
                    if (isCorrect) {
                      styleClasses =
                        'border-emerald-400/60 bg-emerald-400/15 text-emerald-100';
                    } else if (isSelected && !isCorrect) {
                      styleClasses =
                        'border-rose-400/60 bg-rose-400/15 text-rose-100';
                    } else {
                      styleClasses =
                        'border-white/[0.06] bg-obsidian/30 text-ink-muted';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answeredCurrent}
                      onClick={() => handleSelectLoreOption(idx)}
                      className={`flex min-h-[52px] items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm font-medium transition-colors ${styleClasses}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[0.07] font-display text-xs font-bold">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{option}</span>
                      </span>
                      {answeredCurrent && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {answeredCurrent && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {answeredCurrent && (
                <div className="mt-5 flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-obsidian/[0.55] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        selectedOption === activeLoreQ.correctIndex
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {timedOut
                        ? 'Time ran out'
                        : selectedOption === activeLoreQ.correctIndex
                          ? 'Correct!'
                          : 'Not quite'}
                    </p>
                    <p className="mt-1 text-sm text-ink-secondary">
                      {activeLoreQ.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextLore}
                    className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-obsidian transition-opacity hover:opacity-90 sm:w-auto"
                  >
                    <span>
                      {qIndex + 1 >= quizData.loreQuestions.length
                        ? 'See Results'
                        : 'Next Question'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/[0.1] bg-surface p-6 text-center sm:p-8">
              <span
                className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full font-display text-3xl font-extrabold tabular-nums"
                style={{
                  color: universe.accentColor,
                  backgroundColor: hexToRgba(universe.accentColor, 0.14),
                  border: `2px solid ${hexToRgba(universe.accentColor, 0.45)}`,
                }}
              >
                {loreScore}/{quizData.loreQuestions.length}
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold text-ink">
                {getLoreRank(loreScore, quizData.loreQuestions.length)}
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                You answered {loreScore} of {quizData.loreQuestions.length}{' '}
                correctly on the {universe.name} exam.
              </p>
              <button
                type="button"
                onClick={startLoreExam}
                className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-obsidian sm:w-auto"
                style={{ backgroundColor: universe.accentColor }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retake Exam</span>
              </button>
            </div>

            {/* Answer breakdown */}
            <div className="rounded-2xl border border-white/[0.08] bg-surface/80 p-5">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-ink-secondary">
                Answer Breakdown
              </h3>
              <ul className="mt-3 divide-y divide-white/[0.06]">
                {quizData.loreQuestions.map((q, idx) => {
                  const correct = loreAnswers[idx] === q.correctIndex;
                  return (
                    <li key={q.id} className="flex items-start gap-3 py-3 text-sm">
                      {correct ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <div>
                        <p className="font-medium text-ink">{q.question}</p>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          Answer:{' '}
                          <span className="font-medium text-ink">
                            {q.options[q.correctIndex]}
                          </span>{' '}
                          — {q.explanation}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )
      ) : personalityResult ? (
        <div
          className="rounded-2xl border p-6 sm:p-8"
          style={{
            borderColor: hexToRgba(universe.accentColor, 0.35),
            background: `linear-gradient(135deg, ${hexToRgba(universe.accentColor, 0.14)}, #101218 65%)`,
          }}
        >
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
            Your Match
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            {personalityResult.title}
          </h2>
          <p
            className="mt-1 text-sm font-medium"
            style={{ color: universe.accentColor }}
          >
            {personalityResult.subtitle}
          </p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            {personalityResult.description}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {personalityResult.traits.map((trait) => (
              <span
                key={trait}
                className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-ink"
              >
                {trait}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={resetPersonality}
            className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-white/[0.12] sm:w-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Take Again</span>
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.08] bg-surface p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span className="font-semibold text-ink-secondary">
              {quizData.personalityTitle}
            </span>
            <span className="tabular-nums">
              {pIndex + 1} / {quizData.personalityQuestions.length}
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${((pIndex + 1) / quizData.personalityQuestions.length) * 100}%`,
                backgroundColor: universe.accentColor,
              }}
            />
          </div>

          <h3 className="mt-5 font-display text-xl font-bold text-ink sm:text-2xl">
            {quizData.personalityQuestions[pIndex].prompt}
          </h3>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {quizData.personalityQuestions[pIndex].options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectPersonality(opt.resultId)}
                className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-obsidian/45 p-4 text-left text-sm font-medium text-ink transition-colors hover:border-white/30 hover:bg-white/[0.06]"
              >
                <span>{opt.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
