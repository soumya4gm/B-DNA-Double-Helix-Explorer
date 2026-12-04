export type QuizTopicId =
  | 'base-pairing'
  | 'sugar-backbone'
  | 'polarity-replication'
  | 'grooves-recognition'
  | 'helical-forms';

export type QuizScope = 'all' | QuizTopicId;

export type PerformanceTier = 'mastery' | 'proficient' | 'developing' | 'review';

export interface QuizLandingCopy {
  tabLabel: string;
  title: string;
  subtitle: string;
  audienceDescription: string;
  topicOverviewDescription: string;
}

export interface QuizTopicMeta {
  id: QuizTopicId;
  order: number;
  shortTitle: string;
  title: string;
  description: string;
  explorerTabLabel: string;
}

export interface QuizQuestion {
  id: string;
  number: number;
  topicId: QuizTopicId;
  topicLabel: string;
  contextTag: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  takeaway: string;
}

export type QuizStage = 'intro' | 'question' | 'results';

export interface TopicPerformanceBreakdown {
  topicId: QuizTopicId;
  shortTitle: string;
  title: string;
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  skipped: number;
  percent: number;
}

export interface QuizPerformanceSummary {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  percentScore: number;
  tier: PerformanceTier;
  tierLabel: string;
  feedbackSummary: string;
  incorrectQuestionIds: string[];
  skippedQuestionIds: string[];
  missedQuestionIds: string[];
  topicBreakdown: TopicPerformanceBreakdown[];
}

export interface QuizAttemptState {
  stage: QuizStage;
  savedStage: 'question' | 'results';
  activeScope: QuizScope | null;
  currentIndex: number;
  answers: Record<string, number>;
  reviewMissedOnly: boolean;
  pendingResetConfirm: boolean;
  pendingScopeSwitch: QuizScope | null;
}

export interface QuizOptionLengthAudit {
  totalQuestions: number;
  positionCounts: [number, number, number, number];
  correctLongestCount: number;
  correctTiedOrStrictLongestCount: number;
  correctShortestCount: number;
  rankCountsFromLongest: [number, number, number, number];
  meanCorrectLength: number;
  meanDistractorLength: number;
  perQuestion: Array<{
    id: string;
    number: number;
    correctIndex: 0 | 1 | 2 | 3;
    optionLengths: [number, number, number, number];
    correctLength: number;
    maxLength: number;
    minLength: number;
    rankFromLongest: 1 | 2 | 3 | 4;
    isStrictLongest: boolean;
  }>;
}

export const QUIZ_LANDING_COPY: QuizLandingCopy = {
  tabLabel: 'Quiz & Assessment',
  title: 'DNA Knowledge Assessment',
  subtitle:
    'Test your understanding of DNA structure, molecular interactions, replication and helical organization.',
  audienceDescription:
    'Designed for university-level learners across medicine, biochemistry, biotechnology, molecular biology and biological sciences.',
  topicOverviewDescription:
    'Five topics, 20 questions, with explanations and performance feedback.',
};

export const QUIZ_TOPICS: QuizTopicMeta[] = [
  {
    id: 'base-pairing',
    order: 1,
    shortTitle: 'Base Pairing & Width',
    title: 'Base Pairing, Hydrogen Bonding & Duplex Width',
    description:
      "Chargaff's molar rules, thermal denaturation (Tm), purine–pyrimidine geometry, C1′–C1′ width, and donor–acceptor H-bonding.",
    explorerTabLabel: 'Base Pair',
  },
  {
    id: 'sugar-backbone',
    order: 2,
    shortTitle: 'Sugar & Backbone',
    title: 'Deoxyribose Sugar & Phosphodiester Backbone',
    description:
      'C1′–C5′ and O4′ atom roles, C2′-endo furanose pucker, DNA vs. RNA stability, and covalent 3′,5′-phosphodiester linkages.',
    explorerTabLabel: 'Sugar & Backbone',
  },
  {
    id: 'polarity-replication',
    order: 3,
    shortTitle: 'Polarity & Replication',
    title: 'Antiparallel Polarity & DNA Replication',
    description:
      '5′/3′ strand polarity, 5′ → 3′ polymerase catalysis, RNA primers, leading vs. lagging synthesis, and Okazaki maturation.',
    explorerTabLabel: 'Polarity & Replication',
  },
  {
    id: 'grooves-recognition',
    order: 4,
    shortTitle: 'Grooves & Recognition',
    title: 'Major & Minor Grooves & Protein Recognition',
    description:
      'Glycosidic asymmetry, A-D-A-M major-groove readout, minor-groove shape/electrostatics, and P–P vs. van der Waals width.',
    explorerTabLabel: 'Grooves & DNA Forms',
  },
  {
    id: 'helical-forms',
    order: 5,
    shortTitle: 'Helical Forms (B/A/Z)',
    title: 'DNA Helical Forms (B-DNA, A-DNA, Z-DNA) & Transitions',
    description:
      'Right- vs. left-handed geometry, bp/turn, rise, pitch, hydration/supercoiling transitions, and RNA–DNA hybrids.',
    explorerTabLabel: 'Grooves & DNA Forms',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // Topic 1: Base Pairing, Hydrogen Bonding & Duplex Width (4 questions)
  {
    id: 'q01-chargaff-tm',
    number: 1,
    topicId: 'base-pairing',
    topicLabel: 'Base Pairing & Width',
    contextTag: 'Biochemistry · Thermal Stability',
    prompt:
      'Quantitative nucleotide analysis of a purified linear double-stranded DNA genome reveals that adenine accounts for 21% of all bases. What percentage of guanine does this duplex contain, and how would its melting temperature (Tm) compare to a genome of identical length containing 34% adenine under the same ionic strength?',
    options: [
      '29% guanine; higher Tm due to higher G≡C content (58% vs. 32%)',
      '21% guanine; lower Tm because A=T base stacking stabilizes the duplex more strongly',
      '29% guanine; identical Tm because both genomes share the exact same duplex length',
      '58% guanine; higher Tm due solely to stronger covalent bonds within purine rings',
    ],
    correctIndex: 0,
    explanation:
      "By Chargaff's rules for double-stranded DNA, A = T and G = C. If A = 21%, then T = 21% (A+T = 42%), leaving G+C = 58% and G = 29%. A genome with 34% A has A+T = 68% and only 32% G+C. Regions enriched in G≡C exhibit higher Tm because each G≡C pair forms three Watson–Crick hydrogen bonds (vs. two in A=T) and provides stronger aromatic π–π base-stacking stabilization.",
    takeaway:
      'Higher G≡C content raises DNA melting temperature (Tm) via three H-bonds per pair and stronger base stacking.',
  },
  {
    id: 'q02-c1-width-sterics',
    number: 2,
    topicId: 'base-pairing',
    topicLabel: 'Base Pairing & Width',
    contextTag: 'Structural Biology · Replication Fidelity',
    prompt:
      'During DNA synthesis, why do replicative DNA polymerases strongly reject purine–purine (e.g., A–G) and pyrimidine–pyrimidine (e.g., C–T) mismatches inside the active-site binding pocket?',
    options: [
      'Bicyclic purines cannot adopt an anti conformation around the C1′–N9 glycosidic bond inside the polymerase pocket',
      'Purine + pyrimidine keeps C1′–C1′ near ~10.85 Å; purine–purine is too wide and pyrimidine–pyrimidine too narrow',
      'Pyrimidine–pyrimidine pairs form four coplanar hydrogen bonds that compress helical pitch and stall polymerase translocation',
      'Mismatched purine–purine pairs trigger spontaneous hydrolysis of the incoming dNTP triphosphate before base pairing begins',
    ],
    correctIndex: 1,
    explanation:
      'Pairing one bicyclic purine (A or G, two rings) with one monocyclic pyrimidine (T or C, one ring) keeps the C1′–C1′ separation near ~10.85 Å so the two sugar-phosphate backbones remain uniformly spaced. A purine–purine pair exceeds this width and clashes sterically, whereas a pyrimidine–pyrimidine pair leaves too narrow a span and disrupts active-site geometry.',
    takeaway:
      'Every Watson–Crick pair combines one purine and one pyrimidine to hold C1′–C1′ near ~10.85 Å.',
  },
  {
    id: 'q03-hbond-anatomy',
    number: 3,
    topicId: 'base-pairing',
    topicLabel: 'Base Pairing & Width',
    contextTag: 'Molecular Structure · Watson–Crick Geometry',
    prompt:
      'When comparing a canonical G≡C pair to an A=T pair at physiological pH, which chemical feature specifically accounts for the third Watson–Crick hydrogen bond in G≡C?',
    options: [
      'The guanine N7 ring nitrogen donating a hydrogen atom to the cytosine N4 exocyclic amino group',
      'The cytosine C5 ring carbon accepting an interstrand lone pair directly from guanine O6',
      'Guanine’s C2 exocyclic amino (N2–H) donating an H-bond to cytosine’s C2 carbonyl (O2)',
      'The thymine C5 methyl substituent forming a steric dipole barrier across the major groove',
    ],
    correctIndex: 2,
    explanation:
      'In a canonical G≡C pair, the three Watson–Crick hydrogen bonds are G(O6)···C(N4–H), G(N1–H)···C(N3), and G(N2–H)···C(O2). Adenine lacks a C2 exocyclic amino group (it has a nonpolar C2–H instead), so A=T forms only two Watson–Crick hydrogen bonds: A(N6–H)···T(O4) and A(N1)···T(N3–H).',
    takeaway:
      'Guanine’s C2–NH₂ donor paired with cytosine’s C2=O acceptor supplies the third Watson–Crick H-bond.',
  },
  {
    id: 'q04-glycosidic-pcr-application',
    number: 4,
    topicId: 'base-pairing',
    topicLabel: 'Base Pairing & Width',
    contextTag: 'Biotechnology · Primer Design & Chemistry',
    prompt:
      'In designing two 22-nt PCR primers targeting different exons of the same gene, Primer Set 1 has 64% G≡C content while Primer Set 2 has 36% G≡C content. Assuming identical primer length and buffer salt concentration, which design prediction is accurate?',
    options: [
      'Primer Set 2 has a higher Tm because thymine forms C1′–N9 glycosidic linkages that resist thermal denaturation',
      'Both primer sets require identical annealing temperatures because equal 22-nt length fixes duplex stability',
      'Primer Set 1 adopts a narrower C1′–C1′ width (~8.5 Å) than Primer Set 2 (~12.5 Å) across its G≡C pairs',
      'Primer Set 1 requires a higher annealing temperature due to three H-bonds per G≡C pair and stronger stacking',
    ],
    correctIndex: 3,
    explanation:
      'At equal length and salt concentration, higher G≡C percentage raises duplex thermal stability (Tm) and annealing temperature because each G≡C pair has three hydrogen bonds (including the G(N2–H)···C(O2) bond) and stronger base stacking. Both A=T and G≡C maintain essentially the same ~10.85 Å C1′–C1′ span, and pyrimidines (T, C) attach via N1 (not N9) to C1′.',
    takeaway:
      'GC-rich DNA segments elevate Tm and annealing temperature while preserving the uniform ~10.85 Å C1′–C1′ duplex width.',
  },

  // Topic 2: Deoxyribose Sugar & Phosphodiester Backbone (4 questions)
  {
    id: 'q05-deoxyribose-atoms',
    number: 5,
    topicId: 'sugar-backbone',
    topicLabel: 'Sugar & Backbone',
    contextTag: 'Carbohydrate Chemistry · Nucleotide Anatomy',
    prompt:
      'In β-D-2′-deoxyribofuranose within DNA, which combination correctly assigns the chemical attachment roles of the numbered ring and exocyclic atoms?',
    options: [
      'C2′ forms the N-glycosidic bond to the base, C1′ bears 2′-H, O4′ links directly to phosphate, and C3′ sits outside the ring',
      'C1′ binds the base, C2′ bears 2′-H (no 2′-OH), C3′ carries the 3′-OH elongation site, and C5′ links to phosphate via O5′',
      'C5′ lies inside the five-membered furanose ring bridged to O4′, while C1′ bears the free 3′-OH required by DNA polymerase',
      'C4′ forms the glycosidic linkage to purine N9, while C1′ attaches through O5′ to the upstream 3′-phosphate group',
    ],
    correctIndex: 1,
    explanation:
      'In 2′-deoxyribose: C1′ bonds to N9 of purines or N1 of pyrimidines; C2′ carries two hydrogens (lacking the 2′-OH of ribose); C3′ bears the 3′-OH esterified in phosphodiester elongation; C4′ closes the ring with the ether oxygen O4′ and carries the exocyclic C5′ carbon; and C5′ connects to phosphate through O5′.',
    takeaway:
      'C1′ anchors the base, C2′ defines DNA (2′-H), C3′ enables elongation (3′-OH), O4′ bridges C1′–C4′, and C5′ carries the 5′-phosphate.',
  },
  {
    id: 'q06-sugar-pucker',
    number: 6,
    topicId: 'sugar-backbone',
    topicLabel: 'Sugar & Backbone',
    contextTag: 'Stereochemistry · Furanose Conformation',
    prompt:
      'Why is the furanose ring in canonical B-DNA non-planar and typically in the C2′-endo conformation rather than flat?',
    options: [
      'C2′-endo puckering pushes C3′ outward so DNA’s 2′-OH can form a stabilizing intrastrand hydrogen bond with ring oxygen O4′',
      'A planar furanose ring would cleave the covalent C4′–O4′ ether bond and invert antiparallel 5′ → 3′ strand polarity',
      'Puckering relieves ring strain; C2′-endo displaces C2′ toward the C5′/base face to support B-DNA backbone spacing',
      'C2′-endo draws adjacent intrastrand phosphates closer (~5.9 Å) than C3′-endo (~7.0 Å), generating A-DNA',
    ],
    correctIndex: 2,
    explanation:
      'A five-membered furanose ring puckers out of plane to minimize steric eclipsing between ring substituents. In B-DNA’s characteristic C2′-endo pucker (pseudorotation phase P ≈ 153°), C2′ projects toward the same side (endo) as C5′ and the nitrogenous base, spacing intrastrand phosphates farther apart (~7.0 Å) than the C3′-endo pucker typical of RNA and A-DNA (~5.9 Å).',
    takeaway:
      'B-DNA prefers C2′-endo pucker (C2′ toward the C5′/base face), relieving steric strain and setting canonical backbone geometry.',
  },
  {
    id: 'q07-rna-alkaline-hydrolysis',
    number: 7,
    topicId: 'sugar-backbone',
    topicLabel: 'Sugar & Backbone',
    contextTag: 'Biotechnology & Biochemistry · Chemical Stability',
    prompt:
      'During plasmid purification or RNA/DNA separation under strongly alkaline conditions (high pH), RNA strands rapidly fragment while double-stranded DNA separates cleanly into intact single strands. What explains this selective stability?',
    options: [
      'Deprotonated RNA 2′-O⁻ attacks its adjacent phosphodiester phosphorus intramolecularly, whereas DNA lacks a 2′-OH',
      'DNA’s thymine C5 methyl substituents repel hydroxide ions from attacking the phosphodiester backbone',
      'Ribonucleotides have intrinsically weaker covalent 3′,5′-phosphodiester bonds due to C2′-endo furanose strain in RNA',
      'Alkali selectively hydrolyzes purine N-glycosidic bonds in RNA while leaving pyrimidine C1′–N1 bonds intact in DNA',
    ],
    correctIndex: 0,
    explanation:
      'The ribose 2′-OH group sits directly adjacent to the 3′,5′-phosphodiester bond. Under alkaline conditions, deprotonation generates a nucleophilic 2′-O⁻ alkoxide that attacks the phosphorus center to form a 2′,3′-cyclic phosphate intermediate, cleaving the RNA backbone. Because DNA lacks a 2′-OH at C2′, it resists alkaline hydrolysis while its strands cleanly denature.',
    takeaway:
      'Absence of the reactive 2′-OH makes DNA chemically resistant to alkaline hydrolysis compared with RNA.',
  },
  {
    id: 'q08-covalent-vs-hbond',
    number: 8,
    topicId: 'sugar-backbone',
    topicLabel: 'Sugar & Backbone',
    contextTag: 'Molecular Architecture · Bond Hierarchy',
    prompt:
      'Thermal denaturation at 95 °C separates a human DNA duplex into complementary single strands without reducing the molecular weight of either individual polynucleotide chain. Which statement explains this observation?',
    options: [
      'Heat reversibly breaks 3′,5′-phosphodiester bonds selectively at A=T steps and reforms them symmetrically upon cooling',
      'Hydrogen bonds linking Sugar 3′-O to Phosphorus (O3′–P) remain stronger at 95 °C than covalent N-glycosidic linkages',
      'Thermal denaturation strips the minor-groove spine of hydration without disrupting Watson–Crick hydrogen bonds',
      'Heat disrupts weak interstrand H-bonds and stacking while leaving covalent 3′,5′-phosphodiester backbones intact',
    ],
    correctIndex: 3,
    explanation:
      'Adjacent nucleotides within each strand are joined by strong covalent 3′,5′-phosphodiester bonds (Sugar 3′-O — P — O-5′ Sugar), which resist mild thermal denaturation at 95 °C. By contrast, Watson–Crick hydrogen bonds (~2–5 kcal/mol per bond) and base-stacking interactions holding the two strands together are non-covalent and reversible upon heating and cooling.',
    takeaway:
      'Covalent 3′,5′-phosphodiester bonds maintain strand continuity, whereas non-covalent H-bonds and stacking allow reversible strand separation.',
  },

  // Topic 3: Antiparallel Polarity & DNA Replication (4 questions)
  {
    id: 'q09-antiparallel-sequence',
    number: 9,
    topicId: 'polarity-replication',
    topicLabel: 'Polarity & Replication',
    contextTag: 'Molecular Biology · Strand Directionality',
    prompt:
      'A single-stranded DNA template segment has the sequence 3′-TACCGA-5′. Following Watson–Crick base pairing and standard antiparallel polarity, what is the sequence of the newly synthesized complementary DNA strand written in standard 5′ → 3′ convention?',
    options: [
      '5′-TCGGTA-3′',
      '5′-ATGGCT-3′',
      '5′-AUGGCU-3′',
      '5′-TACCGA-3′',
    ],
    correctIndex: 1,
    explanation:
      'Complementary DNA strands are antiparallel: a template running 3′-TACCGA-5′ pairs base-for-base from left to right with a nascent DNA strand running 5′-ATGGCT-3′ (T pairs with A, A with T, C with G, G with C). Option A reverses the complementary bases (3′→5′ written backward), Option C uses RNA uracil (U), and Option D copies the uncomplemented template sequence.',
    takeaway:
      'Always pair antiparallel strands position-by-position: 3′-TACCGA-5′ template yields 5′-ATGGCT-3′ DNA.',
  },
  {
    id: 'q10-polymerase-mechanism-ddntp',
    number: 10,
    topicId: 'polarity-replication',
    topicLabel: 'Polarity & Replication',
    contextTag: 'Biochemistry & Biotechnology · Catalysis & Sequencing',
    prompt:
      'Why does incorporation of a 2′,3′-dideoxynucleoside triphosphate (ddNTP) in Sanger sequencing—or chain-terminating nucleoside analogs lacking a 3′-OH—immediately halt DNA polymerase elongation?',
    options: [
      'Lacking a 2′-OH prevents incoming dNTPs from forming Watson–Crick hydrogen bonds with complementary template bases',
      'DNA polymerase reverses to 3′ → 5′ synthesis whenever the growing primer terminus loses a free 3′-hydroxyl group',
      'Elongation requires nucleophilic attack by a free 3′-OH on the incoming dNTP α-phosphate to form a phosphodiester bond',
      'Without a 3′-OH, released inorganic pyrophosphate (PPᵢ) covalently blocks the 5′-phosphate of the opposing template',
    ],
    correctIndex: 2,
    explanation:
      'All DNA polymerases catalyze (DNA)ₙ–3′-OH + dNTP → (DNA)ₙ₊₁–3′-OH + PPᵢ. The free 3′-hydroxyl group is the nucleophile that attacks the α-phosphate of the incoming dNTP, releasing pyrophosphate (subsequently hydrolyzed by pyrophosphatase to drive synthesis forward). Once a nucleotide lacking a 3′-OH is incorporated, further 5′ → 3′ elongation is chemically blocked.',
    takeaway:
      'DNA polymerase relies on a free 3′-OH nucleophile attacking the dNTP α-phosphate; loss of 3′-OH terminates synthesis.',
  },
  {
    id: 'q11-leading-vs-lagging',
    number: 11,
    topicId: 'polarity-replication',
    topicLabel: 'Polarity & Replication',
    contextTag: 'Replication Mechanics · Fork Geometry',
    prompt:
      'At an advancing replication fork, why must the lagging daughter strand be synthesized discontinuously as Okazaki fragments while the leading strand is synthesized continuously?',
    options: [
      'Antiparallel templates force lagging synthesis to restart 5′ → 3′ away from the fork because polymerases only build 5′ → 3′',
      'Lagging-strand DNA polymerases synthesize DNA in the 3′ → 5′ direction and stall whenever helicase unwinds another helical turn',
      'Leading-strand synthesis needs no RNA primer because primase recognizes only the lagging template strand',
      'Interstrand hydrogen bonds re-anneal rapidly behind the fork, nucleolytically cleaving nascent DNA into 150-nt segments',
    ],
    correctIndex: 0,
    explanation:
      'Because parental DNA strands are antiparallel and ALL DNA polymerases synthesize strictly 5′ → 3′ (reading templates 3′ → 5′), the leading strand grows continuously toward the unwinding fork from an initial RNA primer. On the opposite template (oriented 3′ → 5′ away from the fork), primase must repeatedly lay down short RNA primers so polymerase can extend each Okazaki fragment 5′ → 3′ away from the fork.',
    takeaway:
      'Both leading and lagging strands grow strictly 5′ → 3′; antiparallel templates force discontinuous restarts on the lagging strand.',
  },
  {
    id: 'q12-okazaki-maturation',
    number: 12,
    topicId: 'polarity-replication',
    topicLabel: 'Polarity & Replication',
    contextTag: 'Enzymology · Lagging-Strand Maturation',
    prompt:
      'In a cellular mutant with severely reduced DNA ligase activity, Okazaki fragments undergo RNA primer removal and DNA gap filling normally, yet nascent lagging-strand DNA remains fragmented upon alkaline denaturation. Which chemical defect persists?',
    options: [
      'Retention of unexcised ribonucleotide primers because DNA ligase performs 5′ → 3′ RNA primer hydrolysis',
      'Failure of replicative primase to synthesize initiating RNA primers along the lagging-strand template',
      'Inability of DNA polymerase to hydrolyze inorganic pyrophosphate (PPᵢ) during nucleotide extension',
      'Unsealed single-strand backbone nicks between adjacent 3′-OH and 5′-PO₄⁻ ends in gap-filled DNA',
    ],
    correctIndex: 3,
    explanation:
      'Okazaki fragment maturation proceeds through three sequential events: (1) RNA primer removal, (2) DNA polymerase gap filling using the upstream fragment’s 3′-OH, and (3) covalent sealing of the remaining nick between the 3′-OH and 5′-PO₄⁻ ends by DNA ligase (consuming ATP in eukaryotes or NAD⁺ in bacteria). Without DNA ligase, gaps are filled by H-bonded DNA, but covalent backbone nicks remain.',
    takeaway:
      'DNA ligase seals the covalent 3′,5′-phosphodiester nick between adjacent 3′-OH and 5′-PO₄⁻ termini after RNA primer replacement.',
  },

  // Topic 4: Major & Minor Grooves & Protein Recognition (4 questions)
  {
    id: 'q13-groove-asymmetry-widths',
    number: 13,
    topicId: 'grooves-recognition',
    topicLabel: 'Grooves & Recognition',
    contextTag: 'Helix Geometry · Quantitative Measurements',
    prompt:
      'Which statement accurately explains both the geometric origin of B-DNA’s major and minor grooves and the difference between cross-strand P–P separation and accessible groove width?',
    options: [
      'Because bicyclic purines are wider than pyrimidines, purine tracts create ~20 Å major grooves and ~3.4 Å minor grooves',
      'Cross-strand P–P separation equals the ~20 Å outer helix diameter across both grooves because phosphates have zero radius',
      'Asymmetric ~140° glycosidic bonds make the major groove wider (~17.5 Å P–P; ~11–12 Å VDW) than the minor (~12.9 Å P–P; ~5–6 Å VDW)',
      'The minor groove is wider in B-DNA (~17.5 Å P–P) than the major groove (~12.9 Å P–P), exposing thymine C5 methyl groups',
    ],
    correctIndex: 2,
    explanation:
      'In canonical B-DNA, the glycosidic bonds attaching bases to their sugars sit at an asymmetric ~140° angle rather than collinearly at 180°. This places the backbones closer across the minor-groove side (~12.9 Å P–P; ~5–6 Å accessible width after subtracting van der Waals phosphate radii) and farther apart across the major-groove side (~17.5 Å P–P; ~11–12 Å accessible width), while total outer helix diameter is ~20 Å.',
    takeaway:
      'Asymmetric ~140° glycosidic bonds produce wide major and narrow minor grooves; P–P distance exceeds van der Waals groove clearance.',
  },
  {
    id: 'q14-major-groove-code',
    number: 14,
    topicId: 'grooves-recognition',
    topicLabel: 'Grooves & Recognition',
    contextTag: 'Protein–DNA Interaction · Chemical Readout',
    prompt:
      'A transcription factor inserts an α-helix into the major groove to distinguish all four Watson–Crick base-pair orientations (A–T, T–A, G–C, C–G). Using the 4-position major-groove code (A = acceptor, D = donor, M = thymine C5–CH₃, H = cytosine C5–H), which assignment is correct?',
    options: [
      'A–T displays A-A-D-H and T–A displays A-D-A-M because both expose a thymine C5-methyl group at position 1',
      'A–T is A-D-A-M and G–C is A-A-D-H, while strand reversal flips each code symmetrically (T–A = M-A-D-A; C–G = H-D-A-A)',
      'G–C and C–G display the identical A-D-A-H pattern across the major groove and require minor-groove readout to tell apart',
      'Position M represents a guanine N7 methyl donor, whereas position H represents an adenine C2 exocyclic hydroxyl group',
    ],
    correctIndex: 1,
    explanation:
      'Reading left-to-right across the floor of the major groove: A–T presents A (adenine N7), D (adenine N6–H), A (thymine O4), M (thymine C5–CH₃) → A-D-A-M; T–A reverses to M-A-D-A. G–C presents A (guanine N7), A (guanine O6), D (cytosine N4–H), H (cytosine C5–H) → A-A-D-H; C–G reverses to H-D-A-A. Every one of the four orientations is uniquely distinguishable.',
    takeaway:
      'Unique major-groove patterns (A-D-A-M, M-A-D-A, A-A-D-H, H-D-A-A) let α-helices unambiguously read DNA sequence without strand melting.',
  },
  {
    id: 'q15-minor-groove-readout',
    number: 15,
    topicId: 'grooves-recognition',
    topicLabel: 'Grooves & Recognition',
    contextTag: 'Structural Recognition · Minor Groove',
    prompt:
      'Although the minor groove cannot reliably distinguish A–T from T–A by base-edge functional groups alone, it still plays an essential role in protein and small-molecule binding. Which combination accurately describes minor-groove recognition?',
    options: [
      'It lacks any hydrogen-bond donors or acceptors and engages proteins exclusively via hydrophobic thymine C5-methyl pockets',
      'It displays the inverted 4-position A-D-A-M recognition array so zinc fingers distinguish A–T from T–A directly there',
      'It widens beyond the major groove across AT-rich tracts, letting α-helices dock flatly without inducing any DNA backbone bending',
      'It senses G≡C via guanine’s C2–NH₂ donor and pairs N3/O2 acceptors with groove narrowing, bending, and negative potential',
    ],
    correctIndex: 3,
    explanation:
      'On the minor-groove floor, A–T and T–A both display two acceptors (purine N3 and pyrimidine O2) and appear chemically nearly symmetric. However, G≡C/C–G pairs project guanine’s exocyclic C2-amino (N2–H) donor into the center of the minor groove, letting proteins and drugs distinguish G≡C from A=T. Narrow AT-rich minor grooves also exhibit intensified negative electrostatic potential exploited by histone arginines, TBP (which bends the TATA box), and minor-groove binders (netropsin, DAPI, Hoechst 33258).',
    takeaway:
      'The minor groove integrates chemical readout (notably guanine C2–NH₂) with shape, bending, and negative electrostatic potential.',
  },
  {
    id: 'q16-cpg-methylation-application',
    number: 16,
    topicId: 'grooves-recognition',
    topicLabel: 'Grooves & Recognition',
    contextTag: 'Epigenetics & Gene Regulation · Groove Chemistry',
    prompt:
      'In mammalian CpG islands, DNA methyltransferases convert cytosine to 5-methylcytosine by adding a –CH₃ group to cytosine C5. How does this epigenetic modification alter major-groove recognition without disrupting Watson–Crick base pairing?',
    options: [
      'Adds a hydrophobic –CH₃ at major-groove position H (cytosine C5), altering factor readout while keeping G≡C pairing intact',
      'Removes guanine’s exocyclic C2–NH₂ hydrogen donor inside the minor groove, converting methylated G≡C pairs to two H-bonds',
      'Switches cytosine’s glycosidic bond from N1 to N9, forcing every methylated CpG step permanently into left-handed Z-DNA',
      'Crosslinks adjacent cytosine C5 carbons across strands, blocking covalent 3′,5′-phosphodiester bond synthesis during S phase',
    ],
    correctIndex: 0,
    explanation:
      'Cytosine C5 faces outward into the major groove (the H position of G–C = A-A-D-H) and does not participate in the three Watson–Crick hydrogen bonds (N4, N3, O2). Methylating C5 places a hydrophobic methyl group into the major groove—chemically resembling thymine’s C5–CH₃—which alters recognition by transcription factors and methyl-CpG-binding proteins without breaking G≡C pairing.',
    takeaway:
      'Cytosine C5 methylation modifies the major-groove steric/hydrophobic landscape for gene regulation while preserving G≡C H-bonding.',
  },

  // Topic 5: DNA Helical Forms (B-DNA, A-DNA, Z-DNA) & Structural Transitions (4 questions)
  {
    id: 'q17-bdna-vs-adna-hybrids',
    number: 17,
    topicId: 'helical-forms',
    topicLabel: 'Helical Forms (B/A/Z)',
    contextTag: 'RNA–DNA Hybrids · Helical Geometry',
    prompt:
      'Why do double-stranded RNA duplexes and RNA–DNA hybrids (such as those formed inside RNA polymerase active sites or R-loops) adopt an A-form conformation (~11 bp/turn, ~2.6 Å rise) rather than canonical B-DNA (~10.5 bp/turn, ~3.4 Å rise)?',
    options: [
      'Uracil lacks a C5 methyl substituent, forcing the helix to invert handedness into a tight left-handed zigzag conformation',
      'Ribose 2′-OH favors C3′-endo pucker over B-DNA C2′-endo, yielding a shorter, wider right-handed A-form helix',
      'A-form RNA–DNA hybrids lock into C2′-endo sugar pucker, flattening the major groove outward',
      'Hydration loss cleaves the furanose O4′ ether oxygen, stretching axial base-pair rise from ~2.6 Å up to ~3.7 Å',
    ],
    correctIndex: 1,
    explanation:
      'In RNA, the 2′-hydroxyl group experiences steric hindrance in the B-DNA C2′-endo conformation and strongly stabilizes the C3′-endo sugar pucker. C3′-endo pucker pulls adjacent backbone phosphates closer (~5.9 Å) and tilts the base pairs, producing the shorter, wider right-handed A-form helix (~11 bp/turn, ~2.6 Å axial rise, ~28 Å pitch)—the same geometry induced in DNA upon dehydration.',
    takeaway:
      'Ribose 2′-OH favors C3′-endo pucker, driving dsRNA and RNA–DNA hybrids into shorter, wider right-handed A-form geometry.',
  },
  {
    id: 'q18-zdna-structure-sequence',
    number: 18,
    topicId: 'helical-forms',
    topicLabel: 'Helical Forms (B/A/Z)',
    contextTag: 'Non-Canonical DNA · Z-DNA Architecture',
    prompt:
      'Which combination of sequence composition, mechanical environment, and helical parameters characterizes Z-DNA?',
    options: [
      'AT-rich homopolymer tracts in hydrated physiological buffer forming a wide right-handed helix (~11 bp/turn, ~2.6 Å rise)',
      'Random-sequence genomic DNA in low salt forming a left-handed helix (~10.5 bp/turn, ~3.4 Å rise) with equal grooves',
      'Alternating GC repeats permanently stabilized by covalent crosslinks joining cytosine C5 to backbone phosphate oxygens',
      'Alternating CG repeats under high salt or negative supercoiling (~12 bp/turn, ~3.7 Å rise, left-handed zigzag)',
    ],
    correctIndex: 3,
    explanation:
      'Z-DNA is a slimmer left-handed double helix (~12 bp/turn, ~3.7 Å rise per bp, ~44 Å helical pitch) named for its characteristic zigzag sugar-phosphate backbone (alternating syn-purine and anti-pyrimidine glycosidic conformations). It forms transiently in vivo in alternating purine–pyrimidine tracts such as (CG)ₙ repeats under negative supercoiling (e.g., behind moving RNA polymerase) or high salt.',
    takeaway:
      'Z-DNA is a left-handed, zigzag-backbone helix (~12 bp/turn, ~44 Å pitch) favored by alternating CG repeats and negative supercoiling.',
  },
  {
    id: 'q19-dynamic-transitions',
    number: 19,
    topicId: 'helical-forms',
    topicLabel: 'Helical Forms (B/A/Z)',
    contextTag: 'Structural Dynamics · Conformational Plasticity',
    prompt:
      'Which statement best captures the biological relationship among B-DNA, A-DNA, and Z-DNA within cellular genomes?',
    options: [
      'Three chemically separate polymers built by distinct replicative DNA polymerases during nuclear S phase',
      'Permanent genomic conformers; once Z-DNA forms under supercoiling, it cannot revert back to B-DNA',
      'Reversible conformations of one duplex tuned by hydration, salt, supercoiling, or protein binding',
      'A-DNA predominates in hydrated chromatin chromosomes, while B-DNA occurs mainly in dried crystals',
    ],
    correctIndex: 2,
    explanation:
      'B-DNA, A-DNA, and Z-DNA are not unrelated molecules: a single Watson–Crick duplex can undergo local, reversible B ↔ A or B ↔ Z structural transitions driven by hydration changes, ion screening, torsional stress (negative supercoiling), RNA–DNA pairing, or protein binding. Physiological hydrated DNA is predominantly B-form, with localized A-like and Z-DNA segments occurring dynamically.',
    takeaway:
      'B-, A-, and Z-DNA are reversible conformational states of a single DNA duplex tuned by local environment and supercoiling.',
  },
  {
    id: 'q20-experimental-form-transition',
    number: 20,
    topicId: 'helical-forms',
    topicLabel: 'Helical Forms (B/A/Z)',
    contextTag: 'Biophysics & Molecular Genetics · Integrated Reasoning',
    prompt:
      'A biochemist studies two synthetic 24-bp DNA duplexes in solution: Duplex X is 5′-(CG)₁₂-3′ and Duplex Y is a balanced mixed-sequence fragment. Raising NaCl to 4 M inverts the circular dichroism spectrum of Duplex X (indicating a right-to-left handedness switch), whereas lowering relative humidity with ethanol shifts Duplex Y to a shorter, wider right-handed conformation. Which transitions occurred?',
    options: [
      'Duplex X shifted B → left-handed Z-DNA (~12 bp/turn); Duplex Y shifted B → right-handed A-DNA (~11 bp/turn, ~2.6 Å rise)',
      'Duplex X shifted B → right-handed A-DNA (~11 bp/turn); Duplex Y shifted B → left-handed Z-DNA (~44 Å helical pitch)',
      'Both duplexes melted into single-stranded coils because high salt and ethanol cleave Watson–Crick hydrogen bonds',
      'Duplex X stabilized canonical right-handed B-DNA (~35.7 Å pitch); Duplex Y converted to a left-handed triple helix',
    ],
    correctIndex: 0,
    explanation:
      'High ionic strength (e.g., 4 M NaCl) shields interstrand phosphate repulsion along the tighter zigzag backbone of alternating purine–pyrimidine (CG)ₙ sequences, driving the reversible right-handed B-DNA → left-handed Z-DNA transition. By contrast, dehydrating mixed-sequence DNA lowers water activity around the minor-groove spine of hydration and promotes the right-handed B-DNA → shorter, wider A-DNA transition.',
    takeaway:
      'High salt + alternating CG repeats favor left-handed Z-DNA, whereas dehydration drives right-handed B → A helical compaction.',
  },
];

export function getQuestionsForScope(scope: QuizScope): QuizQuestion[] {
  if (scope === 'all') {
    return QUIZ_QUESTIONS;
  }
  return QUIZ_QUESTIONS.filter((q) => q.topicId === scope);
}

export function evaluateQuizPerformance(
  questions: readonly QuizQuestion[],
  answers: Readonly<Record<string, number>>,
): QuizPerformanceSummary {
  const totalQuestions = questions.length;
  let answeredCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  const incorrectQuestionIds: string[] = [];
  const skippedQuestionIds: string[] = [];
  const missedQuestionIds: string[] = [];

  const topicMap = new Map<
    QuizTopicId,
    { total: number; answered: number; correct: number; incorrect: number; skipped: number }
  >();

  for (const q of questions) {
    const bucket = topicMap.get(q.topicId) ?? {
      total: 0,
      answered: 0,
      correct: 0,
      incorrect: 0,
      skipped: 0,
    };
    bucket.total += 1;

    const chosen = answers[q.id];
    if (typeof chosen === 'number') {
      answeredCount += 1;
      bucket.answered += 1;
      if (chosen === q.correctIndex) {
        correctCount += 1;
        bucket.correct += 1;
      } else {
        incorrectCount += 1;
        bucket.incorrect += 1;
        incorrectQuestionIds.push(q.id);
        missedQuestionIds.push(q.id);
      }
    } else {
      skippedCount += 1;
      bucket.skipped += 1;
      skippedQuestionIds.push(q.id);
      missedQuestionIds.push(q.id);
    }

    topicMap.set(q.topicId, bucket);
  }

  const percentScore =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  let tier: PerformanceTier;
  let tierLabel: string;
  let feedbackSummary: string;

  if (percentScore >= 85) {
    tier = 'mastery';
    tierLabel = 'Strong Mastery';
    feedbackSummary =
      'Excellent command across base-pair stereochemistry, backbone chemistry, replication mechanics, and helical organization.';
  } else if (percentScore >= 70) {
    tier = 'proficient';
    tierLabel = 'Solid Understanding';
    feedbackSummary =
      'Strong grasp of core DNA principles. Review any incorrect or skipped topics in the explorer tabs to sharpen quantitative and mechanistic edge cases.';
  } else if (percentScore >= 50) {
    tier = 'developing';
    tierLabel = 'Developing Fluency';
    feedbackSummary =
      'Foundational concepts are emerging. Revisit lower-scoring topic modules, address any skipped questions, and compare explanations alongside the 3D helix model.';
  } else {
    tier = 'review';
    tierLabel = 'Focused Review Recommended';
    feedbackSummary =
      'Use the interactive Base Pair, Sugar & Backbone, Polarity & Replication, and Grooves & DNA Forms tabs before retaking the assessment.';
  }

  const topicBreakdown: TopicPerformanceBreakdown[] = QUIZ_TOPICS.filter((meta) =>
    topicMap.has(meta.id),
  ).map((meta) => {
    const stats = topicMap.get(meta.id)!;
    return {
      topicId: meta.id,
      shortTitle: meta.shortTitle,
      title: meta.title,
      total: stats.total,
      answered: stats.answered,
      correct: stats.correct,
      incorrect: stats.incorrect,
      skipped: stats.skipped,
      percent: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    };
  });

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    incorrectCount,
    skippedCount,
    percentScore,
    tier,
    tierLabel,
    feedbackSummary,
    incorrectQuestionIds,
    skippedQuestionIds,
    missedQuestionIds,
    topicBreakdown,
  };
}

export function createInitialQuizAttemptState(): QuizAttemptState {
  return {
    stage: 'intro',
    savedStage: 'question',
    activeScope: null,
    currentIndex: 0,
    answers: {},
    reviewMissedOnly: false,
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function hasSavedQuizProgress(state: QuizAttemptState): boolean {
  if (state.activeScope === null) return false;
  return (
    Object.keys(state.answers).length > 0 ||
    state.currentIndex > 0 ||
    state.savedStage === 'results'
  );
}

export function navigateToTopicsPreservingAttempt(state: QuizAttemptState): QuizAttemptState {
  return {
    ...state,
    stage: 'intro',
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function continueQuizAttempt(state: QuizAttemptState): QuizAttemptState {
  if (state.activeScope === null) return state;
  return {
    ...state,
    stage: state.savedStage,
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function requestStartOrSwitchQuizScope(
  state: QuizAttemptState,
  targetScope: QuizScope,
): QuizAttemptState {
  if (state.activeScope === targetScope) {
    return continueQuizAttempt(state);
  }
  if (state.activeScope !== null && Object.keys(state.answers).length > 0) {
    return {
      ...state,
      pendingScopeSwitch: targetScope,
      pendingResetConfirm: false,
    };
  }
  return {
    stage: 'question',
    savedStage: 'question',
    activeScope: targetScope,
    currentIndex: 0,
    answers: {},
    reviewMissedOnly: false,
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function requestResetQuizAttempt(state: QuizAttemptState): QuizAttemptState {
  if (Object.keys(state.answers).length > 0 || state.savedStage === 'results') {
    return {
      ...state,
      pendingResetConfirm: true,
      pendingScopeSwitch: null,
    };
  }
  return confirmResetQuizAttempt(state);
}

export function confirmResetQuizAttempt(
  state: QuizAttemptState,
  overrideScope?: QuizScope,
): QuizAttemptState {
  const nextScope = overrideScope ?? state.pendingScopeSwitch ?? state.activeScope ?? 'all';
  return {
    stage: 'question',
    savedStage: 'question',
    activeScope: nextScope,
    currentIndex: 0,
    answers: {},
    reviewMissedOnly: false,
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function cancelQuizConfirmation(state: QuizAttemptState): QuizAttemptState {
  return {
    ...state,
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function selectQuizOption(
  state: QuizAttemptState,
  questionId: string,
  optionIndex: number,
): QuizAttemptState {
  if (typeof state.answers[questionId] === 'number') {
    return state;
  }
  return {
    ...state,
    answers: { ...state.answers, [questionId]: optionIndex },
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function setQuizQuestionIndex(
  state: QuizAttemptState,
  nextIndex: number,
  totalQuestions: number,
): QuizAttemptState {
  const clamped = Math.max(0, Math.min(Math.max(0, totalQuestions - 1), nextIndex));
  return {
    ...state,
    stage: 'question',
    savedStage: 'question',
    currentIndex: clamped,
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function finishQuizToResults(state: QuizAttemptState): QuizAttemptState {
  return {
    ...state,
    stage: 'results',
    savedStage: 'results',
    pendingResetConfirm: false,
    pendingScopeSwitch: null,
  };
}

export function auditQuizOptionLengths(
  questions: readonly QuizQuestion[] = QUIZ_QUESTIONS,
): QuizOptionLengthAudit {
  const positionCounts: [number, number, number, number] = [0, 0, 0, 0];
  const rankCountsFromLongest: [number, number, number, number] = [0, 0, 0, 0];
  let correctLongestCount = 0;
  let correctTiedOrStrictLongestCount = 0;
  let correctShortestCount = 0;
  let correctLenSum = 0;
  let distractorLenSum = 0;
  let distractorCount = 0;

  const perQuestion = questions.map((q) => {
    positionCounts[q.correctIndex] += 1;
    const optionLengths = q.options.map((opt) => opt.trim().length) as [
      number,
      number,
      number,
      number,
    ];
    const correctLength = optionLengths[q.correctIndex];
    const maxLength = Math.max(...optionLengths);
    const minLength = Math.min(...optionLengths);

    const strictlyLongerCount = optionLengths.filter((len) => len > correctLength).length;
    const tiedAtMaxCount = optionLengths.filter((len) => len === maxLength).length;
    const isStrictLongest = correctLength === maxLength && tiedAtMaxCount === 1;
    const rankFromLongest = (strictlyLongerCount + 1) as 1 | 2 | 3 | 4;

    rankCountsFromLongest[rankFromLongest - 1] += 1;
    if (isStrictLongest) correctLongestCount += 1;
    if (correctLength === maxLength) correctTiedOrStrictLongestCount += 1;
    if (correctLength === minLength) correctShortestCount += 1;

    correctLenSum += correctLength;
    optionLengths.forEach((len, idx) => {
      if (idx !== q.correctIndex) {
        distractorLenSum += len;
        distractorCount += 1;
      }
    });

    return {
      id: q.id,
      number: q.number,
      correctIndex: q.correctIndex,
      optionLengths,
      correctLength,
      maxLength,
      minLength,
      rankFromLongest,
      isStrictLongest,
    };
  });

  return {
    totalQuestions: questions.length,
    positionCounts,
    correctLongestCount,
    correctTiedOrStrictLongestCount,
    correctShortestCount,
    rankCountsFromLongest,
    meanCorrectLength:
      questions.length > 0 ? Number((correctLenSum / questions.length).toFixed(1)) : 0,
    meanDistractorLength:
      distractorCount > 0 ? Number((distractorLenSum / distractorCount).toFixed(1)) : 0,
    perQuestion,
  };
}
