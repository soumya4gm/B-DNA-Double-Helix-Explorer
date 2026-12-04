import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUIZ_LANDING_COPY,
  QUIZ_QUESTIONS,
  QUIZ_TOPICS,
  auditQuizOptionLengths,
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
} from './quizAssessment';

test('Stage 8E-1: Quiz retains exactly 20 questions distributed evenly across 5 topics (4 per topic)', () => {
  assert.equal(QUIZ_TOPICS.length, 5);
  assert.equal(QUIZ_QUESTIONS.length, 20);

  const ids = new Set<string>();
  const numbers = new Set<number>();

  for (const topic of QUIZ_TOPICS) {
    const scoped = getQuestionsForScope(topic.id);
    assert.equal(
      scoped.length,
      4,
      `Expected 4 questions for topic ${topic.id}, got ${scoped.length}`,
    );
  }

  for (const q of QUIZ_QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate question id: ${q.id}`);
    ids.add(q.id);
    assert.ok(!numbers.has(q.number), `Duplicate question number: ${q.number}`);
    numbers.add(q.number);
    assert.equal(q.options.length, 4, `Question ${q.id} must have 4 options`);
    assert.ok(
      q.correctIndex >= 0 && q.correctIndex <= 3,
      `Question ${q.id} has invalid correctIndex`,
    );
    assert.ok(q.prompt.trim().length > 20, `Question ${q.id} prompt too short`);
    assert.ok(q.explanation.trim().length > 40, `Question ${q.id} explanation too short`);
    assert.ok(q.takeaway.trim().length > 15, `Question ${q.id} takeaway too short`);
    for (const opt of q.options) {
      assert.ok(opt.trim().length > 0, `Empty option in ${q.id}`);
    }
  }

  assert.equal(getQuestionsForScope('all').length, 20);

  const indexCounts = [0, 0, 0, 0];
  for (const q of QUIZ_QUESTIONS) {
    indexCounts[q.correctIndex] += 1;
  }
  assert.deepEqual(indexCounts, [5, 5, 5, 5]);
});

test('Stage 8E-2: Exact required landing copy and zero MBBS branding across all quiz text', () => {
  assert.equal(QUIZ_LANDING_COPY.tabLabel, 'Quiz & Assessment');
  assert.equal(QUIZ_LANDING_COPY.title, 'DNA Knowledge Assessment');
  assert.equal(
    QUIZ_LANDING_COPY.subtitle,
    'Test your understanding of DNA structure, molecular interactions, replication and helical organization.',
  );
  assert.equal(
    QUIZ_LANDING_COPY.audienceDescription,
    'Designed for university-level learners across medicine, biochemistry, biotechnology, molecular biology and biological sciences.',
  );
  assert.equal(
    QUIZ_LANDING_COPY.topicOverviewDescription,
    'Five topics, 20 questions, with explanations and performance feedback.',
  );

  const allStrings: string[] = [
    QUIZ_LANDING_COPY.tabLabel,
    QUIZ_LANDING_COPY.title,
    QUIZ_LANDING_COPY.subtitle,
    QUIZ_LANDING_COPY.audienceDescription,
    QUIZ_LANDING_COPY.topicOverviewDescription,
    ...QUIZ_TOPICS.flatMap((t) => [t.shortTitle, t.title, t.description, t.explorerTabLabel]),
    ...QUIZ_QUESTIONS.flatMap((q) => [
      q.topicLabel,
      q.contextTag,
      q.prompt,
      ...q.options,
      q.explanation,
      q.takeaway,
    ]),
  ];

  for (const text of allStrings) {
    assert.equal(
      /mbbs/i.test(text),
      false,
      `Unexpected "MBBS" string found in quiz text: "${text}"`,
    );
  }
});

test('Stage 8E-3: Performance evaluation computes score, tiers, and per-topic breakdown accurately', () => {
  const allCorrect: Record<string, number> = {};
  for (const q of QUIZ_QUESTIONS) {
    allCorrect[q.id] = q.correctIndex;
  }
  const mastery = evaluateQuizPerformance(QUIZ_QUESTIONS, allCorrect);
  assert.equal(mastery.totalQuestions, 20);
  assert.equal(mastery.answeredCount, 20);
  assert.equal(mastery.correctCount, 20);
  assert.equal(mastery.incorrectCount, 0);
  assert.equal(mastery.skippedCount, 0);
  assert.equal(mastery.percentScore, 100);
  assert.equal(mastery.tier, 'mastery');
  assert.equal(mastery.missedQuestionIds.length, 0);
  assert.equal(mastery.topicBreakdown.length, 5);
  for (const tb of mastery.topicBreakdown) {
    assert.equal(tb.total, 4);
    assert.equal(tb.correct, 4);
    assert.equal(tb.incorrect, 0);
    assert.equal(tb.skipped, 0);
    assert.equal(tb.percent, 100);
  }

  const partial: Record<string, number> = { ...allCorrect };
  for (const q of getQuestionsForScope('helical-forms')) {
    partial[q.id] = (q.correctIndex + 1) % 4;
  }
  partial[QUIZ_QUESTIONS[0].id] = (QUIZ_QUESTIONS[0].correctIndex + 1) % 4;

  const proficient = evaluateQuizPerformance(QUIZ_QUESTIONS, partial);
  assert.equal(proficient.correctCount, 15);
  assert.equal(proficient.incorrectCount, 5);
  assert.equal(proficient.skippedCount, 0);
  assert.equal(proficient.percentScore, 75);
  assert.equal(proficient.tier, 'proficient');
  assert.equal(proficient.missedQuestionIds.length, 5);
  const helicalTopic = proficient.topicBreakdown.find((t) => t.topicId === 'helical-forms');
  assert.equal(helicalTopic?.correct, 0);
  assert.equal(helicalTopic?.incorrect, 4);
  assert.equal(helicalTopic?.skipped, 0);
  assert.equal(helicalTopic?.percent, 0);

  const sugarQuestions = getQuestionsForScope('sugar-backbone');
  const sugarAnswers: Record<string, number> = {};
  for (const q of sugarQuestions) sugarAnswers[q.id] = q.correctIndex;
  const scopedSummary = evaluateQuizPerformance(sugarQuestions, sugarAnswers);
  assert.equal(scopedSummary.totalQuestions, 4);
  assert.equal(scopedSummary.percentScore, 100);
  assert.equal(scopedSummary.topicBreakdown.length, 1);
  assert.equal(scopedSummary.topicBreakdown[0].topicId, 'sugar-backbone');
});

test('Stage 9B-2-1: Evaluation distinguishes Correct, Incorrect, and Skipped questions', () => {
  const answers: Record<string, number> = {
    [QUIZ_QUESTIONS[0].id]: QUIZ_QUESTIONS[0].correctIndex,
    [QUIZ_QUESTIONS[1].id]: QUIZ_QUESTIONS[1].correctIndex,
    [QUIZ_QUESTIONS[2].id]: (QUIZ_QUESTIONS[2].correctIndex + 1) % 4,
  };
  // Questions 4..20 left unanswered (17 skipped)
  const summary = evaluateQuizPerformance(QUIZ_QUESTIONS, answers);
  assert.equal(summary.correctCount, 2);
  assert.equal(summary.incorrectCount, 1);
  assert.equal(summary.skippedCount, 17);
  assert.equal(summary.answeredCount, 3);
  assert.deepEqual(summary.incorrectQuestionIds, [QUIZ_QUESTIONS[2].id]);
  assert.equal(summary.skippedQuestionIds.length, 17);
  assert.ok(summary.skippedQuestionIds.includes(QUIZ_QUESTIONS[3].id));
  assert.ok(!summary.incorrectQuestionIds.includes(QUIZ_QUESTIONS[3].id));
});

test('Stage 9B-2-2: Outcome counts reconcile exactly with total questions across mixed states', () => {
  const answers: Record<string, number> = {};
  // Mix across 20 questions: 7 correct, 5 incorrect, 8 skipped
  for (let i = 0; i < 7; i += 1) {
    answers[QUIZ_QUESTIONS[i].id] = QUIZ_QUESTIONS[i].correctIndex;
  }
  for (let i = 7; i < 12; i += 1) {
    answers[QUIZ_QUESTIONS[i].id] = (QUIZ_QUESTIONS[i].correctIndex + 2) % 4;
  }

  const summary = evaluateQuizPerformance(QUIZ_QUESTIONS, answers);
  assert.equal(
    summary.correctCount + summary.incorrectCount + summary.skippedCount,
    summary.totalQuestions,
  );
  assert.equal(summary.answeredCount, summary.correctCount + summary.incorrectCount);
  assert.equal(summary.missedQuestionIds.length, summary.incorrectCount + summary.skippedCount);
  assert.equal(summary.percentScore, Math.round((7 / 20) * 100));
});

test('Stage 9B-2-3: Topic breakdown separates correct, incorrect, and skipped counts per topic', () => {
  const answers: Record<string, number> = {
    // base-pairing (Q1..Q4): 1 correct, 1 incorrect, 2 skipped
    [QUIZ_QUESTIONS[0].id]: QUIZ_QUESTIONS[0].correctIndex,
    [QUIZ_QUESTIONS[1].id]: (QUIZ_QUESTIONS[1].correctIndex + 1) % 4,
    // sugar-backbone (Q5..Q8): 0 correct, 2 incorrect, 2 skipped
    [QUIZ_QUESTIONS[4].id]: (QUIZ_QUESTIONS[4].correctIndex + 1) % 4,
    [QUIZ_QUESTIONS[5].id]: (QUIZ_QUESTIONS[5].correctIndex + 1) % 4,
  };

  const summary = evaluateQuizPerformance(QUIZ_QUESTIONS, answers);
  const bpTopic = summary.topicBreakdown.find((tb) => tb.topicId === 'base-pairing');
  const sugarTopic = summary.topicBreakdown.find((tb) => tb.topicId === 'sugar-backbone');
  const repTopic = summary.topicBreakdown.find((tb) => tb.topicId === 'polarity-replication');

  assert.deepEqual(
    {
      correct: bpTopic?.correct,
      incorrect: bpTopic?.incorrect,
      skipped: bpTopic?.skipped,
      answered: bpTopic?.answered,
      total: bpTopic?.total,
    },
    { correct: 1, incorrect: 1, skipped: 2, answered: 2, total: 4 },
  );
  assert.deepEqual(
    {
      correct: sugarTopic?.correct,
      incorrect: sugarTopic?.incorrect,
      skipped: sugarTopic?.skipped,
      answered: sugarTopic?.answered,
      total: sugarTopic?.total,
    },
    { correct: 0, incorrect: 2, skipped: 2, answered: 2, total: 4 },
  );
  assert.deepEqual(
    {
      correct: repTopic?.correct,
      incorrect: repTopic?.incorrect,
      skipped: repTopic?.skipped,
      answered: repTopic?.answered,
      total: repTopic?.total,
    },
    { correct: 0, incorrect: 0, skipped: 4, answered: 0, total: 4 },
  );
  for (const tb of summary.topicBreakdown) {
    assert.equal(tb.correct + tb.incorrect + tb.skipped, tb.total);
  }
});

test('Stage 9B-2-4: Navigating back to Topics preserves active scope, index, and submitted answers', () => {
  let state = createInitialQuizAttemptState();
  state = requestStartOrSwitchQuizScope(state, 'all');
  state = selectQuizOption(state, QUIZ_QUESTIONS[0].id, QUIZ_QUESTIONS[0].correctIndex);
  state = setQuizQuestionIndex(state, 1, 20);
  state = selectQuizOption(state, QUIZ_QUESTIONS[1].id, (QUIZ_QUESTIONS[1].correctIndex + 1) % 4);
  state = navigateToTopicsPreservingAttempt(state);

  assert.equal(state.stage, 'intro');
  assert.equal(state.savedStage, 'question');
  assert.equal(state.activeScope, 'all');
  assert.equal(state.currentIndex, 1);
  assert.equal(Object.keys(state.answers).length, 2);
  assert.equal(hasSavedQuizProgress(state), true);
});

test('Stage 9B-2-5: Returning to saved assessment restores active question index, results stage, and answers', () => {
  let state = createInitialQuizAttemptState();
  state = requestStartOrSwitchQuizScope(state, 'grooves-recognition');
  const grooveQs = getQuestionsForScope('grooves-recognition');
  state = selectQuizOption(state, grooveQs[0].id, grooveQs[0].correctIndex);
  state = setQuizQuestionIndex(state, 2, grooveQs.length);
  state = navigateToTopicsPreservingAttempt(state);

  // Resume via Continue Assessment or clicking matching scope
  const resumedViaContinue = continueQuizAttempt(state);
  assert.equal(resumedViaContinue.stage, 'question');
  assert.equal(resumedViaContinue.currentIndex, 2);
  assert.equal(resumedViaContinue.answers[grooveQs[0].id], grooveQs[0].correctIndex);

  const resumedViaSameScope = requestStartOrSwitchQuizScope(state, 'grooves-recognition');
  assert.equal(resumedViaSameScope.stage, 'question');
  assert.equal(resumedViaSameScope.currentIndex, 2);

  // Saved results stage also resumes cleanly
  let finishedState = finishQuizToResults(resumedViaContinue);
  finishedState = navigateToTopicsPreservingAttempt(finishedState);
  const resumedResults = continueQuizAttempt(finishedState);
  assert.equal(resumedResults.stage, 'results');
  assert.equal(resumedResults.answers[grooveQs[0].id], grooveQs[0].correctIndex);
});

test('Stage 9B-2-6: Resetting or switching scope requires explicit confirmation and respects cancellation', () => {
  let state = createInitialQuizAttemptState();
  state = requestStartOrSwitchQuizScope(state, 'base-pairing');
  const bpQs = getQuestionsForScope('base-pairing');
  state = selectQuizOption(state, bpQs[0].id, bpQs[0].correctIndex);

  // Request explicit reset -> answers remain intact until confirmed
  const pendingReset = requestResetQuizAttempt(state);
  assert.equal(pendingReset.pendingResetConfirm, true);
  assert.equal(pendingReset.answers[bpQs[0].id], bpQs[0].correctIndex);

  // Cancelling preserves progress
  const cancelled = cancelQuizConfirmation(pendingReset);
  assert.equal(cancelled.pendingResetConfirm, false);
  assert.equal(cancelled.answers[bpQs[0].id], bpQs[0].correctIndex);

  // Requesting switch to another scope from Topics requires confirmation
  const inTopics = navigateToTopicsPreservingAttempt(cancelled);
  const pendingSwitch = requestStartOrSwitchQuizScope(inTopics, 'helical-forms');
  assert.equal(pendingSwitch.pendingScopeSwitch, 'helical-forms');
  assert.equal(pendingSwitch.answers[bpQs[0].id], bpQs[0].correctIndex);

  // Confirming clears old answers and starts the newly confirmed scope
  const confirmedSwitch = confirmResetQuizAttempt(pendingSwitch);
  assert.equal(confirmedSwitch.stage, 'question');
  assert.equal(confirmedSwitch.activeScope, 'helical-forms');
  assert.equal(confirmedSwitch.currentIndex, 0);
  assert.deepEqual(confirmedSwitch.answers, {});
  assert.equal(confirmedSwitch.pendingResetConfirm, false);
  assert.equal(confirmedSwitch.pendingScopeSwitch, null);
});

test('Stage 9B-2-7: Incorrect answers are isolated into incorrectQuestionIds for missed review', () => {
  const q1 = QUIZ_QUESTIONS[0];
  const q2 = QUIZ_QUESTIONS[5];
  const wrongIdx1 = (q1.correctIndex + 1) % 4;
  const wrongIdx2 = (q2.correctIndex + 2) % 4;
  const answers: Record<string, number> = {
    [q1.id]: wrongIdx1,
    [QUIZ_QUESTIONS[1].id]: QUIZ_QUESTIONS[1].correctIndex,
    [q2.id]: wrongIdx2,
  };

  const summary = evaluateQuizPerformance(QUIZ_QUESTIONS, answers);
  assert.deepEqual(summary.incorrectQuestionIds, [q1.id, q2.id]);
  assert.equal(summary.incorrectCount, 2);
  assert.ok(!summary.incorrectQuestionIds.includes(QUIZ_QUESTIONS[1].id));
});

test('Stage 9B-2-8: Skipped questions retain full explanation, Key Learning Point, and topic mapping for review', () => {
  const answers: Record<string, number> = {
    [QUIZ_QUESTIONS[0].id]: QUIZ_QUESTIONS[0].correctIndex,
  };
  const summary = evaluateQuizPerformance(QUIZ_QUESTIONS, answers);
  assert.equal(summary.skippedQuestionIds.length, 19);

  for (const skippedId of summary.skippedQuestionIds) {
    assert.ok(summary.missedQuestionIds.includes(skippedId));
    const q = QUIZ_QUESTIONS.find((item) => item.id === skippedId);
    assert.ok(q, `Skipped question ${skippedId} must exist`);
    assert.ok(q.explanation.trim().length > 40, `Missing explanation for skipped ${skippedId}`);
    assert.ok(q.takeaway.trim().length > 15, `Missing takeaway for skipped ${skippedId}`);
    const topicMeta = QUIZ_TOPICS.find((t) => t.id === q.topicId);
    assert.ok(topicMeta?.explorerTabLabel, `Missing explorer mapping for ${q.topicId}`);
  }
});

test('Stage 9B-2-9: Option lengths and positions are balanced so correct answer is not identifiable by length', () => {
  const audit = auditQuizOptionLengths(QUIZ_QUESTIONS);
  assert.equal(audit.totalQuestions, 20);
  assert.deepEqual(audit.positionCounts, [5, 5, 5, 5]);
  assert.ok(
    audit.correctLongestCount <= 5,
    `Expected <= 5/20 strict longest correct options, got ${audit.correctLongestCount}/20`,
  );
  assert.ok(
    audit.correctTiedOrStrictLongestCount <= 6,
    `Expected <= 6/20 tied/strict longest correct options, got ${audit.correctTiedOrStrictLongestCount}/20`,
  );
  assert.ok(
    audit.correctShortestCount >= 5,
    `Expected >= 5 shortest correct options to avoid length bias, got ${audit.correctShortestCount}`,
  );
  assert.ok(
    Math.abs(audit.meanCorrectLength - audit.meanDistractorLength) <= 8,
    `Mean correct (${audit.meanCorrectLength}) and distractor (${audit.meanDistractorLength}) lengths should be balanced`,
  );
});

