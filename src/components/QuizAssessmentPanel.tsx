import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import {
  QUIZ_LANDING_COPY,
  QUIZ_TOPICS,
  cancelQuizConfirmation,
  confirmResetQuizAttempt,
  continueQuizAttempt,
  createInitialQuizAttemptState,
  evaluateQuizPerformance,
  finishQuizToResults,
  getQuestionsForScope,
  hasSavedQuizProgress,
  navigateToTopicsPreservingAttempt,
  requestResetQuizAttempt,
  requestStartOrSwitchQuizScope,
  selectQuizOption,
  setQuizQuestionIndex,
  type QuizAttemptState,
  type QuizScope,
  type QuizTopicId,
} from '../dna/quizAssessment';

export type ExplorerTabTarget =
  | 'basePair'
  | 'sugarBackbone'
  | 'polarityReplication'
  | 'groovesForms';

interface QuizAssessmentPanelProps {
  attemptState?: QuizAttemptState;
  onChangeAttemptState?: Dispatch<SetStateAction<QuizAttemptState>>;
  onNavigateExplorerTab?: (tab: ExplorerTabTarget) => void;
}

const TOPIC_TO_EXPLORER_TAB: Record<QuizTopicId, ExplorerTabTarget> = {
  'base-pairing': 'basePair',
  'sugar-backbone': 'sugarBackbone',
  'polarity-replication': 'polarityReplication',
  'grooves-recognition': 'groovesForms',
  'helical-forms': 'groovesForms',
};

const TOPIC_BY_ID = Object.fromEntries(QUIZ_TOPICS.map((t) => [t.id, t])) as Record<
  QuizTopicId,
  (typeof QUIZ_TOPICS)[number]
>;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatScopeLabel(scope: QuizScope | null): string {
  if (!scope || scope === 'all') {
    return 'All Five Topics · 20 Questions';
  }
  const meta = TOPIC_BY_ID[scope];
  return `${meta?.shortTitle ?? 'Topic'} · 4 Questions`;
}

export function QuizAssessmentPanel({
  attemptState: controlledAttemptState,
  onChangeAttemptState,
  onNavigateExplorerTab,
}: QuizAssessmentPanelProps) {
  const [internalAttemptState, setInternalAttemptState] = useState<QuizAttemptState>(() =>
    createInitialQuizAttemptState(),
  );
  const attempt = controlledAttemptState ?? internalAttemptState;
  const updateAttempt = (updater: (prev: QuizAttemptState) => QuizAttemptState) => {
    if (onChangeAttemptState) {
      onChangeAttemptState(updater);
    } else {
      setInternalAttemptState(updater);
    }
  };

  const explanationRef = useRef<HTMLDivElement | null>(null);
  const confirmResetRef = useRef<HTMLDivElement | null>(null);

  const effectiveScope: QuizScope = attempt.activeScope ?? 'all';
  const activeQuestions = useMemo(() => getQuestionsForScope(effectiveScope), [effectiveScope]);
  const safeIndex = Math.max(0, Math.min(Math.max(0, activeQuestions.length - 1), attempt.currentIndex));
  const currentQuestion = activeQuestions[safeIndex] ?? activeQuestions[0];
  const hasAnsweredActive =
    currentQuestion !== undefined && typeof attempt.answers[currentQuestion.id] === 'number';

  useEffect(() => {
    if (attempt.stage === 'question' && hasAnsweredActive && explanationRef.current) {
      explanationRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [attempt.stage, safeIndex, hasAnsweredActive]);

  useEffect(() => {
    if ((attempt.pendingResetConfirm || attempt.pendingScopeSwitch !== null) && confirmResetRef.current) {
      confirmResetRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [attempt.pendingResetConfirm, attempt.pendingScopeSwitch]);

  const performance = useMemo(
    () => evaluateQuizPerformance(activeQuestions, attempt.answers),
    [activeQuestions, attempt.answers],
  );

  const savedProgressExists = hasSavedQuizProgress(attempt);
  const selectedScopeLabel = formatScopeLabel(attempt.activeScope);

  const handleStartOrSwitchScope = (targetScope: QuizScope) => {
    updateAttempt((prev) => requestStartOrSwitchQuizScope(prev, targetScope));
  };

  const handleContinueSaved = () => {
    updateAttempt((prev) => continueQuizAttempt(prev));
  };

  const handleContinueUnanswered = () => {
    const firstSkippedIdx = activeQuestions.findIndex(
      (q) => typeof attempt.answers[q.id] !== 'number',
    );
    const targetIdx = firstSkippedIdx >= 0 ? firstSkippedIdx : 0;
    updateAttempt((prev) => setQuizQuestionIndex(prev, targetIdx, activeQuestions.length));
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    updateAttempt((prev) => selectQuizOption(prev, questionId, optionIndex));
  };

  const handleRequestReset = () => {
    updateAttempt((prev) => requestResetQuizAttempt(prev));
  };

  const handleConfirmReset = () => {
    updateAttempt((prev) => confirmResetQuizAttempt(prev));
  };

  const handleCancelConfirmation = () => {
    updateAttempt((prev) => cancelQuizConfirmation(prev));
  };

  const handleReturnToTopics = () => {
    updateAttempt((prev) => navigateToTopicsPreservingAttempt(prev));
  };

  const handleToggleReview = () => {
    updateAttempt((prev) => ({ ...prev, reviewMissedOnly: !prev.reviewMissedOnly }));
  };

  const renderResetConfirmation = () => {
    if (!attempt.pendingResetConfirm && attempt.pendingScopeSwitch === null) {
      return null;
    }

    const switchingToLabel =
      attempt.pendingScopeSwitch !== null ? formatScopeLabel(attempt.pendingScopeSwitch) : null;

    return (
      <div
        ref={confirmResetRef}
        data-testid="quiz-reset-confirmation"
        role="region"
        aria-live="polite"
        aria-label="Confirm assessment reset"
        className="rounded-lg border border-amber-400/60 bg-amber-500/12 p-3 space-y-2.5 select-text"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-[11px] leading-relaxed">
            <p className="font-semibold text-amber-200">
              {switchingToLabel
                ? `Switch to "${switchingToLabel}" and clear current answers?`
                : 'Reset current assessment and clear saved answers?'}
            </p>
            <p className="text-slate-200">
              You currently have {performance.answeredCount} submitted{' '}
              {performance.answeredCount === 1 ? 'answer' : 'answers'} saved in{' '}
              <span className="font-medium text-white">{selectedScopeLabel}</span>. Starting a new
              attempt will permanently clear those saved responses.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 select-none">
          <button
            type="button"
            data-testid="quiz-cancel-reset-button"
            onClick={handleCancelConfirmation}
            className="min-h-[44px] sm:min-h-0 rounded-md border border-[#253B63] bg-[#071426] px-3 py-2 sm:py-1.5 text-[11px] font-medium text-slate-200 hover:bg-[#101B30] transition-colors focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="quiz-confirm-reset-button"
            onClick={handleConfirmReset}
            className="min-h-[44px] sm:min-h-0 rounded-md border border-rose-400/70 bg-rose-500/20 px-3 py-2 sm:py-1.5 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30 transition-colors focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            {switchingToLabel ? 'Confirm Scope Switch' : 'Confirm Reset'}
          </button>
        </div>
      </div>
    );
  };

  if (attempt.stage === 'intro') {
    return (
      <div data-testid="quiz-assessment-view" className="space-y-3 select-text">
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

        {/* Preserved Progress Resume Banner */}
        {savedProgressExists && (
          <div
            data-testid="quiz-resume-banner"
            className="rounded-lg border border-[#56D9F0]/55 bg-[#0A1E36]/95 p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-mono text-[10px] uppercase tracking-wide text-[#7CE4F5]">
                  {attempt.savedStage === 'results'
                    ? 'Saved Assessment · Results Ready'
                    : 'Saved Progress Preserved'}
                </div>
                <div className="text-xs font-semibold text-slate-100">{selectedScopeLabel}</div>
              </div>
              <span className="font-mono text-[10.5px] tabular-nums text-[#56D9F0] whitespace-nowrap">
                {performance.answeredCount}/{performance.totalQuestions} answered
              </span>
            </div>

            <p className="text-[11px] text-slate-300">
              {performance.correctCount} correct · {performance.incorrectCount} incorrect ·{' '}
              {performance.skippedCount}{' '}
              {attempt.savedStage === 'results' ? 'skipped' : 'remaining'}
            </p>

            <div className="flex flex-wrap items-center gap-2 select-none">
              <button
                type="button"
                data-testid="quiz-continue-button"
                onClick={handleContinueSaved}
                className="inline-flex min-h-[44px] sm:min-h-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#56D9F0]/65 bg-[#56D9F0]/18 px-3 py-2 sm:py-1.5 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/26 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {attempt.savedStage === 'results' ? 'View Saved Results' : 'Continue Assessment'}
                </span>
              </button>
              <button
                type="button"
                data-testid="quiz-reset-attempt-button"
                onClick={handleRequestReset}
                className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-md border border-[#253B63] bg-[#071426] px-3 py-2 sm:py-1.5 text-[11px] font-medium text-slate-200 hover:bg-[#101B30] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start New Attempt</span>
              </button>
            </div>
          </div>
        )}

        {renderResetConfirmation()}

        {/* Assessment Mode Selection */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-100">Choose Assessment Scope</h4>
            <span className="font-mono text-[10px] text-slate-400">Immediate feedback</span>
          </div>

          <button
            type="button"
            data-testid="quiz-start-full-button"
            onClick={() => handleStartOrSwitchScope('all')}
            className="w-full min-h-[44px] sm:min-h-0 rounded-lg border border-[#56D9F0]/60 bg-[#56D9F0]/14 px-3 py-2.5 text-left transition-colors select-none hover:bg-[#56D9F0]/22 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#7CE4F5]">
                {savedProgressExists && attempt.activeScope === 'all'
                  ? 'Continue Full Assessment (All 5 Topics)'
                  : 'Start Full Assessment (All 5 Topics)'}
              </span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#56D9F0] whitespace-nowrap">
                {savedProgressExists && attempt.activeScope === 'all'
                  ? `${performance.answeredCount}/20 →`
                  : '20 Qs →'}
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] text-slate-300">
              Complete university-level assessment across all five DNA structure and replication
              modules.
            </p>
          </button>

          <div className="space-y-1.5" role="group" aria-label="Practice individual quiz topics">
            {QUIZ_TOPICS.map((topic) => {
              const isCurrentSavedTopic = savedProgressExists && attempt.activeScope === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  data-testid={`quiz-topic-start-${topic.id}`}
                  onClick={() => handleStartOrSwitchScope(topic.id)}
                  className="w-full min-h-[44px] sm:min-h-0 rounded-lg border border-[#1E3152] bg-[#071426]/85 px-2.5 py-2 text-left transition-colors select-none hover:border-[#2C4773] hover:bg-[#101B30]/80 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-100">
                      {topic.order}. {topic.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#56D9F0] whitespace-nowrap">
                      {isCurrentSavedTopic ? `Continue (${performance.answeredCount}/4)` : '4 Qs'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-snug text-slate-400">
                    {topic.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (attempt.stage === 'results') {
    const displayedQuestions = attempt.reviewMissedOnly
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
      <div data-testid="quiz-results-view" className="space-y-3 select-text">
        <div className="rounded-lg border border-[#253B63] bg-[#071426]/95 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] text-slate-400">{selectedScopeLabel}</div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-100">Performance Feedback</h3>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div data-testid="quiz-final-score" className="text-base font-bold text-[#56D9F0]">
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

          {/* Explicit Correct / Incorrect / Skipped Reconciliation */}
          <div
            data-testid="quiz-outcome-counts"
            className="grid grid-cols-3 gap-1.5 pt-0.5 font-mono text-[10.5px] tabular-nums"
          >
            <div
              data-testid="quiz-summary-correct"
              className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-1.5 text-emerald-200"
            >
              <div className="flex items-center gap-1 text-[10px] text-emerald-300">
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Correct</span>
              </div>
              <div className="mt-0.5 text-xs font-bold">{performance.correctCount}</div>
            </div>
            <div
              data-testid="quiz-summary-incorrect"
              className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-1.5 text-rose-200"
            >
              <div className="flex items-center gap-1 text-[10px] text-rose-300">
                <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Incorrect</span>
              </div>
              <div className="mt-0.5 text-xs font-bold">{performance.incorrectCount}</div>
            </div>
            <div
              data-testid="quiz-summary-skipped"
              className="rounded-md border border-amber-400/35 bg-amber-400/10 px-2 py-1.5 text-amber-200"
            >
              <div className="flex items-center gap-1 text-[10px] text-amber-300">
                <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Skipped</span>
              </div>
              <div className="mt-0.5 text-xs font-bold">{performance.skippedCount}</div>
            </div>
          </div>

          <p className="text-[10.5px] font-mono tabular-nums text-slate-400">
            {performance.correctCount} correct + {performance.incorrectCount} incorrect +{' '}
            {performance.skippedCount} skipped = {performance.totalQuestions} questions
          </p>

          <p className="text-[11px] leading-relaxed text-slate-300">
            {performance.feedbackSummary}
          </p>
        </div>

        {/* Topic Breakdown */}
        <div data-testid="quiz-topic-breakdown" className="space-y-1.5">
          <h4 className="text-xs font-semibold text-slate-100">Topic Breakdown</h4>
          {performance.topicBreakdown.map((tb) => {
            const topicMeta = TOPIC_BY_ID[tb.topicId];
            return (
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
                <div className="text-[10px] font-mono tabular-nums text-slate-400">
                  {tb.correct} correct · {tb.incorrect} incorrect · {tb.skipped} skipped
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
                {(tb.incorrect > 0 || tb.skipped > 0) && onNavigateExplorerTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateExplorerTab(TOPIC_TO_EXPLORER_TAB[tb.topicId])}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 py-1.5 sm:py-0 text-[11px] sm:text-[10px] font-medium text-[#7CE4F5] hover:underline select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                  >
                    <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Review in {topicMeta?.explorerTabLabel ?? 'Explorer'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Missed & Skipped Questions Review */}
        {performance.missedQuestionIds.length > 0 && (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="quiz-toggle-missed-review"
              onClick={handleToggleReview}
              aria-expanded={attempt.reviewMissedOnly}
              className="w-full min-h-[44px] sm:min-h-0 rounded-md border border-[#253B63] bg-[#101B30] px-2.5 py-2 sm:py-1.5 text-[11px] font-medium text-slate-200 hover:bg-[#162542] transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              {attempt.reviewMissedOnly
                ? 'Hide Incorrect & Skipped Review'
                : `Review Incorrect & Skipped (${performance.incorrectCount} incorrect, ${performance.skippedCount} skipped)`}
            </button>

            {attempt.reviewMissedOnly && (
              <div data-testid="quiz-missed-review-list" className="space-y-2">
                {displayedQuestions.map((q) => {
                  const chosen = attempt.answers[q.id];
                  const wasAnswered = typeof chosen === 'number';
                  const topicMeta = TOPIC_BY_ID[q.topicId];

                  return (
                    <div
                      key={q.id}
                      data-testid={`quiz-review-item-${q.id}`}
                      className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2.5 text-[11px] space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-mono text-[10px] text-[#56D9F0]">
                          Q{String(q.number).padStart(2, '0')} · {q.topicLabel}
                        </span>
                        {wasAnswered ? (
                          <span
                            data-testid={`quiz-review-status-${q.id}`}
                            className="inline-flex items-center gap-1 rounded border border-rose-500/45 bg-rose-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200"
                          >
                            <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Incorrect</span>
                          </span>
                        ) : (
                          <span
                            data-testid={`quiz-review-status-${q.id}`}
                            className="inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-400/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200"
                          >
                            <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Skipped · Unanswered</span>
                          </span>
                        )}
                      </div>

                      <p className="font-medium text-slate-100 leading-relaxed">{q.prompt}</p>

                      {wasAnswered ? (
                        <p className="text-rose-300">
                          Your answer: {OPTION_LETTERS[chosen]}. {q.options[chosen]}
                        </p>
                      ) : (
                        <p className="text-amber-200">
                          Status: Skipped (no answer submitted before viewing feedback).
                        </p>
                      )}

                      <p className="text-emerald-300">
                        Correct answer: {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                      </p>

                      <p className="text-slate-200 leading-relaxed">{q.explanation}</p>

                      <p className="rounded border border-[#1E3152] bg-[#0B192E]/90 px-2 py-1.5 text-[10.5px] text-amber-200">
                        <strong className="font-mono text-[10px] text-[#FCD34D]">
                          Key Learning Point:{' '}
                        </strong>
                        {q.takeaway}
                      </p>

                      {onNavigateExplorerTab && (
                        <button
                          type="button"
                          data-testid={`quiz-review-explorer-${q.id}`}
                          onClick={() => onNavigateExplorerTab(TOPIC_TO_EXPLORER_TAB[q.topicId])}
                          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 py-1.5 sm:py-0.5 text-[11px] sm:text-[10.5px] font-medium text-[#7CE4F5] hover:underline select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                        >
                          <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Review in {topicMeta?.explorerTabLabel ?? 'Explorer'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {renderResetConfirmation()}

        {/* Action Footer */}
        <div className="space-y-2 pt-1 select-none">
          {performance.skippedCount > 0 && (
            <button
              type="button"
              data-testid="quiz-continue-button"
              onClick={handleContinueUnanswered}
              className="w-full min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#56D9F0]/65 bg-[#56D9F0]/18 px-3 py-2 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/26 transition-colors focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Answer Remaining {performance.skippedCount} Skipped Questions</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="quiz-retake-button"
              onClick={handleRequestReset}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-md border border-[#56D9F0]/55 bg-[#56D9F0]/14 px-2.5 py-2 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/22 transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start New Attempt</span>
            </button>
            <button
              type="button"
              data-testid="quiz-back-to-topics-button"
              onClick={handleReturnToTopics}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-md border border-[#253B63] bg-[#101B30] px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:bg-[#162542] transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <span>Return to Topics</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active question view
  const chosenOption = attempt.answers[currentQuestion.id];
  const hasAnsweredCurrent = typeof chosenOption === 'number';
  const isCurrentCorrect = hasAnsweredCurrent && chosenOption === currentQuestion.correctIndex;
  const isLastQuestion = safeIndex >= activeQuestions.length - 1;
  const progressPercent = Math.round(((safeIndex + 1) / activeQuestions.length) * 100);

  return (
    <div
      data-testid="quiz-question-view"
      data-question-id={currentQuestion.id}
      className="space-y-2.5 select-text"
    >
      {/* Question Header + Progress */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10.5px] tabular-nums">
          <span className="text-[#56D9F0] font-semibold">
            Question {String(safeIndex + 1).padStart(2, '0')}/
            {String(activeQuestions.length).padStart(2, '0')}
          </span>
          <span className="text-slate-300">
            Answered {performance.answeredCount}/{performance.totalQuestions} · Correct{' '}
            {performance.correctCount} · Left {performance.skippedCount}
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
                    <span>Incorrect</span>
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

      {renderResetConfirmation()}

      {/* Navigation Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 select-none">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="quiz-return-topics-button"
            onClick={handleReturnToTopics}
            className="min-h-[44px] sm:min-h-0 rounded-md border border-[#1E3152] bg-[#071426] px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-[10.5px] font-medium text-slate-300 hover:text-white hover:border-[#2C4773] transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            Return to Topics
          </button>

          <button
            type="button"
            data-testid="quiz-reset-attempt-button"
            onClick={handleRequestReset}
            aria-label="Reset assessment attempt"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-md border border-[#1E3152] bg-[#071426] px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-[10.5px] font-medium text-slate-300 hover:text-rose-200 hover:border-rose-400/50 transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="quiz-prev-button"
            disabled={safeIndex === 0}
            onClick={() =>
              updateAttempt((prev) => setQuizQuestionIndex(prev, safeIndex - 1, activeQuestions.length))
            }
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-md border border-[#253B63] bg-[#101B30] px-3 py-2 sm:px-2.5 sm:py-1.5 text-[11px] font-medium text-slate-200 hover:bg-[#162542] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>

          {isLastQuestion ? (
            <button
              type="button"
              data-testid="quiz-finish-button"
              onClick={() => updateAttempt((prev) => finishQuizToResults(prev))}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-md border border-[#56D9F0]/60 bg-[#56D9F0]/18 px-3 py-2 sm:py-1.5 text-[11px] font-semibold text-[#7CE4F5] hover:bg-[#56D9F0]/26 transition-colors whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <span>View Feedback</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="quiz-next-button"
              onClick={() =>
                updateAttempt((prev) =>
                  setQuizQuestionIndex(prev, safeIndex + 1, activeQuestions.length),
                )
              }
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
