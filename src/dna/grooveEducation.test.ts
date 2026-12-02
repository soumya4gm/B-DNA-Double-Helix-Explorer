import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DNA_FORMS_DYNAMIC_CONTEXT,
  DNA_FORM_ORDER,
  DNA_HELICAL_FORMS,
  GROOVE_MEASUREMENT_DEFINITIONS,
  GROOVE_PP_DISCLAIMER,
  GROOVE_TOPICS,
  GROOVE_TOPIC_ORDER,
  MAJOR_GROOVE_CODE_LEGEND,
  MAJOR_GROOVE_CODE_NOTE,
  MAJOR_GROOVE_RECOGNITION_ROWS,
  MBBS_GROOVE_FORMS_NOTES,
  measureModelPhosphorusGrooveSeparations,
} from './grooveEducation';

test('Stage 8D2-1: Major and minor groove descriptions cover accessibility, protein recognition, and shape/chemistry', () => {
  assert.deepEqual(GROOVE_TOPIC_ORDER, ['major', 'minor']);

  const major = GROOVE_TOPICS.major;
  assert.ok(major.widthSummary.includes('wider'));
  assert.ok(major.examples.some((e) => /transcription factor/i.test(e)));
  assert.ok(major.examples.some((e) => /zinc-finger/i.test(e)));

  const minor = GROOVE_TOPICS.minor;
  assert.ok(minor.widthSummary.includes('narrower'));
  assert.ok(/electrostatic|shape/i.test(minor.proteinRelevance));
  assert.ok(minor.chemicalAccessSummary.includes('chemical information'));
  // Never imply the minor groove contains zero sequence/chemical information
  assert.equal(/no sequence information|contains no information/i.test(minor.chemicalAccessSummary + minor.proteinRelevance), false);
});

test('Stage 8D2-2: Groove P-P separations match Stage 7D model and never claim outer VDW groove width', () => {
  const live = measureModelPhosphorusGrooveSeparations();
  assert.ok(Math.abs(live.majorSidePpA - 17.53) < 0.05);
  assert.ok(Math.abs(live.minorSidePpA - 12.9) < 0.05);
  assert.equal(live.label, GROOVE_PP_DISCLAIMER);
  assert.equal(GROOVE_PP_DISCLAIMER, 'Model P–P separation — not outer molecular groove width.');

  assert.equal(GROOVE_TOPICS.major.ppDefinitionLabel, GROOVE_PP_DISCLAIMER);
  assert.equal(GROOVE_TOPICS.minor.ppDefinitionLabel, GROOVE_PP_DISCLAIMER);

  const ids = GROOVE_MEASUREMENT_DEFINITIONS.map((d) => d.id);
  assert.deepEqual(ids, ['pp-separation', 'vdw-groove-width', 'outer-diameter']);
  assert.ok(GROOVE_MEASUREMENT_DEFINITIONS[0].clarification.includes(GROOVE_PP_DISCLAIMER));
  assert.ok(GROOVE_MEASUREMENT_DEFINITIONS[2].valueLabel.includes('20 Å'));
});

test('Stage 8D2-3: Major-groove A/D/M/H chemical recognition code matches Watson-Crick base-pair orientations', () => {
  assert.deepEqual(
    MAJOR_GROOVE_CODE_LEGEND.map((item) => item.code),
    ['A', 'D', 'M', 'H'],
  );

  const byOrientation = new Map(MAJOR_GROOVE_RECOGNITION_ROWS.map((r) => [r.orientation, r]));
  assert.deepEqual(byOrientation.get('A–T')?.pattern, ['A', 'D', 'A', 'M']);
  assert.deepEqual(byOrientation.get('T–A')?.pattern, ['M', 'A', 'D', 'A']);
  assert.deepEqual(byOrientation.get('G–C')?.pattern, ['A', 'A', 'D', 'H']);
  assert.deepEqual(byOrientation.get('C–G')?.pattern, ['H', 'D', 'A', 'A']);

  assert.ok(MAJOR_GROOVE_CODE_NOTE.includes('educational recognition code'));
});

test('Stage 8D2-4: B-DNA, A-DNA, and Z-DNA handedness, parameters, dynamic transitions, and MBBS notes are accurate', () => {
  assert.deepEqual(DNA_FORM_ORDER, ['B', 'A', 'Z']);

  assert.equal(DNA_HELICAL_FORMS.B.handedness, 'Right-handed');
  assert.equal(DNA_HELICAL_FORMS.B.bpPerTurn, '~10.5');
  assert.equal(DNA_HELICAL_FORMS.B.risePerBp, '~3.4 Å');
  assert.equal(DNA_HELICAL_FORMS.B.helicalPitch, '~35.7 Å');
  assert.equal(DNA_HELICAL_FORMS.B.backboneAppearance, 'Smooth');

  assert.equal(DNA_HELICAL_FORMS.A.handedness, 'Right-handed');
  assert.equal(DNA_HELICAL_FORMS.A.bpPerTurn, '~11');
  assert.equal(DNA_HELICAL_FORMS.A.risePerBp, '~2.6 Å');
  assert.equal(DNA_HELICAL_FORMS.A.helicalPitch, '~28 Å');
  assert.ok(DNA_HELICAL_FORMS.A.biologicalContext.includes('RNA–DNA hybrids'));

  assert.equal(DNA_HELICAL_FORMS.Z.handedness, 'Left-handed');
  assert.equal(DNA_HELICAL_FORMS.Z.bpPerTurn, '~12');
  assert.equal(DNA_HELICAL_FORMS.Z.risePerBp, '~3.7 Å');
  assert.equal(DNA_HELICAL_FORMS.Z.helicalPitch, '~44 Å');
  assert.equal(DNA_HELICAL_FORMS.Z.backboneAppearance, 'Zigzag phosphate backbone');
  assert.ok(DNA_HELICAL_FORMS.Z.biologicalContext.includes('CG repeats'));

  assert.ok(DNA_FORMS_DYNAMIC_CONTEXT.includes('conformational transitions'));
  assert.ok(MBBS_GROOVE_FORMS_NOTES.length >= 6);
});
