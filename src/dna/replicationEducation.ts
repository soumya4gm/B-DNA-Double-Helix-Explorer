export type ReplicationTopicId =
  | 'polarity'
  | 'polymerase'
  | 'leading'
  | 'lagging'
  | 'okazaki';

export interface ReplicationTopicSpec {
  id: ReplicationTopicId;
  buttonLabel: string;
  title: string;
  badge: string;
  svgFocusLabel: string;
  summary: string;
  bulletPoints: string[];
  examPearl: string;
}

export interface StrandPolarityConcept {
  label: string;
  chemicalGroup: string;
  explanation: string;
}

export interface PolymeraseReactionSpec {
  synthesisDirection: '5′ → 3′';
  templateReadingDirection: '3′ → 5′';
  incomingSubstrate: string;
  elongationSite: string;
  byproduct: string;
  reactionEquation: string;
  primerRequirement: string;
  energeticsNote: string;
}

export interface ForkGeometryOrientationSpec {
  forkAdvanceDirection: 'right';
  leadingTemplate: {
    leftEnd: '3′';
    rightForkEnd: '5′';
    templateReadDirection: string;
  };
  leadingDaughter: {
    leftEnd: '5′';
    rightTipEnd: '3′-OH';
    synthesisDirection: string;
    mode: 'continuous';
    primerSummary: string;
  };
  laggingTemplate: {
    leftEnd: '5′';
    rightForkEnd: '3′';
    templateReadDirection: string;
  };
  laggingDaughter: {
    fragmentForkSideEnd: '5′';
    fragmentTailEnd: '3′-OH';
    synthesisDirection: string;
    mode: 'discontinuous';
    primerSummary: string;
    sealingEnzyme: string;
  };
}

export const REPLICATION_TOPIC_ORDER: ReplicationTopicId[] = [
  'polarity',
  'polymerase',
  'leading',
  'lagging',
  'okazaki',
];

export const STRAND_POLARITY_CONCEPTS: StrandPolarityConcept[] = [
  {
    label: '5′ end',
    chemicalGroup: '5′-phosphate (–PO₄²⁻) attached to C5′ via O5′',
    explanation:
      'Marks the upstream chemical start of a DNA strand; in incoming dNTPs, the 5′-triphosphate supplies energy for polymerization.',
  },
  {
    label: '3′ end',
    chemicalGroup: 'Free 3′-hydroxyl (–OH) attached to C3′',
    explanation:
      'Serves as the nucleophilic group that attacks the α-phosphate of an incoming dNTP during chain elongation.',
  },
  {
    label: '3′,5′-phosphodiester bond',
    chemicalGroup: 'Covalent Sugar (3′-O) — P — (O-5′) Sugar bridge',
    explanation:
      'Links consecutive nucleotides with uniform directionality, giving every single strand an intrinsic 5′ → 3′ polarity.',
  },
  {
    label: 'Antiparallel duplex strands',
    chemicalGroup: 'Strand A (5′ → 3′) paired with Strand B (3′ → 5′)',
    explanation:
      'Complementary strands run in opposite chemical directions so Watson–Crick hydrogen-bond donors and acceptors align cleanly.',
  },
];

export const POLYMERASE_REACTION_SPEC: PolymeraseReactionSpec = {
  synthesisDirection: '5′ → 3′',
  templateReadingDirection: '3′ → 5′',
  incomingSubstrate: 'dNTP (deoxyribonucleoside triphosphate)',
  elongationSite: 'Free 3′-OH of the growing primer or DNA strand',
  byproduct: 'PPᵢ (inorganic pyrophosphate)',
  reactionEquation: '(DNA)ₙ–3′-OH + dNTP → (DNA)ₙ₊₁–3′-OH + PPᵢ',
  primerRequirement:
    'DNA polymerase cannot initiate DNA synthesis de novo; primase (an RNA polymerase) synthesizes a short RNA primer with a free 3′-OH end.',
  energeticsNote:
    'Cleavage of the incoming dNTP triphosphate bond releases PPᵢ; rapid hydrolysis of PPᵢ to 2 Pᵢ by pyrophosphatase makes elongation irreversible.',
};

export const REPLICATION_FORK_ORIENTATION: ForkGeometryOrientationSpec = {
  forkAdvanceDirection: 'right',
  leadingTemplate: {
    leftEnd: '3′',
    rightForkEnd: '5′',
    templateReadDirection: 'Template read 3′ → 5′ toward the advancing fork',
  },
  leadingDaughter: {
    leftEnd: '5′',
    rightTipEnd: '3′-OH',
    synthesisDirection: '5′ → 3′ toward the advancing fork',
    mode: 'continuous',
    primerSummary: 'Single initial RNA primer at the 5′ origin of the leading strand',
  },
  laggingTemplate: {
    leftEnd: '5′',
    rightForkEnd: '3′',
    templateReadDirection: 'Template read 3′ → 5′ away from the advancing fork',
  },
  laggingDaughter: {
    fragmentForkSideEnd: '5′',
    fragmentTailEnd: '3′-OH',
    synthesisDirection: '5′ → 3′ away from the advancing fork',
    mode: 'discontinuous',
    primerSummary: 'Multiple RNA primers (one at the 5′ end of each Okazaki fragment)',
    sealingEnzyme: 'DNA ligase seals the nick after RNA primer removal and DNA gap filling',
  },
};

export const REPLICATION_TOPICS: Record<ReplicationTopicId, ReplicationTopicSpec> = {
  polarity: {
    id: 'polarity',
    buttonLabel: 'Strand polarity',
    title: 'A. Antiparallel Strand Polarity (5′ → 3′ vs 3′ → 5′)',
    badge: 'Backbone Chemistry',
    svgFocusLabel: 'Highlighting 5′ phosphate / 3′-OH ends & antiparallel templates',
    summary:
      'The two complementary strands of B-DNA run in opposite chemical directions: one runs 5′ → 3′ while its partner runs 3′ → 5′.',
    bulletPoints: [
      'Each nucleotide is joined by a covalent 3′,5′-phosphodiester bond connecting the C3′-O of one deoxyribose to the C5′-phosphate of the next.',
      'The 5′ end carries a phosphate attached to C5′; the 3′ end terminates in a free 3′-OH attached to C3′.',
      'Chemical strand polarity (5′ → 3′) is fixed by the covalent backbone—not by whether a diagram is drawn left-to-right or right-to-left.',
    ],
    examPearl:
      'In base-pairing notation, 5′-ATGC-3′ pairs antiparallel with 3′-TACG-5′ (written 5′-GCAT-3′ by standard 5′→3′ convention).',
  },
  polymerase: {
    id: 'polymerase',
    buttonLabel: 'DNA polymerase',
    title: 'B. DNA Polymerase Directionality (5′ → 3′ Only)',
    badge: 'Enzymatic Rule',
    svgFocusLabel: 'Highlighting active 3′-OH elongation sites & 5′→3′ catalysis',
    summary:
      'All known DNA polymerases synthesize new DNA strictly in the 5′ → 3′ direction by adding dNTPs to a free 3′-OH, while reading the template strand 3′ → 5′.',
    bulletPoints: [
      'Nucleophilic attack by the primer/strand free 3′-OH on the α-phosphate of an incoming dNTP forms a new phosphodiester bond and releases pyrophosphate (PPᵢ).',
      'Because DNA polymerases require a pre-existing 3′-OH, primase must first lay down a short RNA primer.',
      'High-energy PPᵢ release (followed by PPᵢ → 2 Pᵢ hydrolysis) drives synthesis forward and makes 3′ → 5′ chain growth biochemically impossible when proofreading excises a 3′ mismatch.',
    ],
    examPearl:
      'Both leading and lagging daughter strands are synthesized 5′ → 3′; DNA polymerase never synthesizes a chain in the 3′ → 5′ direction.',
  },
  leading: {
    id: 'leading',
    buttonLabel: 'Leading strand',
    title: 'C. Leading-Strand Synthesis (Continuous)',
    badge: 'Toward Fork',
    svgFocusLabel: 'Highlighting top 3′→5′ template & continuous leading strand',
    summary:
      'Because the leading template strand runs 3′ → 5′ toward the unwinding replication fork, DNA polymerase synthesizes the leading daughter strand continuously 5′ → 3′ in the same direction as fork movement.',
    bulletPoints: [
      'With the fork advancing rightward, the top template has 3′ on the left and 5′ entering the fork on the right, so the enzyme reads 3′ → 5′ rightward.',
      'Typically only one initial RNA primer is required at the 5′ start of the leading strand.',
      'As helicase unwinds more duplex ahead, the leading-strand 3′-OH tip simply continues elongating smoothly toward the fork.',
    ],
    examPearl:
      'Continuous synthesis occurs simply because template polarity permits 5′ → 3′ polymerization in the same direction as fork progression.',
  },
  lagging: {
    id: 'lagging',
    buttonLabel: 'Lagging strand',
    title: 'D. Lagging-Strand Synthesis (Discontinuous)',
    badge: 'Away From Fork',
    svgFocusLabel: 'Highlighting bottom template & discontinuous lagging synthesis',
    summary:
      'Because the lagging template runs 5′ → 3′ toward the advancing fork (3′ → 5′ away from the fork), DNA polymerase must still synthesize 5′ → 3′—meaning it moves away from the replication fork in discontinuous segments.',
    bulletPoints: [
      'Each newly exposed stretch of lagging template requires primase to synthesize a fresh RNA primer at the fork-proximal 5′ start of a new fragment.',
      'DNA polymerase extends each fragment 5′ → 3′ away from the fork until reaching the 5′ end of the preceding fragment.',
      'RNA primers are later removed and replaced with DNA (e.g., DNA Pol I / RNase H + Pol δ in eukaryotes), leaving a nick that DNA ligase seals.',
    ],
    examPearl:
      'Even on the lagging strand, every DNA segment is synthesized 5′ → 3′—never 3′ → 5′.',
  },
  okazaki: {
    id: 'okazaki',
    buttonLabel: 'Okazaki fragments',
    title: 'E. Okazaki Fragments, RNA Primers & DNA Ligase',
    badge: 'Nick Sealing',
    svgFocusLabel: 'Highlighting Okazaki fragments, multiple primers & DNA ligase nick',
    summary:
      'Okazaki fragments are short, discontinuously synthesized DNA pieces (~100–200 nt in eukaryotes; ~1,000–2,000 nt in prokaryotes) formed on the lagging strand so DNA polymerase can obey its strict 5′ → 3′ rule.',
    bulletPoints: [
      'Why they exist: DNA strands are antiparallel, yet DNA polymerase can only extend a 3′-OH (5′ → 3′ synthesis), forcing backward copying away from the fork.',
      'Each Okazaki fragment begins with its own RNA primer (at its fork-side 5′ end) and terminates at its 3′-OH end adjacent to the older fragment.',
      'Maturation requires three steps: (1) RNA primer removal, (2) DNA gap filling, and (3) covalent sealing of the remaining 3′-OH / 5′-PO₄⁻ nick by DNA ligase.',
    ],
    examPearl:
      'DNA ligase requires ATP (in eukaryotes) or NAD⁺ (in bacteria like E. coli) to seal phosphodiester nicks between adjacent Okazaki fragments.',
  },
};

export const MBBS_REPLICATION_EXAM_NOTES: string[] = [
  'DNA strands are antiparallel: one runs 5′ → 3′ and the complementary partner runs 3′ → 5′.',
  'DNA polymerases read templates 3′ → 5′ and synthesize ALL new DNA (leading and lagging) strictly 5′ → 3′.',
  'Primase (RNA polymerase) creates a short RNA primer with a free 3′-OH because DNA polymerase cannot start a chain de novo.',
  'Leading strand is synthesized continuously toward the fork; lagging strand is synthesized discontinuously away from the fork as Okazaki fragments.',
  'Okazaki fragment maturation replaces RNA primers with DNA and relies on DNA ligase to seal the covalent 3′,5′-phosphodiester nick.',
];
