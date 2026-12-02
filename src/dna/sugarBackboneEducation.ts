import {
  buildFullSpiralModel,
  getPhosphodiesterLinkageSpec,
  isCoreLocusPhosphodiesterInterval,
  type GeneLocus,
  type PhosphodiesterLinkageSpec,
} from './chemistry';

export type SugarAtomId = "C1'" | "C2'" | "C3'" | "C4'" | "C5'" | "O4'";

export interface SugarAtomDetail {
  id: SugarAtomId;
  displayLabel: string;
  testKey: string;
  role: 'Ring Atom' | 'Ring Oxygen' | 'External Carbon';
  attachmentLabel: string;
  explanation: string;
}

export interface SugarPuckerSummary {
  conformation: string;
  pseudorotationPhaseDeg: number;
  puckerAmplitudeDeg: number;
  rnaTypicalConformation: string;
  summaryPoints: string[];
}

export interface DnaRnaSugarRow {
  feature: string;
  dna: string;
  rna: string;
}

export const SUGAR_ATOM_ORDER: SugarAtomId[] = ["C1'", "C2'", "C3'", "C4'", "C5'", "O4'"];

export const SUGAR_ATOM_DETAILS: Record<SugarAtomId, SugarAtomDetail> = {
  "C1'": {
    id: "C1'",
    displayLabel: 'C1′',
    testKey: 'C1',
    role: 'Ring Atom',
    attachmentLabel: 'Glycosidic bond: C1′–N9 (purines) or C1′–N1 (pyrimidines)',
    explanation:
      'Attaches to the nitrogenous base through N9 in purines or N1 in pyrimidines.',
  },
  "C2'": {
    id: "C2'",
    displayLabel: 'C2′',
    testKey: 'C2',
    role: 'Ring Atom',
    attachmentLabel: 'Deoxy position: 2′-H (no 2′-OH group in DNA)',
    explanation:
      'Has H rather than OH in DNA; distinguishes deoxyribose from ribose.',
  },
  "C3'": {
    id: "C3'",
    displayLabel: 'C3′',
    testKey: 'C3',
    role: 'Ring Atom',
    attachmentLabel: 'Phosphodiester elongation site: bears 3′-OH / 3′-O–P',
    explanation:
      'Bears the 3′-OH involved in phosphodiester-chain elongation.',
  },
  "C4'": {
    id: "C4'",
    displayLabel: 'C4′',
    testKey: 'C4',
    role: 'Ring Atom',
    attachmentLabel: 'Ring junction: bonded to O4′, C3′, and external C5′',
    explanation:
      'Part of the furanose ring and connected to C5′.',
  },
  "C5'": {
    id: "C5'",
    displayLabel: 'C5′',
    testKey: 'C5',
    role: 'External Carbon',
    attachmentLabel: 'Phosphodiester attachment: C5′–O5′–PO₄⁻',
    explanation:
      'External carbon connected to phosphate through O5′.',
  },
  "O4'": {
    id: "O4'",
    displayLabel: 'O4′',
    testKey: 'O4',
    role: 'Ring Oxygen',
    attachmentLabel: 'Furanose ether oxygen bridging C1′ and C4′',
    explanation:
      'Ring oxygen in the five-membered sugar ring.',
  },
};

export const SUGAR_PUCKER_SUMMARY: SugarPuckerSummary = {
  conformation: 'C2′-endo',
  pseudorotationPhaseDeg: 152.93,
  puckerAmplitudeDeg: 35.34,
  rnaTypicalConformation: 'C3′-endo',
  summaryPoints: [
    'Sugar pucker describes the non-planar conformation of the five-membered furanose sugar ring (the ring is puckered, never flat).',
    'In C2′-endo, the C2′ atom is displaced toward the endo side (same side as C5′ and the base) relative to the approximate ring plane.',
    'C2′-endo is characteristic of the deoxyribose conformation commonly associated with B-DNA.',
    'C3′-endo is commonly associated with RNA and A-form DNA.',
  ],
};

export const DNA_VS_RNA_SUGAR_ROWS: DnaRnaSugarRow[] = [
  {
    feature: 'Sugar',
    dna: '2′-Deoxyribose',
    rna: 'Ribose',
  },
  {
    feature: 'C2′ position',
    dna: 'H',
    rna: 'OH',
  },
  {
    feature: 'Typical sugar pucker',
    dna: 'C2′-endo',
    rna: 'C3′-endo commonly',
  },
  {
    feature: 'Chemical stability',
    dna: 'More resistant to alkaline hydrolysis',
    rna: 'More susceptible to alkaline hydrolysis',
  },
];

export const RNA_ALKALINE_HYDROLYSIS_NOTE =
  'In RNA, the 2′-OH group sits directly adjacent to the 3′,5′-phosphodiester bond and can undergo deprotonation under alkaline conditions to perform intramolecular nucleophilic attack on the phosphorus atom, cleaving the RNA backbone. Because DNA lacks a 2′-OH at C2′, it resists alkaline hydrolysis.';

export const MBBS_SUGAR_BACKBONE_NOTES: string[] = [
  'DNA contains β-D-2′-deoxyribofuranose (a five-membered non-planar furanose ring).',
  'DNA lacks the 2′-OH group present in RNA, giving DNA greater resistance to alkaline hydrolysis.',
  'The free 3′-OH group is required for nucleotide-chain elongation by DNA polymerases (5′ → 3′ synthesis).',
  'Adjacent nucleotides along a strand are joined by covalent 3′,5′-phosphodiester bonds (Sugar 3′-O — P — O-5′ Sugar).',
  'The two complementary DNA strands run antiparallel (one strand 5′ → 3′, the partner strand 3′ → 5′).',
  'B-DNA commonly adopts the C2′-endo sugar pucker (in this refined model: P = 152.93°, τm = 35.34°).',
];

/**
 * Computes a live PhosphodiesterLinkageSpec directly from the verified Stage 7D
 * spiral model for display inside the Sugar & Backbone explorer without modifying chemistry.ts.
 */
export function getSampleBackboneLinkage(
  locus: GeneLocus,
  selectedBpIndex = 0,
): PhosphodiesterLinkageSpec {
  const model = buildFullSpiralModel(locus, 18);
  const clampedBp = Math.max(0, Math.min(model.coreCount - 2, selectedBpIndex));
  const intervalIndex = model.coreStartIndex + clampedBp;
  if (!isCoreLocusPhosphodiesterInterval(model, intervalIndex)) {
    throw new Error(`Invalid core phosphodiester interval index ${intervalIndex}`);
  }
  return getPhosphodiesterLinkageSpec(
    model.basePairs[intervalIndex],
    model.basePairs[intervalIndex + 1],
    'A',
    intervalIndex,
  );
}
