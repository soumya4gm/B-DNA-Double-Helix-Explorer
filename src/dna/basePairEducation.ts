import {
  BASE_METADATA,
  DNA_CONSTANTS,
  type BaseClass,
  type BaseCode,
  type BasePairModel,
  type GeneLocus,
} from './chemistry';

export interface HydrogenBondDetail {
  index: number;
  donorBase: BaseCode;
  donorAtom: string;
  donorStrand: 'A' | 'B';
  donorGroup: string;
  acceptorBase: BaseCode;
  acceptorAtom: string;
  acceptorStrand: 'A' | 'B';
  acceptorGroup: string;
  notation: string;
  heavyAtomDistanceA: number;
  explanation: string;
}

export interface BaseAnatomySpec {
  code: BaseCode;
  name: string;
  classification: BaseClass;
  ringSummary: string;
  glycosidicAttachment: string;
  ringNumbering: string;
  keyGroups: string;
  hasC5Methyl: boolean;
}

export interface BasePairWidthSummary {
  c1DistanceA: number;
  c1DistanceFormatted: string;
  targetWidthA: number;
  pairingPattern: string;
  explanation: string;
}

export interface LocusCompositionSummary {
  locusId: string;
  lengthBp: number;
  atPairCount: number;
  gcPairCount: number;
  gcPercent: number;
  atPercent: number;
  totalHydrogenBonds: number;
  strandACounts: Record<BaseCode, number>;
  duplexCounts: Record<BaseCode, number>;
  purineCount: number;
  pyrimidineCount: number;
  stabilitySummary: string;
}

const DONOR_CHEMICAL_GROUPS: Record<string, string> = {
  'A(N6)': 'Exocyclic amino (–NH₂)',
  'T(N3)': 'Ring imino (>N–H)',
  'C(N4)': 'Exocyclic amino (–NH₂)',
  'G(N1)': 'Ring imino (>N–H)',
  'G(N2)': 'Exocyclic amino (–NH₂)',
};

const ACCEPTOR_CHEMICAL_GROUPS: Record<string, string> = {
  'T(O4)': 'Carbonyl oxygen (=O)',
  'A(N1)': 'Unprotonated ring nitrogen (–N=)',
  'G(O6)': 'Carbonyl oxygen (=O)',
  'C(N3)': 'Unprotonated ring nitrogen (–N=)',
  'C(O2)': 'Carbonyl oxygen (=O)',
};

export const BASE_ANATOMY_SPECS: Record<BaseCode, BaseAnatomySpec> = {
  A: {
    code: 'A',
    name: 'Adenine',
    classification: 'Purine',
    ringSummary: 'Fused bicyclic purine (6-membered pyrimidine + 5-membered imidazole ring)',
    glycosidicAttachment: 'N9 → C1′ deoxyribose',
    ringNumbering: '1–9 purine numbering (N1, C2, N3, C4, C5, C6, N7, C8, N9)',
    keyGroups: 'C6 amino (–NH₂) H-bond donor; N1 ring nitrogen H-bond acceptor; C2–H lacks H-bond donor/acceptor',
    hasC5Methyl: false,
  },
  T: {
    code: 'T',
    name: 'Thymine',
    classification: 'Pyrimidine',
    ringSummary: 'Single 6-membered monocyclic pyrimidine ring',
    glycosidicAttachment: 'N1 → C1′ deoxyribose',
    ringNumbering: '1–6 pyrimidine numbering (N1, C2, N3, C4, C5, C6)',
    keyGroups: 'Signature C5–CH₃ methyl group in major groove (distinguishes DNA T from RNA U); C4=O acceptor; N3–H donor',
    hasC5Methyl: true,
  },
  G: {
    code: 'G',
    name: 'Guanine',
    classification: 'Purine',
    ringSummary: 'Fused bicyclic purine (6-membered pyrimidine + 5-membered imidazole ring)',
    glycosidicAttachment: 'N9 → C1′ deoxyribose',
    ringNumbering: '1–9 purine numbering (N1, C2, N3, C4, C5, C6, N7, C8, N9)',
    keyGroups: 'C6=O carbonyl acceptor; N1–H imino donor; C2–NH₂ exocyclic amino donor (enables 3rd H-bond)',
    hasC5Methyl: false,
  },
  C: {
    code: 'C',
    name: 'Cytosine',
    classification: 'Pyrimidine',
    ringSummary: 'Single 6-membered monocyclic pyrimidine ring',
    glycosidicAttachment: 'N1 → C1′ deoxyribose',
    ringNumbering: '1–6 pyrimidine numbering (N1, C2, N3, C4, C5, C6)',
    keyGroups: 'C4–NH₂ amino donor; N3 ring nitrogen acceptor; C2=O carbonyl acceptor; C5 major-groove CpG methylation site',
    hasC5Methyl: false,
  },
};

function parseAtomTag(tag: string): { base: BaseCode; atom: string } {
  const match = /^([ATGC])\(([^)]+)\)$/.exec(tag.trim());
  if (!match) {
    throw new Error(`Invalid Watson-Crick atom label "${tag}"`);
  }
  return {
    base: match[1] as BaseCode,
    atom: match[2],
  };
}

/**
 * Extracts per-bond donor/acceptor roles and exact heavy-atom distances directly
 * from a verified Stage 7D BasePairModel without modifying geometry.
 */
export function describeHydrogenBonds(bp: BasePairModel): HydrogenBondDetail[] {
  return bp.hydrogenBonds.map((hb, idx) => {
    const donor = parseAtomTag(hb.donorLabel);
    const acceptor = parseAtomTag(hb.acceptorLabel);
    const donorStrand: 'A' | 'B' = bp.strandABase === donor.base ? 'A' : 'B';
    const acceptorStrand: 'A' | 'B' = bp.strandABase === acceptor.base ? 'A' : 'B';

    const donorGroup = DONOR_CHEMICAL_GROUPS[hb.donorLabel] ?? 'Polar N–H donor';
    const acceptorGroup = ACCEPTOR_CHEMICAL_GROUPS[hb.acceptorLabel] ?? 'Electronegative N/O acceptor';

    return {
      index: idx + 1,
      donorBase: donor.base,
      donorAtom: donor.atom,
      donorStrand,
      donorGroup,
      acceptorBase: acceptor.base,
      acceptorAtom: acceptor.atom,
      acceptorStrand,
      acceptorGroup,
      notation: `${donor.atom}–H···${acceptor.atom}`,
      heavyAtomDistanceA: hb.lengthAngstroms,
      explanation: `${BASE_METADATA[donor.base].name} ${donor.atom}–H donates a partially positive hydrogen (δ+) to the lone electron pair on ${BASE_METADATA[acceptor.base].name} ${acceptor.atom} (δ−).`,
    };
  });
}

/**
 * Summarizes the C1′–C1′ helix width rule for the active base pair.
 */
export function summarizeBasePairWidth(bp: BasePairModel): BasePairWidthSummary {
  const isPurineFirst = bp.strandAClass === 'Purine';
  const pairingPattern = isPurineFirst ? 'Purine + Pyrimidine' : 'Pyrimidine + Purine';
  return {
    c1DistanceA: bp.c1DistanceA,
    c1DistanceFormatted: bp.c1DistanceA.toFixed(2),
    targetWidthA: DNA_CONSTANTS.C1_TO_C1_TARGET_A,
    pairingPattern,
    explanation:
      'Pairing one bicyclic purine (A or G) with one monocyclic pyrimidine (T or C) keeps the C1′–C1′ span near 10.85 Å so the sugar-phosphate backbones remain evenly spaced. Hypothetical purine–purine (too wide) or pyrimidine–pyrimidine (too narrow) pairs distort the helix and are not normal Watson–Crick pairs.',
  };
}

/**
 * Computes Chargaff composition and GC% metrics directly from a 22-bp GeneLocus.
 */
export function summarizeLocusComposition(locus: GeneLocus): LocusCompositionSummary {
  const strandACounts: Record<BaseCode, number> = { A: 0, T: 0, G: 0, C: 0 };
  for (const base of locus.sequence5to3) {
    strandACounts[base] += 1;
  }

  const lengthBp = locus.sequence5to3.length;
  const atPairCount = strandACounts.A + strandACounts.T;
  const gcPairCount = strandACounts.G + strandACounts.C;

  // Across double-stranded DNA, every A pairs with T and every G pairs with C
  const duplexCounts: Record<BaseCode, number> = {
    A: atPairCount,
    T: atPairCount,
    G: gcPairCount,
    C: gcPairCount,
  };

  const gcPercent = lengthBp > 0 ? Math.round((gcPairCount / lengthBp) * 1000) / 10 : 0;
  const atPercent = lengthBp > 0 ? Math.round((atPairCount / lengthBp) * 1000) / 10 : 0;
  const totalHydrogenBonds = atPairCount * 2 + gcPairCount * 3;

  const stabilitySummary =
    gcPercent >= 55
      ? 'GC-rich segment (>55% GC): higher thermal melting temperature (Tm) due to three H-bonds per G≡C pair and stronger base stacking.'
      : gcPercent <= 45
        ? 'AT-rich segment (≤45% GC): lower thermal melting temperature (Tm), easier strand separation.'
        : 'Balanced GC/AT composition (~50% GC): intermediate thermal stability between AT-rich and GC-rich regions.';

  return {
    locusId: locus.id,
    lengthBp,
    atPairCount,
    gcPairCount,
    gcPercent,
    atPercent,
    totalHydrogenBonds,
    strandACounts,
    duplexCounts,
    purineCount: lengthBp,
    pyrimidineCount: lengthBp,
    stabilitySummary,
  };
}
