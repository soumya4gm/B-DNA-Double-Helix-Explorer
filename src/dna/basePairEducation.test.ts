import test from 'node:test';
import assert from 'node:assert/strict';
import { HUMAN_GENE_LOCI, computeBasePair } from './chemistry';
import {
  BASE_ANATOMY_SPECS,
  describeHydrogenBonds,
  summarizeBasePairWidth,
  summarizeLocusComposition,
} from './basePairEducation';

test('Stage 8B-1: describeHydrogenBonds accurately extracts donor/acceptor identities and measured distances in both strand orientations', () => {
  const bpAT = computeBasePair(0, 'A');
  const bondsAT = describeHydrogenBonds(bpAT);
  assert.equal(bondsAT.length, 2);
  assert.equal(bondsAT[0].donorBase, 'A');
  assert.equal(bondsAT[0].donorAtom, 'N6');
  assert.equal(bondsAT[0].donorStrand, 'A');
  assert.equal(bondsAT[0].acceptorBase, 'T');
  assert.equal(bondsAT[0].acceptorAtom, 'O4');
  assert.equal(bondsAT[0].acceptorStrand, 'B');
  assert.equal(bondsAT[0].heavyAtomDistanceA, bpAT.hydrogenBonds[0].lengthAngstroms);
  assert.ok(bondsAT[0].heavyAtomDistanceA >= 2.85 && bondsAT[0].heavyAtomDistanceA <= 3.05);

  assert.equal(bondsAT[1].donorBase, 'T');
  assert.equal(bondsAT[1].donorAtom, 'N3');
  assert.equal(bondsAT[1].donorStrand, 'B');
  assert.equal(bondsAT[1].acceptorBase, 'A');
  assert.equal(bondsAT[1].acceptorAtom, 'N1');
  assert.equal(bondsAT[1].acceptorStrand, 'A');

  // Inverted orientation (Strand A = T, Strand B = A): chemical donor stays A(N6) & T(N3), strands swap
  const bpTA = computeBasePair(1, 'T');
  const bondsTA = describeHydrogenBonds(bpTA);
  assert.equal(bondsTA.length, 2);
  assert.equal(bondsTA[0].donorStrand, 'B');
  assert.equal(bondsTA[0].acceptorStrand, 'A');
  assert.equal(bondsTA[1].donorStrand, 'A');
  assert.equal(bondsTA[1].acceptorStrand, 'B');
  assert.ok(Math.abs(bondsTA[0].heavyAtomDistanceA - bondsAT[0].heavyAtomDistanceA) < 1e-6);

  // G≡C / C≡G pairs expose 3 measured hydrogen bonds
  const bpCG = computeBasePair(6, 'C');
  const bondsCG = describeHydrogenBonds(bpCG);
  assert.equal(bondsCG.length, 3);
  assert.deepEqual(
    bondsCG.map((b) => b.notation),
    ['N4–H···O6', 'N1–H···N3', 'N2–H···O2'],
  );
  assert.equal(bondsCG[0].donorStrand, 'A');
  assert.equal(bondsCG[1].donorStrand, 'B');
  assert.equal(bondsCG[2].donorStrand, 'B');
  for (const b of bondsCG) {
    assert.ok(b.heavyAtomDistanceA >= 2.85 && b.heavyAtomDistanceA <= 3.05);
  }
});

test('Stage 8B-2: summarizeLocusComposition enforces Chargaff equivalence across all four human loci', () => {
  for (const locus of HUMAN_GENE_LOCI) {
    const summary = summarizeLocusComposition(locus);
    assert.equal(summary.lengthBp, 22);
    assert.equal(summary.duplexCounts.A, summary.duplexCounts.T);
    assert.equal(summary.duplexCounts.G, summary.duplexCounts.C);
    assert.equal(summary.purineCount, summary.pyrimidineCount);
    assert.equal(summary.atPairCount + summary.gcPairCount, 22);
    assert.equal(summary.totalHydrogenBonds, summary.atPairCount * 2 + summary.gcPairCount * 3);
    assert.ok(Math.abs(summary.gcPercent + summary.atPercent - 100) <= 0.2);
  }
});

test('Stage 8B-3: summarizeBasePairWidth and BASE_ANATOMY_SPECS preserve canonical B-DNA definitions', () => {
  const bp = computeBasePair(6, 'C');
  const width = summarizeBasePairWidth(bp);
  assert.equal(width.pairingPattern, 'Pyrimidine + Purine');
  assert.equal(width.c1DistanceFormatted, '10.85');
  assert.match(width.explanation, /not normal Watson–Crick pairs/);

  assert.equal(BASE_ANATOMY_SPECS.A.classification, 'Purine');
  assert.equal(BASE_ANATOMY_SPECS.G.classification, 'Purine');
  assert.equal(BASE_ANATOMY_SPECS.T.classification, 'Pyrimidine');
  assert.equal(BASE_ANATOMY_SPECS.C.classification, 'Pyrimidine');
  assert.equal(BASE_ANATOMY_SPECS.T.hasC5Methyl, true);
  assert.equal(BASE_ANATOMY_SPECS.C.hasC5Methyl, false);
});
