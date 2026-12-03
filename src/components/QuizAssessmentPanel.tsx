import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import {
  QUIZ_LANDING_COPY,
  QUIZ_TOPICS,
  evaluateQuizPerformance,
  getQuestionsForScope,
  type QuizScope,
  type QuizTopicId,
} from '../dna/quizAssessment';

export type ExplorerTabTarget =
  | 'basePair'
  | 'sugarBackbone'
  | 'polarityReplication'
  | 'groovesForms';

interface QuizAssessmentPanelProps {
  onNavigateExplorerTab?: (tab: ExplorerTabTarget) => void;
}

type QuizStage = 'intro' | 'question' | 'results';

const TOPIC_TO_EXPLORER_TAB: Record<QuizTopicId, ExplorerTabTarget> = {
  'base-pairing': 'basePair',
  'sugar-backbone': 'sugarBackbone',
  'polarity-replication': 'polarityReplication',
  'grooves-recognition': 'groovesForms',
  'helical-forms': 'groovesForms',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizAssessmentPanel({ onNavigateExplorerTab }: QuizAssessmentPanelProps) {
  const [stage, setStage] = useState<QuizStage>('intro');
  const [scope, setScope] = useState<QuizScope>('all');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [reviewMissedOnly, setReviewMissedOnly] = useState<boolean>(false);
  const explanationRef = useRef<HTMLDivElement | null>(null);

  const activeQuestions = useMemo(() => getQuestionsForScope(scope), [scope]);
  const currentQuestion = activeQuestions[currentIndex] ?? activeQuestions[0];
  const hasAnsweredActive =
    currentQuestion !== undefined && typeof answers[currentQuestion.id] === 'number';

  useEffect(() => {
    if (stage === 'question' && hasAnsweredActive && explanationRef.current) {
      explanationRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [stage, currentIndex, hasAnsweredActive]);

  const performance = useMemo(
    () => evaluateQuizPerformance(activeQuestions, answers),
    [activeQuestions, answers],
  );

  const handleStartQuiz = (targetScope: QuizScope) => {
    setScope(targetScope);
    setAnswers({});
    setCurrentIndex(0);
    setReviewMissedOnly(false);
    setStage('question');
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => {
      if (typeof prev[questionId] === 'number') {
        return prev;
      }
      return { ...prev, [questionId]: optionIndex };
    });
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentIndex(0);
    setReviewMissedOnly(false);
    setStage('question');
  };

  const handleBackToOverview = () => {
    setStage('intro');
    setReviewMissedOnly(false);
  };

  const selectedScopeLabel =
    scope === 'all'
      ? 'All Five Topics · 20 Questions'
      : `${QUIZ_TOPICS.find((t) => t.id === scope)?.shortTitle ?? 'Topic'} · 4 Questions`;

  if (stage === 'intro') {
    return (
      <div
        data-testid="quiz-assessment-view"
        className="space-y-3 select-text"
      >
        <div
          data-testid="quiz-landing-hero"
          className="rounded-lg border border-[#253B63] bg-[#071426]/95 p-3 space-y-2 select-text"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-slate-100">
              {QUIZ_LANDING_COPY.title}
            </h3>
            <span className="font-mono text-[10px] tabular-nums text-[#56D9F0] whitespace-nowrap">
              20 Questions
            </span>
          </div>

          <p className="text-[11.5px] leading-relaxed text-slate-200">
            {QUIZ_LANDING_COPY.subtitle}
          </p>

          <p className="text-[11px] leading-relaxed text-slate-300">
            {QUIZ_LANDING_COPY.audienceDescription}
          </p>

          <div className="pt-1 border-t border-[#1E3152]/80 flex items-center gap-1.5 text-[10.5px] font-medium text-[#7CE4F5]">
            <Target className="h-3.5 w-3.5 shrink-0 text-[#56D9F0]" aria-hidden="true" />
            <span>{QUIZ_LANDING_COPY.topicOverviewDescription}</span>
          </div>
        </div>

        {/* Assessment Mode Selection */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-100">Choose Assessment Scope</h4>
            <span className="font-mono text-[10px] text-slate-400">Immediate feedback</span>
          </div>

          <button
            type="button"
            data-testid="quiz-start-full-button"
            onClick={() => handleStartQuiz('all')}
            className="w-full min-h-[44px] sm:min-h-0 rounded-lg border border-[#56D9F0]/60 bg-[#56D9F0]/14 px-3 py-2.5 text-left transition-colors select-none hover:bg-[#56D9F0]/22 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#7CE4F5]">
                Start Full Assessment (All 5 Topics)
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#56D9F0] whitespace-nowrap">
                20 Qs →
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] text-slate-300">
              Complete university-level assessment across all five DNA structure and replication modules.
            </p>
          </button>

          <div className="space-y-1.5" role="group" aria-label="Practice individual quiz topics">
            {QUIZ_TOPICS.map((topic) => (
              <button
                key={topic.id}
                type="button"
                data-testid={`quiz-topic-start-${topic.id}`}
                onClick={() => handleStartQuiz(topic.id)}
                className="w-full min-h-[44px] sm:min-h-0 rounded-lg border border-[#1E3152] bg-[#071426]/85 px-2.5 py-2 text-left transition-colors select-none hover:border-[#2C4773] hover:bg-[#101B30]/80 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-100">
                    {topic.order}. {topic.title}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#56D9F0] whitespace-nowrap">
                    4 Qs
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] leading-snug text-slate-400">
                  {topic.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'results') {
    const displayedQuestions = reviewMissedOnly
      ? activeQuestions.filter((q) => performance.missedQuestionIds.includes(q.id))
      : [];

    const tierAccent =
      performance.tier === 'mastery'
        ? 'text-emerald-300 border-emerald-500/45 bg-emerald-500/10'
        : performance.tier === 'proficient'
          ? 'text-[#7CE4F5] border-[#56D9F0]/45 bg-[#56D9F0]/10'
          : performance.tier === 'developing'
            ? 'text-amber-300 border-amber-400/45 bg-amber-400/10'
            : 'text-rose-300 border-rose-400/45 bg-rose-400/10';

    return (
      <div
        data-testid="quiz-results-view"
        className="space-y-3 select-text"
      >
        <div className="rounded-lg border border-[#253B63] bg-[#071426]/95 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] text-slate-400">{selectedScopeLabel}</div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-100">
                Performance Feedback
              </h3>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div
                data-testid="quiz-final-score"
                className="text-base font-bold text-[#56D9F0]"
              >
                {performance.correctCount}/{performance.totalQuestions}
              </div>
              <div className="text-[11px] text-slate-300">{performance.percentScore}%</div>
            </div>
          </div>

          <div
            data-testid="quiz-performance-tier"
            className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-semibold ${tierAccent}`}
          >
            <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{performance.tierLabel}</span>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-300">
            {performance.feedbackSummary}
          </p>
        </div>

        {/* Topic Breakdown */}
        <div data-testid="quiz-topic-breakdown" className="space-y-1.5">
          <h4 className="text-xs font-semibold text-slate-100">Topic Breakdown</h4>
          {performance.topicBreakdown.map((tb) => (
            <div
              key={tb.topicId}
              className="rounded-lg border border-[#1E3152] bg-[#071426]/85 px-2.5 py-2 space-y-1"
            >
              <div className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="font-medium text-slate-100">{tb.shortTitle}</span>
                <span className="font-mono tabular-nums text-[#56D9F0]">
                  {tb.correct}/{tb.total} · {tb.percent}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101B30]">
                <div
                  className={`h-full transition-all ${
                    tb.percent >= 75
                      ? 'bg-emerald-400'
                      : tb.percent >= 50
                        ? 'bg-[#56D9F0]'
                        : 'bg-amber-400'
                  }`}
                  style={{ width: `${tb.percent}%` }}
                />
              </div>
              {tb.percent < 100 && onNavigateExplorerTab && (
                <button
                  type="button"
                  onClick={() => onNavigateExplorerTab(TOPIC_TO_EXPLORER_TAB[tb.topicId])}
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 py-1.5 sm:py-0 text-[11px] sm:text-[10px] font-medium text-[#7CE4F5] hover:underline select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                >
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  <span>Review in Explorer</span>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Optional Missed Questions Review */}
        {performance.missedQuestionIds.length > 0 && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="quiz-toggle-missed-review"
              onClick={() => setReviewMissedOnly((v) => !v)}
              className="w-full min-h-[44px] sm:min-h-0 rounded-md border border-[#253B63] bg-[#101B30] px-2.5 py-2 sm:py-1.5 text-[11px] font-medium text-slate-200 hover:bg-[#162542] transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              {reviewMissedOnly
                ? 'Hide Missed Questions'
                : `Review Missed Questions (${performance.missedQuestionIds.length})`}
            </button>

            {reviewMissedOnly && (
              <div className="space-y-2">
                {displayedQuestions.map((q) => {
                  const chosen = answers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2.5 text-[11px] space-y-1.5"
                    >
                      <div className="font-mono text-[10px] text-[#56D9F0]">
                        Q{String(q.number).padStart(2, '0')} · {q.topicLabel}
                      </div>
                      <p className="font-medium text-slate-100">{q.prompt}</p>
                      {typeof chosen === 'number' && (
                        <p className="text-rose-300">
                          Your answer: {OPTION_LETTERS[chosen]}. {q.options[chosen]}
                        </p>
                      )}
                      <p className="text-emerald-300">
                        Correct answer: {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                      </p>
                      <p className="text-slate-300 leading-relaxed">{q.explanation}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Action Footer */}
        <div className="grid grid-cols-2 gap-2 pt-1 select-none">
          <button
            type="button"
            data-testid="quiz-retake-button"
            onClick={handleRetake}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-md border border-[#56D9F0]/55 bg-[#56D9F0]/14 px-2.5 py-2 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/22 transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retake</span>
          </button>
          <button
            type="button"
            data-testid="quiz-back-to-topics-button"
            onClick={handleBackToOverview}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-md border border-[#253B63] bg-[#101B30] px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:bg-[#162542] transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <span>All Topics</span>
          </button>
        </div>
      </div>
    );
  }

  // Active question view
  const chosenOption = answers[currentQuestion.id];
  const hasAnsweredCurrent = typeof chosenOption === 'number';
  const isCurrentCorrect = hasAnsweredCurrent && chosenOption === currentQuestion.correctIndex;
  const isLastQuestion = currentIndex >= activeQuestions.length - 1;
  const progressPercent = Math.round(((currentIndex + 1) / activeQuestions.length) * 100);

  return (
    <div
      data-testid="quiz-question-view"
      data-question-id={currentQuestion.id}
      className="space-y-2.5 select-text"
    >
      {/* Question Header + Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] tabular-nums">
          <span className="text-[#56D9F0] font-semibold">
            Question {String(currentIndex + 1).padStart(2, '0')}/
            {String(activeQuestions.length).padStart(2, '0')}
          </span>
          <span className="text-slate-300">
            Score {performance.correctCount}/{performance.answeredCount}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101B30]">
          <div
            className="h-full bg-[#56D9F0] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex items-baseline justify-between gap-2 text-[10.5px]">
          <span className="font-medium text-cyan-300">{currentQuestion.topicLabel}</span>
          <span className="font-mono text-[10px] text-slate-400">
            {currentQuestion.contextTag}
          </span>
        </div>
      </div>

      {/* Question Prompt */}
      <p
        data-testid="quiz-question-prompt"
        className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2.5 text-xs leading-relaxed font-medium text-slate-100 select-text"
      >
        {currentQuestion.prompt}
      </p>

      {/* Options */}
      <div className="space-y-1.5" role="group" aria-label="Answer choices">
        {currentQuestion.options.map((optionText, idx) => {
          const isChosen = chosenOption === idx;
          const isCorrectChoice = idx === currentQuestion.correctIndex;

          let optionStyle =
            'border-[#1E3152] bg-[#071426]/85 text-slate-200 hover:border-[#2C4773] hover:bg-[#101B30]/80';
          if (hasAnsweredCurrent) {
            if (isCorrectChoice) {
              optionStyle = 'border-emerald-500/70 bg-emerald-500/14 text-emerald-100';
            } else if (isChosen) {
              optionStyle = 'border-rose-500/70 bg-rose-500/14 text-rose-100';
            } else {
              optionStyle = 'border-[#1E3152]/70 bg-[#071426]/55 text-slate-400';
            }
          }

          return (
            <button
              key={`${currentQuestion.id}-opt-${idx}`}
              type="button"
              data-testid={`quiz-option-${idx}`}
              disabled={hasAnsweredCurrent}
              onClick={() => handleSelectOption(currentQuestion.id, idx)}
              className={`w-full min-h-[44px] sm:min-h-0 rounded-lg border px-2.5 py-2 text-left text-[11px] leading-snug transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${optionStyle}`}
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0 font-mono text-[10.5px] font-bold text-[#56D9F0]">
                  {OPTION_LETTERS[idx]}.
                </span>
                <span className="flex-1">{optionText}</span>
                {hasAnsweredCurrent && isCorrectChoice && (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Correct</span>
                  </span>
                )}
                {hasAnsweredCurrent && isChosen && !isCorrectChoice && (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold text-rose-300">
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Selected</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Immediate Explanation & Key Insight */}
      {hasAnsweredCurrent && (
        <div
          ref={explanationRef}
          data-testid="quiz-explanation-card"
          aria-live="polite"
          className="rounded-lg border border-[#253B63] bg-[#101B30]/90 p-2.5 text-[11px] leading-relaxed space-y-1.5 select-text"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {isCurrentCorrect ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="text-emerald-300">Correct Answer</span>
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                <span className="text-rose-300">
                  Incorrect — Correct Option is {OPTION_LETTERS[currentQuestion.correctIndex]}
                </span>
              </>
            )}
          </div>

          <p className="text-slate-200">{currentQuestion.explanation}</p>

          <p className="rounded border border-[#1E3152] bg-[#071426]/90 px-2 py-1.5 text-[10.5px] text-amber-200">
            <strong className="font-mono text-[10px] text-[#FCD34D]">Key Learning Point: </strong>
            {currentQuestion.takeaway}
          </p>
        </div>
      )}

      {/* Navigation Controls */}
      <div className="flex items-center justify-between gap-2 pt-1 select-none">
        <button
          type="button"
          onClick={handleBackToOverview}
          className="min-h-[44px] sm:min-h-0 rounded-md border border-[#1E3152] bg-[#071426] px-3 py-2 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-[10.5px] font-medium text-slate-300 hover:text-white hover:border-[#2C4773] transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
        >
          Topics
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="quiz-prev-button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-md border border-[#253B63] bg-[#101B30] px-3 py-2 sm:px-2.5 sm:py-1.5 text-[11px] font-medium text-slate-200 hover:bg-[#162542] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>

          {isLastQuestion ? (
            <button
              type="button"
              data-testid="quiz-finish-button"
              onClick={() => setStage('results')}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-md border border-[#56D9F0]/60 bg-[#56D9F0]/18 px-3 py-2 sm:py-1.5 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/26 transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <span>View Feedback</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="quiz-next-button"
              onClick={() => setCurrentIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-md border border-[#56D9F0]/60 bg-[#56D9F0]/16 px-3 py-2 sm:py-1.5 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/24 transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <span>{hasAnsweredCurrent ? 'Next Question' : 'Skip'}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
