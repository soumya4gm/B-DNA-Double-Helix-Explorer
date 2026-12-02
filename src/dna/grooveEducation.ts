import {
  HUMAN_GENE_LOCI,
  buildDnaHelixModel,
  type GeneLocus,
  type Vec3,
} from './chemistry';

export type GrooveTopicId = 'major' | 'minor';
export type DnaHelicalFormId = 'B' | 'A' | 'Z';
export type MajorGrooveCodeSymbol = 'A' | 'D' | 'M' | 'H';

export interface GrooveTopicSpec {
  id: GrooveTopicId;
  buttonLabel: string;
  title: string;
  badge: string;
  modelPpSeparationA: number;
  ppDefinitionLabel: string;
  widthSummary: string;
  chemicalAccessSummary: string;
  proteinRelevance: string;
  examples: string[];
  keyPoints: string[];
}

export interface GrooveMeasurementDefinitionSpec {
  id: 'pp-separation' | 'vdw-groove-width' | 'outer-diameter';
  title: string;
  valueLabel: string;
  clarification: string;
}

export interface MajorGrooveCodeLegendItem {
  code: MajorGrooveCodeSymbol;
  meaning: string;
  detail: string;
}

export interface MajorGrooveRecognitionRow {
  orientation: 'A–T' | 'T–A' | 'G–C' | 'C–G';
  pattern: [
    MajorGrooveCodeSymbol,
    MajorGrooveCodeSymbol,
    MajorGrooveCodeSymbol,
    MajorGrooveCodeSymbol,
  ];
  annotatedPattern: string;
  explanation: string;
}

export interface DnaHelicalFormSpec {
  id: DnaHelicalFormId;
  label: string;
  handedness: 'Right-handed' | 'Left-handed';
  bpPerTurn: string;
  risePerBp: string;
  helicalPitch: string;
  generalAppearance: string;
  backboneAppearance: string;
  grooveCharacter: string;
  biologicalContext: string;
}

export const GROOVE_PP_DISCLAIMER =
  'Model P–P separation — not outer molecular groove width.';

function distance3(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Computes the minimum cross-strand phosphorus-to-phosphorus (P–P) separations
 * directly from the verified Stage 7D B-DNA model without modifying chemistry.ts.
 */
export function measureModelPhosphorusGrooveSeparations(
  locus: GeneLocus = HUMAN_GENE_LOCI[0],
): {
  majorSidePpA: number;
  minorSidePpA: number;
  label: string;
} {
  const model = buildDnaHelixModel(locus);
  const ref = model.basePairs[0];
  let majorMin = Number.POSITIVE_INFINITY;
  let minorMin = Number.POSITIVE_INFINITY;

  for (let i = 1; i < Math.min(10, model.basePairs.length); i++) {
    const bp = model.basePairs[i];
    const majorCandidate = distance3(ref.strandAPhosphate, bp.strandBPhosphate);
    const minorCandidate = distance3(ref.strandBPhosphate, bp.strandAPhosphate);
    if (majorCandidate < majorMin) majorMin = majorCandidate;
    if (minorCandidate < minorMin) minorMin = minorCandidate;
  }

  return {
    majorSidePpA: Number(majorMin.toFixed(2)),
    minorSidePpA: Number(minorMin.toFixed(2)),
    label: GROOVE_PP_DISCLAIMER,
  };
}

export const GROOVE_TOPIC_ORDER: GrooveTopicId[] = ['major', 'minor'];

export const GROOVE_TOPICS: Record<GrooveTopicId, GrooveTopicSpec> = {
  major: {
    id: 'major',
    buttonLabel: 'Major groove',
    title: 'Major Groove (Wide, Sequence-Rich Recognition Face)',
    badge: 'Primary Sequence Readout',
    modelPpSeparationA: 17.53,
    ppDefinitionLabel: GROOVE_PP_DISCLAIMER,
    widthSummary:
      'In canonical B-DNA, the asymmetric ~140° glycosidic bond angle places the two sugar-phosphate backbones farther apart across the major groove, making it wider and deeper/more accessible to protein domains.',
    chemicalAccessSummary:
      'Exposes a four-position, chemically unambiguous pattern of hydrogen-bond donors (D), hydrogen-bond acceptors (A), a thymine C5-methyl hydrophobic group (M), and a cytosine C5-H nonpolar hydrogen (H) that distinguishes A–T, T–A, G–C, and C–G.',
    proteinRelevance:
      'Most sequence-specific regulatory proteins insert an α-helix or recognition loop into the major groove to form base-specific hydrogen bonds and hydrophobic contacts with exposed base edges.',
    examples: [
      'Transcription factors (e.g., homeodomain, basic leucine zipper, helix-turn-helix proteins)',
      'Zinc-finger DNA-binding proteins (C2H2 zinc fingers reading 3-bp subsites via the major groove)',
      'Restriction endonucleases verifying exact palindrome recognition sites',
    ],
    keyPoints: [
      'Wider and more chemically accessible than the minor groove in canonical B-DNA.',
      'Each of the four Watson–Crick orientations (A–T, T–A, G–C, C–G) displays a unique four-symbol major-groove code.',
      'In the Stage 7D B-DNA model, the minimum cross-strand phosphorus-to-phosphorus separation on the major groove side is ~17.53 Å (Model P–P separation — not outer molecular groove width).',
    ],
  },
  minor: {
    id: 'minor',
    buttonLabel: 'Minor groove',
    title: 'Minor Groove (Narrower Face & Shape/Electrostatic Readout)',
    badge: 'Shape + Chemical Readout',
    modelPpSeparationA: 12.9,
    ppDefinitionLabel: GROOVE_PP_DISCLAIMER,
    widthSummary:
      'Because the glycosidic bonds of each base pair emerge on the same ~140° side of the helix axis, the two backbones lie closer together on the minor groove side, producing a narrower groove in canonical B-DNA.',
    chemicalAccessSummary:
      'The minor groove also exposes hydrogen-bond acceptors (purine N3, pyrimidine O2) and a guanine C2-amino donor (N2–H). While A–T and T–A look similar at the floor of the minor groove, the groove still conveys chemical information—including distinguishing G≡C from A=T—alongside strong shape and electrostatic cues.',
    proteinRelevance:
      'Protein recognition in the minor groove relies on a combination of hydrogen-bond chemistry, local groove narrowing, DNA bending, and enhanced negative electrostatic potential (especially in AT-rich tracts), alongside small-molecule groove binders.',
    examples: [
      'TATA-binding protein (TBP) binding and bending the minor groove of the TATA box',
      'Histone arginine side chains anchoring nucleosomal DNA via minor-groove electrostatic pockets',
      'Minor-groove binding drugs and stains (e.g., netropsin, distamycin, DAPI, Hoechst 33258)',
    ],
    keyPoints: [
      'Narrower than the major groove in canonical B-DNA and displays a characteristic spine of hydration in AT-rich segments.',
      'Contributes chemical information (such as the exocyclic C2-amino donor unique to guanine) plus DNA shape, width variation, and negative electrostatic potential.',
      'In the Stage 7D B-DNA model, the minimum cross-strand phosphorus-to-phosphorus separation on the minor groove side is ~12.90 Å (Model P–P separation — not outer molecular groove width).',
    ],
  },
};

export const GROOVE_MEASUREMENT_DEFINITIONS: GrooveMeasurementDefinitionSpec[] = [
  {
    id: 'pp-separation',
    title: 'Stage 7D Backbone P–P Separation',
    valueLabel: 'Major side ~17.53 Å · Minor side ~12.90 Å',
    clarification:
      'Center-to-center distance between phosphorus atoms on opposite strands across each groove in the 3D coordinate model. ' +
      GROOVE_PP_DISCLAIMER,
  },
  {
    id: 'vdw-groove-width',
    title: 'Groove Width Between Molecular Surfaces',
    valueLabel: 'Smaller than P–P separation (subtracts ~5.8 Å van der Waals phosphate radii)',
    clarification:
      'Accessible clearance measured between the outer van der Waals surfaces of opposing phosphate groups (commonly reported around ~11–12 Å major and ~5–6 Å minor in canonical B-DNA).',
  },
  {
    id: 'outer-diameter',
    title: 'Overall B-DNA Helical Diameter',
    valueLabel: '~20 Å',
    clarification:
      'Total outer cross-sectional width across the duplex cylinder (phosphate backbone outer envelope), distinct from either groove opening.',
  },
];

export const MAJOR_GROOVE_CODE_LEGEND: MajorGrooveCodeLegendItem[] = [
  {
    code: 'A',
    meaning: 'Hydrogen-bond acceptor',
    detail: 'Electronegative ring N7 or exocyclic carbonyl O (O4/O6)',
  },
  {
    code: 'D',
    meaning: 'Hydrogen-bond donor',
    detail: 'Exocyclic amino group –NH₂ (Adenine N6–H or Cytosine N4–H)',
  },
  {
    code: 'M',
    meaning: 'Methyl group',
    detail: 'Hydrophobic Thymine C5–CH₃ projecting into the major groove',
  },
  {
    code: 'H',
    meaning: 'Nonpolar hydrogen',
    detail: 'Cytosine C5–H edge position',
  },
];

export const MAJOR_GROOVE_RECOGNITION_ROWS: MajorGrooveRecognitionRow[] = [
  {
    orientation: 'A–T',
    pattern: ['A', 'D', 'A', 'M'],
    annotatedPattern: 'A: acceptor; D: donor; A: acceptor; M: thymine methyl',
    explanation: 'Adenine (N7=A, N6=D) paired with Thymine (O4=A, C5–CH₃=M)',
  },
  {
    orientation: 'T–A',
    pattern: ['M', 'A', 'D', 'A'],
    annotatedPattern: 'M: thymine methyl; A: acceptor; D: donor; A: acceptor',
    explanation: 'Thymine (C5–CH₃=M, O4=A) paired with Adenine (N6=D, N7=A)',
  },
  {
    orientation: 'G–C',
    pattern: ['A', 'A', 'D', 'H'],
    annotatedPattern: 'A: acceptor; A: acceptor; D: donor; H: nonpolar hydrogen',
    explanation: 'Guanine (N7=A, O6=A) paired with Cytosine (N4=D, C5–H=H)',
  },
  {
    orientation: 'C–G',
    pattern: ['H', 'D', 'A', 'A'],
    annotatedPattern: 'H: nonpolar hydrogen; D: donor; A: acceptor; A: acceptor',
    explanation: 'Cytosine (C5–H=H, N4=D) paired with Guanine (O6=A, N7=A)',
  },
];

export const MAJOR_GROOVE_CODE_NOTE =
  'Each 4-letter sequence is read left-to-right across the floor of the major groove; it is an educational recognition code summarizing exposed functional positions rather than a complete molecular structure.';

export const DNA_FORM_ORDER: DnaHelicalFormId[] = ['B', 'A', 'Z'];

export const DNA_HELICAL_FORMS: Record<DnaHelicalFormId, DnaHelicalFormSpec> = {
  B: {
    id: 'B',
    label: 'B-DNA',
    handedness: 'Right-handed',
    bpPerTurn: '~10.5',
    risePerBp: '~3.4 Å',
    helicalPitch: '~35.7 Å',
    generalAppearance: 'Classical DNA helix',
    backboneAppearance: 'Smooth',
    grooveCharacter: 'Wide, accessible major groove and narrower minor groove',
    biologicalContext:
      'Predominant physiological conformation in living cells under normal hydrated aqueous conditions; matches the Stage 7D 3D helix model.',
  },
  A: {
    id: 'A',
    label: 'A-DNA',
    handedness: 'Right-handed',
    bpPerTurn: '~11',
    risePerBp: '~2.6 Å',
    helicalPitch: '~28 Å',
    generalAppearance: 'Shorter and wider',
    backboneAppearance: 'Smooth',
    grooveCharacter:
      'Deep, narrow major groove and wide, shallow minor groove (tilted base pairs, C3′-endo sugar pucker)',
    biologicalContext:
      'Favoured under dehydrating (low-humidity / high-salt) conditions; also the geometry adopted by RNA-containing duplexes such as RNA–DNA hybrids and double-stranded RNA (where the 2′-OH favours C3′-endo pucker).',
  },
  Z: {
    id: 'Z',
    label: 'Z-DNA',
    handedness: 'Left-handed',
    bpPerTurn: '~12',
    risePerBp: '~3.7 Å',
    helicalPitch: '~44 Å',
    generalAppearance: 'Slimmer zigzag helix',
    backboneAppearance: 'Zigzag phosphate backbone',
    grooveCharacter:
      'Single deep, narrow minor-like groove with a flattened convex outer major-groove surface',
    biologicalContext:
      'Left-handed conformation favoured transiently by alternating purine–pyrimidine sequences (such as CG repeats) under negative supercoiling or high ionic strength.',
  },
};

export const DNA_FORMS_DYNAMIC_CONTEXT =
  'B-DNA, A-DNA, and Z-DNA are not three unrelated DNA molecules: a single DNA duplex can undergo local, reversible conformational transitions between forms in response to hydration, ionic strength, supercoiling, RNA hybridization, or protein binding.';

export const MBBS_GROOVE_FORMS_NOTES: string[] = [
  'Major vs. minor groove: Asymmetric (~140°) glycosidic bond geometry creates a wider major groove and a narrower minor groove along canonical B-DNA.',
  'Sequence-specific recognition: Most transcription factors and zinc-finger proteins bind the major groove because each base-pair orientation (A–T, T–A, G–C, C–G) exposes a unique A/D/M/H chemical code.',
  'Minor-groove recognition & DNA shape: The minor groove also carries chemical groups (such as the guanine C2-amino donor) and guides proteins (e.g., TATA-binding protein, histones) and drugs via groove width, bending, and negative electrostatic potential.',
  'Right-handed B-DNA: Predominant physiological duplex (~10.5 bp/turn, ~3.4 Å rise, ~35.7 Å pitch, ~20 Å diameter) under normal hydrated cellular conditions.',
  'A-DNA characteristics: Shorter, wider right-handed helix (~11 bp/turn, ~2.6 Å rise, ~28 Å pitch) favoured by dehydration and adopted by RNA–DNA hybrids and double-stranded RNA.',
  'Left-handed Z-DNA: Slimmer left-handed helix (~12 bp/turn, ~3.7 Å rise, ~44 Å pitch) with a characteristic zigzag phosphate backbone, favoured by alternating purine–pyrimidine sequences such as CG repeats.',
];
