import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MBBS_REPLICATION_EXAM_NOTES,
  POLYMERASE_REACTION_SPEC,
  REPLICATION_FORK_ORIENTATION,
  REPLICATION_TOPICS,
  REPLICATION_TOPIC_ORDER,
  STRAND_POLARITY_CONCEPTS,
} from './replicationEducation';

test('Stage 8D1-1: All five replication educational sections exist with accurate MBBS content', () => {
  assert.deepEqual(REPLICATION_TOPIC_ORDER, [
    'polarity',
    'polymerase',
    'leading',
    'lagging',
    'okazaki',
  ]);

  for (const id of REPLICATION_TOPIC_ORDER) {
    const topic = REPLICATION_TOPICS[id];
    assert.ok(topic.buttonLabel.length > 0);
    assert.ok(topic.summary.length > 20);
    assert.ok(topic.bulletPoints.length >= 3);
    assert.ok(topic.examPearl.length > 20);
  }

  assert.equal(STRAND_POLARITY_CONCEPTS.length, 4);
  assert.ok(STRAND_POLARITY_CONCEPTS.some((c) => c.label.includes('5′') && c.chemicalGroup.includes('phosphate')));
  assert.ok(STRAND_POLARITY_CONCEPTS.some((c) => c.label.includes('3′') && c.chemicalGroup.includes('3′-hydroxyl')));
  assert.ok(STRAND_POLARITY_CONCEPTS.some((c) => c.label.includes('phosphodiester')));
  assert.ok(STRAND_POLARITY_CONCEPTS.some((c) => c.label.includes('Antiparallel')));
});

test('Stage 8D1-2: DNA polymerase strictly synthesizes 5-prime to 3-prime and reads template 3-prime to 5-prime', () => {
  assert.equal(POLYMERASE_REACTION_SPEC.synthesisDirection, '5′ → 3′');
  assert.equal(POLYMERASE_REACTION_SPEC.templateReadingDirection, '3′ → 5′');
  assert.ok(POLYMERASE_REACTION_SPEC.incomingSubstrate.includes('dNTP'));
  assert.ok(POLYMERASE_REACTION_SPEC.elongationSite.includes('3′-OH'));
  assert.ok(POLYMERASE_REACTION_SPEC.byproduct.includes('PPᵢ'));
  assert.equal(
    POLYMERASE_REACTION_SPEC.reactionEquation,
    '(DNA)ₙ–3′-OH + dNTP → (DNA)ₙ₊₁–3′-OH + PPᵢ',
  );
  assert.ok(POLYMERASE_REACTION_SPEC.primerRequirement.includes('RNA primer'));
  assert.ok(POLYMERASE_REACTION_SPEC.primerRequirement.includes('3′-OH'));
});

test('Stage 8D1-3: Fork geometry matches antiparallel templates and 5-prime to 3-prime leading/lagging synthesis', () => {
  assert.equal(REPLICATION_FORK_ORIENTATION.forkAdvanceDirection, 'right');

  // Top template: 3' (left) -> 5' (fork/right) enables continuous 5'->3' leading synthesis rightward
  assert.equal(REPLICATION_FORK_ORIENTATION.leadingTemplate.leftEnd, '3′');
  assert.equal(REPLICATION_FORK_ORIENTATION.leadingTemplate.rightForkEnd, '5′');
  assert.equal(REPLICATION_FORK_ORIENTATION.leadingDaughter.leftEnd, '5′');
  assert.equal(REPLICATION_FORK_ORIENTATION.leadingDaughter.rightTipEnd, '3′-OH');
  assert.equal(REPLICATION_FORK_ORIENTATION.leadingDaughter.mode, 'continuous');
  assert.ok(REPLICATION_FORK_ORIENTATION.leadingDaughter.synthesisDirection.startsWith('5′ → 3′'));

  // Bottom template: 5' (left) -> 3' (fork/right) requires discontinuous 5'->3' Okazaki synthesis leftward
  assert.equal(REPLICATION_FORK_ORIENTATION.laggingTemplate.leftEnd, '5′');
  assert.equal(REPLICATION_FORK_ORIENTATION.laggingTemplate.rightForkEnd, '3′');
  assert.equal(REPLICATION_FORK_ORIENTATION.laggingDaughter.fragmentForkSideEnd, '5′');
  assert.equal(REPLICATION_FORK_ORIENTATION.laggingDaughter.fragmentTailEnd, '3′-OH');
  assert.equal(REPLICATION_FORK_ORIENTATION.laggingDaughter.mode, 'discontinuous');
  assert.ok(REPLICATION_FORK_ORIENTATION.laggingDaughter.synthesisDirection.startsWith('5′ → 3′'));
  assert.ok(REPLICATION_FORK_ORIENTATION.laggingDaughter.primerSummary.includes('Multiple RNA primers'));
  assert.ok(REPLICATION_FORK_ORIENTATION.laggingDaughter.sealingEnzyme.includes('DNA ligase'));

  assert.equal(MBBS_REPLICATION_EXAM_NOTES.length, 5);
});

test('Stage 8D1-4: Educational copy never implies 3-prime to 5-prime DNA synthesis', () => {
  const allCopy = [
    ...REPLICATION_TOPIC_ORDER.flatMap((id) => {
      const t = REPLICATION_TOPICS[id];
      return [t.title, t.summary, ...t.bulletPoints, t.examPearl];
    }),
    ...MBBS_REPLICATION_EXAM_NOTES,
    POLYMERASE_REACTION_SPEC.primerRequirement,
    POLYMERASE_REACTION_SPEC.energeticsNote,
  ].join('\n');

  assert.equal(/3′\s*→\s*5′\s+synthesis/i.test(allCopy), false);
  assert.equal(/synthesized\s+3′\s*→\s*5′/i.test(allCopy), false);
  assert.equal(/elongat\w*\s+3′\s*→\s*5′/i.test(allCopy), false);
  assert.ok(REPLICATION_TOPICS.okazaki.summary.includes('5′ → 3′'));
  assert.ok(REPLICATION_TOPICS.lagging.summary.includes('5′ → 3′'));
});
