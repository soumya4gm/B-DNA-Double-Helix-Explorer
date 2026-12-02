import test from 'node:test';
import assert from 'node:assert/strict';
import { HUMAN_GENE_LOCI } from './chemistry';
import {
  DNA_VS_RNA_SUGAR_ROWS,
  MBBS_SUGAR_BACKBONE_NOTES,
  RNA_ALKALINE_HYDROLYSIS_NOTE,
  SUGAR_ATOM_DETAILS,
  SUGAR_ATOM_ORDER,
  SUGAR_PUCKER_SUMMARY,
  getSampleBackboneLinkage,
} from './sugarBackboneEducation';

test('Stage 8C-1: All six deoxyribose atoms have required MBBS explanations', () => {
  assert.deepEqual(SUGAR_ATOM_ORDER, ["C1'", "C2'", "C3'", "C4'", "C5'", "O4'"]);
  assert.equal(
    SUGAR_ATOM_DETAILS["C1'"].explanation,
    'Attaches to the nitrogenous base through N9 in purines or N1 in pyrimidines.',
  );
  assert.equal(
    SUGAR_ATOM_DETAILS["C2'"].explanation,
    'Has H rather than OH in DNA; distinguishes deoxyribose from ribose.',
  );
  assert.equal(
    SUGAR_ATOM_DETAILS["C3'"].explanation,
    'Bears the 3′-OH involved in phosphodiester-chain elongation.',
  );
  assert.equal(
    SUGAR_ATOM_DETAILS["C4'"].explanation,
    'Part of the furanose ring and connected to C5′.',
  );
  assert.equal(
    SUGAR_ATOM_DETAILS["C5'"].explanation,
    'External carbon connected to phosphate through O5′.',
  );
  assert.equal(
    SUGAR_ATOM_DETAILS["O4'"].explanation,
    'Ring oxygen in the five-membered sugar ring.',
  );
});

test('Stage 8C-2: Verified Stage 7D C2-endo sugar pucker and DNA vs RNA comparison data match specification', () => {
  assert.equal(SUGAR_PUCKER_SUMMARY.conformation, 'C2′-endo');
  assert.equal(SUGAR_PUCKER_SUMMARY.pseudorotationPhaseDeg, 152.93);
  assert.equal(SUGAR_PUCKER_SUMMARY.puckerAmplitudeDeg, 35.34);
  assert.equal(SUGAR_PUCKER_SUMMARY.rnaTypicalConformation, 'C3′-endo');
  assert.ok(SUGAR_PUCKER_SUMMARY.summaryPoints.some((p) => p.includes('non-planar')));

  assert.equal(DNA_VS_RNA_SUGAR_ROWS.length, 4);
  assert.equal(DNA_VS_RNA_SUGAR_ROWS[0].dna, '2′-Deoxyribose');
  assert.equal(DNA_VS_RNA_SUGAR_ROWS[0].rna, 'Ribose');
  assert.equal(DNA_VS_RNA_SUGAR_ROWS[1].dna, 'H');
  assert.equal(DNA_VS_RNA_SUGAR_ROWS[1].rna, 'OH');
  assert.ok(RNA_ALKALINE_HYDROLYSIS_NOTE.includes('intramolecular'));
  assert.equal(MBBS_SUGAR_BACKBONE_NOTES.length, 6);
});

test('Stage 8C-3: Live backbone linkage helper reads Stage 7D O3-P and P-O5 measurements across loci', () => {
  for (const locus of HUMAN_GENE_LOCI) {
    const linkage = getSampleBackboneLinkage(locus, 6);
    assert.ok(Math.abs(linkage.o3ToPLengthA - 1.605) < 0.01);
    assert.ok(Math.abs(linkage.pToO5LengthA - 1.577) < 0.01);
    assert.equal(linkage.o3ToPLengthA.toFixed(3), '1.605');
    assert.equal(linkage.pToO5LengthA.toFixed(3), '1.577');
  }
});
