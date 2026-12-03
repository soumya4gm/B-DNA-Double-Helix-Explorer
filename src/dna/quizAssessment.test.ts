import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUIZ_LANDING_COPY,
  QUIZ_QUESTIONS,
  QUIZ_TOPICS,
  evaluateQuizPerformance,
  getQuestionsForScope,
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
  // 100% perfect run
  const allCorrect: Record<string, number> = {};
  for (const q of QUIZ_QUESTIONS) {
    allCorrect[q.id] = q.correctIndex;
  }
  const mastery = evaluateQuizPerformance(QUIZ_QUESTIONS, allCorrect);
  assert.equal(mastery.totalQuestions, 20);
  assert.equal(mastery.answeredCount, 20);
  assert.equal(mastery.correctCount, 20);
  assert.equal(mastery.incorrectCount, 0);
  assert.equal(mastery.percentScore, 100);
  assert.equal(mastery.tier, 'mastery');
  assert.equal(mastery.missedQuestionIds.length, 0);
  assert.equal(mastery.topicBreakdown.length, 5);
  for (const tb of mastery.topicBreakdown) {
    assert.equal(tb.total, 4);
    assert.equal(tb.correct, 4);
    assert.equal(tb.percent, 100);
  }

  // Partial run (15/20 = 75% -> proficient; miss all 4 of helical-forms + 1 of base-pairing)
  const partial: Record<string, number> = { ...allCorrect };
  for (const q of getQuestionsForScope('helical-forms')) {
    partial[q.id] = (q.correctIndex + 1) % 4;
  }
  partial[QUIZ_QUESTIONS[0].id] = (QUIZ_QUESTIONS[0].correctIndex + 1) % 4;

  const proficient = evaluateQuizPerformance(QUIZ_QUESTIONS, partial);
  assert.equal(proficient.correctCount, 15);
  assert.equal(proficient.incorrectCount, 5);
  assert.equal(proficient.percentScore, 75);
  assert.equal(proficient.tier, 'proficient');
  assert.equal(proficient.missedQuestionIds.length, 5);
  const helicalTopic = proficient.topicBreakdown.find((t) => t.topicId === 'helical-forms');
  assert.equal(helicalTopic?.correct, 0);
  assert.equal(helicalTopic?.percent, 0);

  // Scoped topic run (4/4)
  const sugarQuestions = getQuestionsForScope('sugar-backbone');
  const sugarAnswers: Record<string, number> = {};
  for (const q of sugarQuestions) sugarAnswers[q.id] = q.correctIndex;
  const scopedSummary = evaluateQuizPerformance(sugarQuestions, sugarAnswers);
  assert.equal(scopedSummary.totalQuestions, 4);
  assert.equal(scopedSummary.percentScore, 100);
  assert.equal(scopedSummary.topicBreakdown.length, 1);
  assert.equal(scopedSummary.topicBreakdown[0].topicId, 'sugar-backbone');
});
