/**
 * Stereochemically accurate B-DNA double helix geometry and human genomic sequence definitions.
 * All internal structural dimensions are in Angstroms (Å) and converted to Three.js scene units
 * via ANGSTROM_TO_UNIT.
 */

export type BaseCode = 'A' | 'T' | 'G' | 'C';
export type BaseClass = 'Purine' | 'Pyrimidine';
export type ElementSymbol = 'C' | 'N' | 'O' | 'P' | 'CH3';
export type ComponentKind = 'base' | 'sugar' | 'phosphate' | 'phosphodiester' | 'hbond';

export interface ChemicalComponentInfo {
  id: string;
  kind: ComponentKind;
  name: string;
  subtitle: string;
  formula: string;
  strandLabel: string;
  basePairIndex: number;
  basePairNumber: number;
  description: string;
  accentHex: string;
}

export interface PhosphodiesterLinkageSpec {
  id: string;
  strand: 'A' | 'B';
  strandLabel: string;
  upstreamBpIndex: number;
  upstreamBpNumber: number;
  upstreamBase: BaseCode;
  downstreamBpIndex: number;
  downstreamBpNumber: number;
  downstreamBase: BaseCode;
  o3PrimePos: Vec3;
  phosphatePos: Vec3;
  o5PrimePos: Vec3;
  o3ToPLengthA: number;
  pToO5LengthA: number;
}

export interface GeneLocus {
  id: string;
  name: string;
  chromosome: string;
  description: string;
  sequence5to3: BaseCode[];
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AtomNode {
  id: string;
  element: ElementSymbol;
  label: string;
  position: Vec3;
  layer: 'backbone' | 'sugar' | 'base';
  strand: 'A' | 'B';
  baseCode?: BaseCode;
}

export interface BondEdge {
  from: Vec3;
  to: Vec3;
  layer: 'backbone' | 'sugar' | 'glycosidic' | 'base' | 'hbond';
  strand: 'A' | 'B' | 'pair';
  order: 1 | 2;
}

export interface HydrogenBondSpec {
  from: Vec3;
  to: Vec3;
  donorLabel: string;
  acceptorLabel: string;
  lengthAngstroms: number;
}

export interface RingPolygon {
  vertices: Vec3[];
  strand: 'A' | 'B';
  kind: 'sugar' | 'purine6' | 'purine5' | 'pyrimidine6';
  baseCode?: BaseCode;
}

export interface BasePairModel {
  index: number; // 0-based
  positionNumber: number; // 1-based
  strandABase: BaseCode;
  strandBBase: BaseCode;
  strandAClass: BaseClass;
  strandBClass: BaseClass;
  hydrogenBondCount: 2 | 3;
  centerY: number;
  twistDeg: number;
  c1DistanceA: number;
  atoms: AtomNode[];
  covalentBonds: BondEdge[];
  hydrogenBonds: HydrogenBondSpec[];
  rings: RingPolygon[];
  strandAPhosphate: Vec3;
  strandBPhosphate: Vec3;
  strandAO3Prime: Vec3;
  strandBO3Prime: Vec3;
  strandAO5Prime: Vec3;
  strandBO5Prime: Vec3;
  strandARibbonAnchor: Vec3;
  strandBRibbonAnchor: Vec3;
  strandAC1Prime: Vec3;
  strandBC1Prime: Vec3;
  midpoint: Vec3;
  majorGrooveDir: Vec3;
}

export interface DnaHelixModel {
  locus: GeneLocus;
  basePairs: BasePairModel[];
  phosphodiesterLinks: BondEdge[];
  strandABackbonePath: Vec3[];
  strandBBackbonePath: Vec3[];
  totalHeightA: number;
  totalTwistDeg: number;
}

// Canonical B-DNA structural constants
export const DNA_CONSTANTS = {
  ANGSTROM_TO_UNIT: 0.24,
  HELIX_RADIUS_A: 10.0,
  PHOSPHATE_RADIUS_A: 9.4,
  C1_RADIUS_A: 5.773, // Yields exact 10.85 Å C1'-C1' chord at 140° strand offset
  AXIAL_RISE_A: 3.4,
  BP_PER_TURN: 10.5,
  TWIST_PER_BP_DEG: 360 / 10.5, // 34.285714°
  STRAND_PHASE_DEG: 140, // Asymmetric glycosidic offset -> ~22 Å Major Groove & ~12 Å Minor Groove
  C1_TO_C1_TARGET_A: 10.85,
  MAJOR_GROOVE_WIDTH_A: 22.0,
  MINOR_GROOVE_WIDTH_A: 12.0,
} as const;

export const COMPLEMENTARY_BASE: Record<BaseCode, BaseCode> = {
  A: 'T',
  T: 'A',
  G: 'C',
  C: 'G',
};

export const BASE_METADATA: Record<
  BaseCode,
  {
    name: string;
    classification: BaseClass;
    formula: string;
    ringCount: 1 | 2;
    hBonds: 2 | 3;
  }
> = {
  A: {
    name: 'Adenine',
    classification: 'Purine',
    formula: 'C5H5N5',
    ringCount: 2,
    hBonds: 2,
  },
  T: {
    name: 'Thymine',
    classification: 'Pyrimidine',
    formula: 'C5H6N2O2',
    ringCount: 1,
    hBonds: 2,
  },
  G: {
    name: 'Guanine',
    classification: 'Purine',
    formula: 'C5H5N5O',
    ringCount: 2,
    hBonds: 3,
  },
  C: {
    name: 'Cytosine',
    classification: 'Pyrimidine',
    formula: 'C4H5N3O',
    ringCount: 1,
    hBonds: 3,
  },
};

export const HUMAN_GENE_LOCI: GeneLocus[] = [
  {
    id: 'hbb',
    name: 'HBB · β-Globin Exon 1',
    chromosome: '11p15.4',
    description: 'Human hemoglobin subunit beta coding start motif (22 bp)',
    sequence5to3: [
      'A', 'T', 'G', 'G', 'T', 'G', 'C', 'A', 'C', 'C', 'T',
      'G', 'A', 'C', 'T', 'C', 'C', 'T', 'G', 'A', 'G', 'G',
    ],
  },
  {
    id: 'tp53',
    name: 'TP53 · Exon 7 Hotspot',
    chromosome: '17p13.1',
    description: 'Tumor suppressor p53 DNA-binding domain conserved motif (22 bp)',
    sequence5to3: [
      'G', 'G', 'C', 'A', 'T', 'G', 'A', 'A', 'C', 'C', 'G',
      'G', 'A', 'G', 'G', 'C', 'C', 'C', 'A', 'T', 'C', 'C',
    ],
  },
  {
    id: 'brca1',
    name: 'BRCA1 · RING Domain',
    chromosome: '17q21.31',
    description: 'Zinc-binding E3 ubiquitin ligase genomic sequence (22 bp)',
    sequence5to3: [
      'A', 'T', 'G', 'G', 'A', 'T', 'T', 'T', 'A', 'T', 'C',
      'T', 'G', 'C', 'T', 'C', 'T', 'T', 'C', 'G', 'C', 'G',
    ],
  },
  {
    id: 'telomere',
    name: 'Human Telomere Repeat',
    chromosome: 'Terminal 3′',
    description: 'Canonical vertebrate TTAGGG tandem protective cap (22 bp)',
    sequence5to3: [
      'T', 'T', 'A', 'G', 'G', 'G', 'T', 'T', 'A', 'G', 'G',
      'G', 'T', 'T', 'A', 'G', 'G', 'G', 'T', 'T', 'A', 'G',
    ],
  },
];

function vecAdd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function vecSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function vecScale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function vecCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function vecLen(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

function vecNormalize(v: Vec3): Vec3 {
  const len = vecLen(v) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function distance3(a: Vec3, b: Vec3): number {
  return vecLen(vecSub(a, b));
}

/**
 * Computes cylindrical-to-Cartesian coordinates for a right-handed helix (+Y axis up).
 */
function helixPoint(radius: number, thetaRad: number, y: number): Vec3 {
  return {
    x: radius * Math.cos(thetaRad),
    y,
    z: -radius * Math.sin(thetaRad),
  };
}

/**
 * Generates local 2'-deoxyribose furanose ring & phosphate coordinates in cylindrical strand basis
 * (radial out, tangential forward along 5'->3' twist, axial +Y for Strand A or -Y for Strand B).
 */
function buildNucleotideBackbone(
  thetaRad: number,
  yBp: number,
  strand: 'A' | 'B',
  c1Pos: Vec3,
): {
  atoms: AtomNode[];
  bonds: BondEdge[];
  sugarRing: RingPolygon;
  phosphate: Vec3;
  o3Prime: Vec3;
  o5Prime: Vec3;
  ribbonAnchor: Vec3;
} {
  // Polarity sign: Strand A ascends 5' -> 3' (+Y), Strand B descends 3' -> 5' (antiparallel dyad)
  const dirY = strand === 'A' ? 1 : -1;
  // Tangential direction along right-handed helix: d/dtheta(cos t, 0, -sin t) = (-sin t, 0, -cos t)
  const radial: Vec3 = { x: Math.cos(thetaRad), y: 0, z: -Math.sin(thetaRad) };
  const tangent: Vec3 = { x: -Math.sin(thetaRad), y: 0, z: -Math.cos(thetaRad) };
  const axial: Vec3 = { x: 0, y: dirY, z: 0 };

  // Helper to place point relative to helix axis at (r, tangentOffset, axialOffset)
  const place = (r: number, tOff: number, yOff: number): Vec3 => ({
    x: radial.x * r + tangent.x * tOff + axial.x * yOff,
    y: yBp + axial.y * yOff,
    z: radial.z * r + tangent.z * tOff + axial.z * yOff,
  });

  // 2'-Deoxyribose furanose 5-membered ring (C1' -> O4' -> C4' -> C3' -> C2')
  // C1' is anchored at exact C1_RADIUS_A so glycosidic bond meets nucleobase seamlessly.
  // Stage 7C M1 reconstructed coordinates: canonical beta-D-2'-deoxyribose C2'-endo pucker
  // (P = 152.93°, tau_m = 35.34°) paired with BI-family backbone torsions.
  const c1 = { ...c1Pos };
  const o4 = place(6.4236, -0.1519 * dirY, -1.2475);
  const c4 = place(7.8606, -0.0193 * dirY, -1.0738);
  const c3 = place(8.1130, 0.1017 * dirY, 0.4163);
  const c2 = place(6.8070, -0.4087 * dirY, 1.0365);

  // Exocyclic C5' -> O5' -> P -> O1P, O2P, plus O3' leading to next nucleotide's P.
  // Preserves tetrahedral PO4- geometry, continuous O3'-P (~1.605 Å), antiparallel polarity,
  // and decoupled ribbonAnchor for the chamfered ribbon centerline.
  const c5 = place(8.6444, -1.1961 * dirY, -1.6177);
  const o5 = place(8.4371, -2.2909 * dirY, -0.7251);
  const p = place(8.8303, -3.5599 * dirY, -1.5757);
  const ribbonAnchor = place(DNA_CONSTANTS.PHOSPHATE_RADIUS_A, -2.05 * dirY, -1.65);
  const o1p = place(8.5195, -4.7916 * dirY, -0.7410);
  const o2p = place(10.2355, -3.3408 * dirY, -2.1122);
  const o3 = place(8.4620, 1.4747 * dirY, 0.5751);

  const atoms: AtomNode[] = [
    { id: `${strand}-P`, element: 'P', label: 'Phosphorus (P)', position: p, layer: 'backbone', strand },
    { id: `${strand}-O1P`, element: 'O', label: 'Phosphate Oxygen (OP1)', position: o1p, layer: 'backbone', strand },
    { id: `${strand}-O2P`, element: 'O', label: 'Phosphate Oxygen (OP2)', position: o2p, layer: 'backbone', strand },
    { id: `${strand}-O5`, element: 'O', label: "5' Ester Oxygen (O5')", position: o5, layer: 'backbone', strand },
    { id: `${strand}-C5`, element: 'C', label: "5' Exocyclic Carbon (C5')", position: c5, layer: 'sugar', strand },
    { id: `${strand}-C4`, element: 'C', label: "Deoxyribose C4'", position: c4, layer: 'sugar', strand },
    { id: `${strand}-O4`, element: 'O', label: "Deoxyribose Ring Oxygen (O4')", position: o4, layer: 'sugar', strand },
    { id: `${strand}-C1`, element: 'C', label: "Deoxyribose Anomeric C1'", position: c1, layer: 'sugar', strand },
    { id: `${strand}-C2`, element: 'C', label: "2'-Deoxy Carbon (C2' — no OH)", position: c2, layer: 'sugar', strand },
    { id: `${strand}-C3`, element: 'C', label: "Deoxyribose C3'", position: c3, layer: 'sugar', strand },
    { id: `${strand}-O3`, element: 'O', label: "3' Ester Oxygen (O3')", position: o3, layer: 'backbone', strand },
  ];

  const bonds: BondEdge[] = [
    // Phosphate & ester linkage
    { from: p, to: o1p, layer: 'backbone', strand, order: 2 },
    { from: p, to: o2p, layer: 'backbone', strand, order: 1 },
    { from: p, to: o5, layer: 'backbone', strand, order: 1 },
    { from: o5, to: c5, layer: 'backbone', strand, order: 1 },
    { from: c5, to: c4, layer: 'sugar', strand, order: 1 },
    // 5-membered furanose sugar ring
    { from: c4, to: o4, layer: 'sugar', strand, order: 1 },
    { from: o4, to: c1, layer: 'sugar', strand, order: 1 },
    { from: c1, to: c2, layer: 'sugar', strand, order: 1 },
    { from: c2, to: c3, layer: 'sugar', strand, order: 1 },
    { from: c3, to: c4, layer: 'sugar', strand, order: 1 },
    // 3' ester arm
    { from: c3, to: o3, layer: 'backbone', strand, order: 1 },
  ];

  const sugarRing: RingPolygon = {
    vertices: [c1, c2, c3, c4, o4],
    strand,
    kind: 'sugar',
  };

  return {
    atoms,
    bonds,
    sugarRing,
    phosphate: p,
    o3Prime: o3,
    o5Prime: o5,
    ribbonAnchor,
  };
}

export interface ReferenceAtomCoord {
  key: string;
  element: ElementSymbol;
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface CpptrajBaseReference {
  c1Ref: Vec3;
  atoms: ReferenceAtomCoord[];
}

/**
 * Verbatim heavy-atom reference coordinates from AMBER CPPTRAJ
 * `Amber-MD/cpptraj/src/AxisType.cpp` (`NA_Reference::NA_Reference()`).
 * Standard Olson frame: +X points toward the major groove, +Y points from Strand II -> Strand I.
 */
export const CPPTRAJ_BASE_REFERENCES: Record<BaseCode, CpptrajBaseReference> = {
  A: {
    c1Ref: { x: -2.479, y: 5.346, z: 0.0 },
    atoms: [
      { key: 'N9', element: 'N', label: 'Adenine N9', x: -1.291, y: 4.498, z: 0.0 },
      { key: 'C8', element: 'C', label: 'Adenine C8', x: 0.024, y: 4.897, z: 0.0 },
      { key: 'N7', element: 'N', label: 'Adenine N7 (Major Groove)', x: 0.877, y: 3.902, z: 0.0 },
      { key: 'C5', element: 'C', label: 'Adenine C5', x: 0.071, y: 2.771, z: 0.0 },
      { key: 'C6', element: 'C', label: 'Adenine C6', x: 0.369, y: 1.398, z: 0.0 },
      { key: 'N6', element: 'N', label: 'Adenine N6 Amine (H-Donor)', x: 1.611, y: 0.909, z: 0.0 },
      { key: 'N1', element: 'N', label: 'Adenine N1 (H-Acceptor)', x: -0.668, y: 0.532, z: 0.0 },
      { key: 'C2', element: 'C', label: 'Adenine C2', x: -1.912, y: 1.023, z: 0.0 },
      { key: 'N3', element: 'N', label: 'Adenine N3 (Minor Groove)', x: -2.320, y: 2.290, z: 0.0 },
      { key: 'C4', element: 'C', label: 'Adenine C4', x: -1.267, y: 3.124, z: 0.0 },
    ],
  },
  T: {
    c1Ref: { x: -2.481, y: 5.354, z: 0.0 },
    atoms: [
      { key: 'N1', element: 'N', label: 'Thymine N1', x: -1.284, y: 4.500, z: 0.0 },
      { key: 'C2', element: 'C', label: 'Thymine C2', x: -1.462, y: 3.135, z: 0.0 },
      { key: 'O2', element: 'O', label: 'Thymine O2 Carbonyl', x: -2.562, y: 2.608, z: 0.0 },
      { key: 'N3', element: 'N', label: 'Thymine N3 (H-Donor)', x: -0.298, y: 2.407, z: 0.0 },
      { key: 'C4', element: 'C', label: 'Thymine C4', x: 0.994, y: 2.897, z: 0.0 },
      { key: 'O4', element: 'O', label: 'Thymine O4 Carbonyl (H-Acceptor)', x: 1.944, y: 2.119, z: 0.0 },
      { key: 'C5', element: 'C', label: 'Thymine C5', x: 1.106, y: 4.338, z: 0.0 },
      { key: 'CH3', element: 'CH3', label: 'Thymine C5-Methyl Group (-CH3)', x: 2.466, y: 4.961, z: 0.001 },
      { key: 'C6', element: 'C', label: 'Thymine C6', x: -0.024, y: 5.057, z: 0.0 },
    ],
  },
  G: {
    c1Ref: { x: -2.477, y: 5.399, z: 0.0 },
    atoms: [
      { key: 'N9', element: 'N', label: 'Guanine N9', x: -1.289, y: 4.551, z: 0.0 },
      { key: 'C8', element: 'C', label: 'Guanine C8', x: 0.023, y: 4.962, z: 0.0 },
      { key: 'N7', element: 'N', label: 'Guanine N7 (Major Groove)', x: 0.870, y: 3.969, z: 0.0 },
      { key: 'C5', element: 'C', label: 'Guanine C5', x: 0.071, y: 2.833, z: 0.0 },
      { key: 'C6', element: 'C', label: 'Guanine C6', x: 0.424, y: 1.460, z: 0.0 },
      { key: 'O6', element: 'O', label: 'Guanine O6 Carbonyl (H-Acceptor)', x: 1.554, y: 0.955, z: 0.0 },
      { key: 'N1', element: 'N', label: 'Guanine N1 (H-Donor)', x: -0.700, y: 0.641, z: 0.0 },
      { key: 'C2', element: 'C', label: 'Guanine C2', x: -1.999, y: 1.087, z: 0.0 },
      { key: 'N2', element: 'N', label: 'Guanine N2 Amine (H-Donor)', x: -2.949, y: 0.139, z: -0.001 },
      { key: 'N3', element: 'N', label: 'Guanine N3 (Minor Groove)', x: -2.342, y: 2.364, z: 0.001 },
      { key: 'C4', element: 'C', label: 'Guanine C4', x: -1.265, y: 3.177, z: 0.0 },
    ],
  },
  C: {
    c1Ref: { x: -2.477, y: 5.402, z: 0.0 },
    atoms: [
      { key: 'N1', element: 'N', label: 'Cytosine N1', x: -1.285, y: 4.542, z: 0.0 },
      { key: 'C2', element: 'C', label: 'Cytosine C2', x: -1.472, y: 3.158, z: 0.0 },
      { key: 'O2', element: 'O', label: 'Cytosine O2 Carbonyl (H-Acceptor)', x: -2.628, y: 2.709, z: 0.0 },
      { key: 'N3', element: 'N', label: 'Cytosine N3 (H-Acceptor)', x: -0.391, y: 2.344, z: 0.0 },
      { key: 'C4', element: 'C', label: 'Cytosine C4', x: 0.837, y: 2.868, z: 0.0 },
      { key: 'N4', element: 'N', label: 'Cytosine N4 Amine (H-Donor)', x: 1.875, y: 2.027, z: 0.0 },
      { key: 'C5', element: 'C', label: 'Cytosine C5', x: 1.056, y: 4.275, z: 0.0 },
      { key: 'C6', element: 'C', label: 'Cytosine C6', x: -0.023, y: 5.068, z: 0.0 },
    ],
  },
};

export const BASE_PAIR_PIVOT_DEG = {
  AT: -1.4,
  GC: -1.2,
} as const;

interface LocalBaseTemplate {
  c1Ref: Vec3;
  atoms: ReferenceAtomCoord[];
  bonds: Array<[string, string, 1 | 2]>;
  rings: Array<{ kind: 'purine6' | 'purine5' | 'pyrimidine6'; keys: string[] }>;
  glycosidicAtomKey: string;
}

function getBaseTemplate(code: BaseCode): LocalBaseTemplate {
  const ref = CPPTRAJ_BASE_REFERENCES[code];
  if (code === 'A' || code === 'G') {
    const bonds: LocalBaseTemplate['bonds'] = [
      ['N9', 'C8', 1],
      ['C8', 'N7', 2],
      ['N7', 'C5', 1],
      ['C5', 'C4', 2],
      ['C4', 'N9', 1],
      ['C5', 'C6', 1],
      ['C6', 'N1', code === 'A' ? 2 : 1],
      ['N1', 'C2', 1],
      ['C2', 'N3', 2],
      ['N3', 'C4', 1],
    ];
    if (code === 'A') {
      bonds.push(['C6', 'N6', 1]);
    } else {
      bonds.push(['C6', 'O6', 2]);
      bonds.push(['C2', 'N2', 1]);
    }
    return {
      c1Ref: ref.c1Ref,
      atoms: ref.atoms,
      bonds,
      rings: [
        { kind: 'purine5', keys: ['N9', 'C8', 'N7', 'C5', 'C4'] },
        { kind: 'purine6', keys: ['C5', 'C6', 'N1', 'C2', 'N3', 'C4'] },
      ],
      glycosidicAtomKey: 'N9',
    };
  }

  const bonds: LocalBaseTemplate['bonds'] = [
    ['N1', 'C6', 1],
    ['C6', 'C5', 2],
    ['C5', 'C4', 1],
    ['C4', 'N3', code === 'C' ? 2 : 1],
    ['N3', 'C2', 1],
    ['C2', 'N1', 1],
    ['C2', 'O2', 2],
  ];
  if (code === 'T') {
    bonds.push(['C4', 'O4', 2]);
    bonds.push(['C5', 'CH3', 1]);
  } else {
    bonds.push(['C4', 'N4', 1]);
  }
  return {
    c1Ref: ref.c1Ref,
    atoms: ref.atoms,
    bonds,
    rings: [{ kind: 'pyrimidine6', keys: ['N1', 'C6', 'C5', 'C4', 'N3', 'C2'] }],
    glycosidicAtomKey: 'N1',
  };
}

/**
 * Builds the stereochemical geometry for a single Watson-Crick base pair at index `i`.
 */
export function computeBasePair(
  index: number,
  strandABase: BaseCode,
): BasePairModel {
  const strandBBase = COMPLEMENTARY_BASE[strandABase];
  const twistDeg = index * DNA_CONSTANTS.TWIST_PER_BP_DEG;
  const thetaA = (twistDeg * Math.PI) / 180;
  const thetaB = thetaA + (DNA_CONSTANTS.STRAND_PHASE_DEG * Math.PI) / 180;
  const centerY = index * DNA_CONSTANTS.AXIAL_RISE_A;

  const c1A = helixPoint(DNA_CONSTANTS.C1_RADIUS_A, thetaA, centerY);
  const c1B = helixPoint(DNA_CONSTANTS.C1_RADIUS_A, thetaB, centerY);

  const pairVec = vecSub(c1B, c1A);
  const c1DistanceA = vecLen(pairVec);
  const ex = vecNormalize(pairVec); // Strand A C1' -> Strand B C1'
  const midpoint = vecScale(vecAdd(c1A, c1B), 0.5);

  // Midpoint lies toward the minor groove; the Major Groove direction is from midpoint toward -midpoint in XZ
  const majorGrooveDir = vecNormalize({ x: -midpoint.x, y: 0, z: -midpoint.z });
  // Ensure ey is strictly orthogonal to ex in the XZ plane (+X of Olson frame)
  const ey = vecNormalize(vecSub(majorGrooveDir, vecScale(ex, ex.x * majorGrooveDir.x + ex.z * majorGrooveDir.z)));
  // ez = ex x ey aligns with +Z of Olson frame (right-handed: ex = -Y_olson, ey = +X_olson)
  const ez = vecCross(ex, ey);

  const pivotDeg =
    strandABase === 'A' || strandABase === 'T'
      ? BASE_PAIR_PIVOT_DEG.AT
      : BASE_PAIR_PIVOT_DEG.GC;
  const pivotRad = (pivotDeg * Math.PI) / 180;
  const cosPhi = Math.cos(pivotRad);
  const sinPhi = Math.sin(pivotRad);

  const toWorldA = (tpl: LocalBaseTemplate, atom: ReferenceAtomCoord): Vec3 => {
    const dx = atom.x - tpl.c1Ref.x;
    const dy = atom.y - tpl.c1Ref.y;
    const dz = atom.z - tpl.c1Ref.z;
    const rx = dx * cosPhi - dy * sinPhi;
    const ry = dx * sinPhi + dy * cosPhi;
    return {
      x: c1A.x - ex.x * ry + ey.x * rx + ez.x * dz,
      y: c1A.y - ex.y * ry + ey.y * rx + ez.y * dz,
      z: c1A.z - ex.z * ry + ey.z * rx + ez.z * dz,
    };
  };

  // Strand B relates to Strand A by exact 180° dyad symmetry around ey (+X_olson)
  const toWorldB = (tpl: LocalBaseTemplate, atom: ReferenceAtomCoord): Vec3 => {
    const dx = atom.x - tpl.c1Ref.x;
    const dy = atom.y - tpl.c1Ref.y;
    const dz = atom.z - tpl.c1Ref.z;
    const rx = dx * cosPhi - dy * sinPhi;
    const ry = dx * sinPhi + dy * cosPhi;
    return {
      x: c1B.x + ex.x * ry + ey.x * rx - ez.x * dz,
      y: c1B.y + ex.y * ry + ey.y * rx - ez.y * dz,
      z: c1B.z + ex.z * ry + ey.z * rx - ez.z * dz,
    };
  };

  const backA = buildNucleotideBackbone(thetaA, centerY, 'A', c1A);
  const backB = buildNucleotideBackbone(thetaB, centerY, 'B', c1B);

  const tplA = getBaseTemplate(strandABase);
  const tplB = getBaseTemplate(strandBBase);

  const mapA = new Map<string, Vec3>();
  const mapB = new Map<string, Vec3>();
  const baseAtoms: AtomNode[] = [];
  const baseBonds: BondEdge[] = [];
  const baseRings: RingPolygon[] = [];

  for (const a of tplA.atoms) {
    const pos = toWorldA(tplA, a);
    mapA.set(a.key, pos);
    baseAtoms.push({
      id: `bp${index}-A-${a.key}`,
      element: a.element,
      label: a.label,
      position: pos,
      layer: 'base',
      strand: 'A',
      baseCode: strandABase,
    });
  }

  for (const b of tplB.atoms) {
    const pos = toWorldB(tplB, b);
    mapB.set(b.key, pos);
    baseAtoms.push({
      id: `bp${index}-B-${b.key}`,
      element: b.element,
      label: b.label,
      position: pos,
      layer: 'base',
      strand: 'B',
      baseCode: strandBBase,
    });
  }

  // Glycosidic bonds C1' <-> N9 (Purine) or N1 (Pyrimidine)
  const glycA = mapA.get(tplA.glycosidicAtomKey)!;
  const glycB = mapB.get(tplB.glycosidicAtomKey)!;
  baseBonds.push({ from: c1A, to: glycA, layer: 'glycosidic', strand: 'A', order: 1 });
  baseBonds.push({ from: c1B, to: glycB, layer: 'glycosidic', strand: 'B', order: 1 });

  for (const [k1, k2, order] of tplA.bonds) {
    baseBonds.push({ from: mapA.get(k1)!, to: mapA.get(k2)!, layer: 'base', strand: 'A', order });
  }
  for (const [k1, k2, order] of tplB.bonds) {
    baseBonds.push({ from: mapB.get(k1)!, to: mapB.get(k2)!, layer: 'base', strand: 'B', order });
  }

  for (const r of tplA.rings) {
    baseRings.push({
      kind: r.kind,
      strand: 'A',
      baseCode: strandABase,
      vertices: r.keys.map((k) => mapA.get(k)!),
    });
  }
  for (const r of tplB.rings) {
    baseRings.push({
      kind: r.kind,
      strand: 'B',
      baseCode: strandBBase,
      vertices: r.keys.map((k) => mapB.get(k)!),
    });
  }

  // Watson-Crick Hydrogen Bonds (2 for A-T, 3 for G-C)
  // Donor and acceptor assignments strictly follow chemical identity (never strand order).
  const hBonds: HydrogenBondSpec[] = [];
  const addChemistryHBond = (
    donorStrand: 'A' | 'B',
    donorBase: BaseCode,
    donorKey: string,
    acceptorBase: BaseCode,
    acceptorKey: string,
  ) => {
    const donorPos = (donorStrand === 'A' ? mapA : mapB).get(donorKey)!;
    const acceptorPos = (donorStrand === 'A' ? mapB : mapA).get(acceptorKey)!;
    hBonds.push({
      from: donorPos,
      to: acceptorPos,
      donorLabel: `${donorBase}(${donorKey})`,
      acceptorLabel: `${acceptorBase}(${acceptorKey})`,
      lengthAngstroms: distance3(donorPos, acceptorPos),
    });
  };

  if (strandABase === 'A' || strandABase === 'T') {
    const aStrand: 'A' | 'B' = strandABase === 'A' ? 'A' : 'B';
    const tStrand: 'A' | 'B' = strandABase === 'T' ? 'A' : 'B';
    // A(N6-H) -> T(O4), T(N3-H) -> A(N1)
    addChemistryHBond(aStrand, 'A', 'N6', 'T', 'O4');
    addChemistryHBond(tStrand, 'T', 'N3', 'A', 'N1');
  } else {
    const gStrand: 'A' | 'B' = strandABase === 'G' ? 'A' : 'B';
    const cStrand: 'A' | 'B' = strandABase === 'C' ? 'A' : 'B';
    // C(N4-H) -> G(O6), G(N1-H) -> C(N3), G(N2-H) -> C(O2)
    addChemistryHBond(cStrand, 'C', 'N4', 'G', 'O6');
    addChemistryHBond(gStrand, 'G', 'N1', 'C', 'N3');
    addChemistryHBond(gStrand, 'G', 'N2', 'C', 'O2');
  }

  const hydrogenBondCount: 2 | 3 = strandABase === 'G' || strandABase === 'C' ? 3 : 2;

  return {
    index,
    positionNumber: index + 1,
    strandABase,
    strandBBase,
    strandAClass: BASE_METADATA[strandABase].classification,
    strandBClass: BASE_METADATA[strandBBase].classification,
    hydrogenBondCount,
    centerY,
    twistDeg,
    c1DistanceA,
    atoms: [...backA.atoms, ...backB.atoms, ...baseAtoms],
    covalentBonds: [...backA.bonds, ...backB.bonds, ...baseBonds],
    hydrogenBonds: hBonds,
    rings: [backA.sugarRing, backB.sugarRing, ...baseRings],
    strandAPhosphate: backA.phosphate,
    strandBPhosphate: backB.phosphate,
    strandAO3Prime: backA.o3Prime,
    strandBO3Prime: backB.o3Prime,
    strandAO5Prime: backA.o5Prime,
    strandBO5Prime: backB.o5Prime,
    strandARibbonAnchor: backA.ribbonAnchor,
    strandBRibbonAnchor: backB.ribbonAnchor,
    strandAC1Prime: c1A,
    strandBC1Prime: c1B,
    midpoint,
    majorGrooveDir,
  };
}

/**
 * Generates a full centered B-DNA double helix model for a given human gene locus.
 */
export function buildDnaHelixModel(locus: GeneLocus): DnaHelixModel {
  const count = locus.sequence5to3.length;
  const rawPairs = locus.sequence5to3.map((base, i) => computeBasePair(i, base));
  const yOffset = ((count - 1) * DNA_CONSTANTS.AXIAL_RISE_A) / 2;

  // Center the helix vertically around Y = 0
  const shiftY = (v: Vec3): Vec3 => ({ x: v.x, y: v.y - yOffset, z: v.z });

  const basePairs: BasePairModel[] = rawPairs.map((bp) => ({
    ...bp,
    centerY: bp.centerY - yOffset,
    atoms: bp.atoms.map((a) => ({ ...a, position: shiftY(a.position) })),
    covalentBonds: bp.covalentBonds.map((b) => ({
      ...b,
      from: shiftY(b.from),
      to: shiftY(b.to),
    })),
    hydrogenBonds: bp.hydrogenBonds.map((h) => ({
      ...h,
      from: shiftY(h.from),
      to: shiftY(h.to),
    })),
    rings: bp.rings.map((r) => ({
      ...r,
      vertices: r.vertices.map(shiftY),
    })),
    strandAPhosphate: shiftY(bp.strandAPhosphate),
    strandBPhosphate: shiftY(bp.strandBPhosphate),
    strandAO3Prime: shiftY(bp.strandAO3Prime),
    strandBO3Prime: shiftY(bp.strandBO3Prime),
    strandAO5Prime: shiftY(bp.strandAO5Prime),
    strandBO5Prime: shiftY(bp.strandBO5Prime),
    strandARibbonAnchor: shiftY(bp.strandARibbonAnchor),
    strandBRibbonAnchor: shiftY(bp.strandBRibbonAnchor),
    strandAC1Prime: shiftY(bp.strandAC1Prime),
    strandBC1Prime: shiftY(bp.strandBC1Prime),
    midpoint: shiftY(bp.midpoint),
  }));

  // Inter-nucleotide phosphodiester links:
  // Strand A (5' -> 3' ascending): O3'[i] -> P[i+1]
  // Strand B (3' -> 5' antiparallel descending): O3'[i+1] -> P[i]
  const phosphodiesterLinks: BondEdge[] = [];
  for (let i = 0; i < count - 1; i++) {
    phosphodiesterLinks.push({
      from: basePairs[i].strandAO3Prime,
      to: basePairs[i + 1].strandAPhosphate,
      layer: 'backbone',
      strand: 'A',
      order: 1,
    });
    phosphodiesterLinks.push({
      from: basePairs[i + 1].strandBO3Prime,
      to: basePairs[i].strandBPhosphate,
      layer: 'backbone',
      strand: 'B',
      order: 1,
    });
  }

  return {
    locus,
    basePairs,
    phosphodiesterLinks,
    strandABackbonePath: basePairs.map((bp) => bp.strandARibbonAnchor),
    strandBBackbonePath: basePairs.map((bp) => bp.strandBRibbonAnchor),
    totalHeightA: (count - 1) * DNA_CONSTANTS.AXIAL_RISE_A,
    totalTwistDeg: (count - 1) * DNA_CONSTANTS.TWIST_PER_BP_DEG,
  };
}

export interface FullSpiralModel extends DnaHelixModel {
  coreStartIndex: number;
  coreCount: number;
}

/**
 * Generates a full stereochemical B-DNA double helix extending symmetrically above and below
 * the 22-bp locus with all sugars, bases, phosphates, and H-bonds intact all the way to the ends.
 */
export function buildFullSpiralModel(
  locus: GeneLocus,
  extendSteps = 18,
): FullSpiralModel {
  const count = locus.sequence5to3.length;
  const yOffset = ((count - 1) * DNA_CONSTANTS.AXIAL_RISE_A) / 2;
  const shiftY = (v: Vec3): Vec3 => ({ x: v.x, y: v.y - yOffset, z: v.z });

  const basePairs: BasePairModel[] = [];
  for (let i = -extendSteps; i < count + extendSteps; i++) {
    const locusIdx = ((i % count) + count) % count;
    const raw = computeBasePair(i, locus.sequence5to3[locusIdx]);
    basePairs.push({
      ...raw,
      index: locusIdx,
      positionNumber: locusIdx + 1,
      centerY: raw.centerY - yOffset,
      atoms: raw.atoms.map((a) => ({ ...a, position: shiftY(a.position) })),
      covalentBonds: raw.covalentBonds.map((b) => ({
        ...b,
        from: shiftY(b.from),
        to: shiftY(b.to),
      })),
      hydrogenBonds: raw.hydrogenBonds.map((h) => ({
        ...h,
        from: shiftY(h.from),
        to: shiftY(h.to),
      })),
      rings: raw.rings.map((r) => ({
        ...r,
        vertices: r.vertices.map(shiftY),
      })),
      strandAPhosphate: shiftY(raw.strandAPhosphate),
      strandBPhosphate: shiftY(raw.strandBPhosphate),
      strandAO3Prime: shiftY(raw.strandAO3Prime),
      strandBO3Prime: shiftY(raw.strandBO3Prime),
      strandAO5Prime: shiftY(raw.strandAO5Prime),
      strandBO5Prime: shiftY(raw.strandBO5Prime),
      strandARibbonAnchor: shiftY(raw.strandARibbonAnchor),
      strandBRibbonAnchor: shiftY(raw.strandBRibbonAnchor),
      strandAC1Prime: shiftY(raw.strandAC1Prime),
      strandBC1Prime: shiftY(raw.strandBC1Prime),
      midpoint: shiftY(raw.midpoint),
    });
  }

  const totalCount = basePairs.length;
  const phosphodiesterLinks: BondEdge[] = [];
  for (let i = 0; i < totalCount - 1; i++) {
    phosphodiesterLinks.push({
      from: basePairs[i].strandAO3Prime,
      to: basePairs[i + 1].strandAPhosphate,
      layer: 'backbone',
      strand: 'A',
      order: 1,
    });
    phosphodiesterLinks.push({
      from: basePairs[i + 1].strandBO3Prime,
      to: basePairs[i].strandBPhosphate,
      layer: 'backbone',
      strand: 'B',
      order: 1,
    });
  }

  return {
    locus,
    basePairs,
    phosphodiesterLinks,
    strandABackbonePath: basePairs.map((bp) => bp.strandARibbonAnchor),
    strandBBackbonePath: basePairs.map((bp) => bp.strandBRibbonAnchor),
    totalHeightA: (totalCount - 1) * DNA_CONSTANTS.AXIAL_RISE_A,
    totalTwistDeg: (totalCount - 1) * DNA_CONSTANTS.TWIST_PER_BP_DEG,
    coreStartIndex: extendSteps,
    coreCount: count,
  };
}

/**
 * Pure helper computing radial exploded displacement in scene units for each biological layer.
 */
export function computeExplodedOffsets(explodeFactor: number): {
  ribbonRadialOffset: number;
  backboneRadialOffset: number;
  sugarRadialOffset: number;
  hydrationScale: number;
} {
  const clamped = Math.max(0, Math.min(1, explodeFactor));
  return {
    ribbonRadialOffset: clamped * 2.2,
    backboneRadialOffset: clamped * 1.4,
    sugarRadialOffset: clamped * 0.65,
    hydrationScale: 1 + clamped * 0.35,
  };
}

const BASE_COLOR_HEX: Record<BaseCode, string> = {
  A: '#10B981',
  T: '#F97316',
  G: '#3B82F6',
  C: '#A855F7',
};

const BASE_DESCRIPTIONS: Record<BaseCode, string> = {
  A: 'Bicyclic purine nucleobase (N9 glycosidic link to C1′) that pairs exclusively with Thymine via 2 Watson-Crick hydrogen bonds (N6–H···O4 and N1···H–N3).',
  T: 'Monocyclic pyrimidine carrying a signature C5-methyl group (-CH₃) projecting into the major groove; pairs with Adenine via 2 hydrogen bonds.',
  G: 'Bicyclic purine nucleobase forming 3 Watson-Crick hydrogen bonds with Cytosine (O6···H–N4, N1–H···N3, N2–H···O2), increasing double-helix thermal stability.',
  C: 'Monocyclic pyrimidine nucleobase pairing with Guanine via 3 hydrogen bonds; primary site of epigenetic CpG methylation in the human genome.',
};

/**
 * Returns structured scientific metadata for any hovered or selected 3D chemical component.
 */
export function getChemicalComponentInfo(
  bp: BasePairModel,
  kind: ComponentKind,
  strand: 'A' | 'B' | 'pair',
): ChemicalComponentInfo {
  const bpNum = bp.positionNumber;
  const strandLabel =
    strand === 'A'
      ? 'Strand A (5′ → 3′)'
      : strand === 'B'
        ? 'Strand B (3′ → 5′)'
        : 'Inter-Strand Core';

  if (kind === 'base') {
    const code = strand === 'B' ? bp.strandBBase : bp.strandABase;
    const partner = COMPLEMENTARY_BASE[code];
    const meta = BASE_METADATA[code];
    return {
      id: `bp${bp.index}-${strand}-base`,
      kind: 'base',
      name: `${meta.name} (${code})`,
      subtitle: `${meta.classification} · Paired with ${BASE_METADATA[partner].name}`,
      formula: meta.formula,
      strandLabel,
      basePairIndex: bp.index,
      basePairNumber: bpNum,
      description: BASE_DESCRIPTIONS[code],
      accentHex: BASE_COLOR_HEX[code],
    };
  }

  if (kind === 'sugar') {
    return {
      id: `bp${bp.index}-${strand}-sugar`,
      kind: 'sugar',
      name: '2′-Deoxyribose Sugar',
      subtitle: 'Pentose Furanose Ring (C1′–C4′, O4′)',
      formula: 'C5H10O4',
      strandLabel,
      basePairIndex: bp.index,
      basePairNumber: bpNum,
      description:
        'Five-membered furanose ring lacking a 2′-hydroxyl (-OH) at C2′, conferring hydrolysis resistance over RNA while anchoring the base at C1′ and phosphates at C3′/C5′.',
      accentHex: '#E2E8F0',
    };
  }

  if (kind === 'phosphate') {
    return {
      id: `bp${bp.index}-${strand}-phosphate`,
      kind: 'phosphate',
      name: 'Phosphate Group & Ester Linkage',
      subtitle: 'Tetrahedral PO₄⁻ · 3′,5′-Phosphodiester Bond',
      formula: 'PO4⁻',
      strandLabel,
      basePairIndex: bp.index,
      basePairNumber: bpNum,
      description:
        'Negatively charged tetrahedral phosphorus group bridging C3′ of one deoxyribose to C5′ of the next, forming the hydrophilic exterior backbone and defining strand polarity.',
      accentHex: '#F59E0B',
    };
  }

  const hCount = bp.hydrogenBondCount;
  const hbLens = bp.hydrogenBonds.map((hb) => hb.lengthAngstroms);
  const hbSpanLabel =
    hbLens.length > 0
      ? `${Math.min(...hbLens).toFixed(2)}–${Math.max(...hbLens).toFixed(2)} Å D···A`
      : '2.88–3.02 Å D···A';
  return {
    id: `bp${bp.index}-pair-hbond`,
    kind: 'hbond',
    name: `Watson-Crick Hydrogen Bonds (${hCount})`,
    subtitle: `${bp.strandABase} ${hCount === 3 ? '≡' : '='} ${bp.strandBBase} · ${hbSpanLabel}`,
    formula: `${hCount} H-Bridges`,
    strandLabel,
    basePairIndex: bp.index,
    basePairNumber: bpNum,
    description:
      hCount === 3
        ? 'Three parallel non-covalent donor–acceptor hydrogen bonds (O6···H–N4, N1–H···N3, N2–H···O2) stabilizing the Guanine–Cytosine pair while permitting helicase unwinding.'
        : 'Two parallel non-covalent donor–acceptor hydrogen bonds (N6–H···O4, N1···H–N3) uniting Adenine and Thymine for reversible strand separation during replication.',
    accentHex: '#22D3EE',
  };
}

/**
 * Returns true only when interval `i` (connecting basePairs[i] and basePairs[i + 1])
 * lies wholly inside the genuine 22-bp locus rather than the artificial sequence extensions
 * or the 22 -> 1 wrap boundaries.
 */
export function isCoreLocusPhosphodiesterInterval(
  model: FullSpiralModel,
  intervalIndex: number,
): boolean {
  const start = model.coreStartIndex;
  const endExclusive = model.coreStartIndex + model.coreCount - 1;
  return intervalIndex >= start && intervalIndex < endExclusive;
}

/**
 * Builds stereochemical metadata for a covalent 3'->5' phosphodiester linkage bridging
 * the 3'-O of an upstream nucleotide (bpFrom) to P and 5'-O of the next nucleotide (bpTo).
 */
export function getPhosphodiesterLinkageSpec(
  bpFrom: BasePairModel,
  bpTo: BasePairModel,
  strand: 'A' | 'B',
  spiralSlotIndex?: number,
): PhosphodiesterLinkageSpec {
  const o3PrimePos = strand === 'A' ? bpFrom.strandAO3Prime : bpFrom.strandBO3Prime;
  const phosphatePos = strand === 'A' ? bpTo.strandAPhosphate : bpTo.strandBPhosphate;
  const o5PrimePos = strand === 'A' ? bpTo.strandAO5Prime : bpTo.strandBO5Prime;
  const upstreamBase = strand === 'A' ? bpFrom.strandABase : bpFrom.strandBBase;
  const downstreamBase = strand === 'A' ? bpTo.strandABase : bpTo.strandBBase;
  const slot = spiralSlotIndex ?? bpFrom.positionNumber;

  return {
    id: `pde-${strand}-${slot}`,
    strand,
    strandLabel: strand === 'A' ? 'Strand A (5′ → 3′ upward)' : 'Strand B (5′ → 3′ downward)',
    upstreamBpIndex: bpFrom.index,
    upstreamBpNumber: bpFrom.positionNumber,
    upstreamBase,
    downstreamBpIndex: bpTo.index,
    downstreamBpNumber: bpTo.positionNumber,
    downstreamBase,
    o3PrimePos,
    phosphatePos,
    o5PrimePos,
    o3ToPLengthA: distance3(o3PrimePos, phosphatePos),
    pToO5LengthA: distance3(phosphatePos, o5PrimePos),
  };
}

export function getPhosphodiesterComponentInfo(
  spec: PhosphodiesterLinkageSpec,
): ChemicalComponentInfo {
  return {
    id: spec.id,
    kind: 'phosphodiester',
    name: '3′,5′-Phosphodiester Bond',
    subtitle: `Covalent O3′–P–O5′ Linkage · Click to inspect`,
    formula: '3′-O–PO₂⁻–O-5′',
    strandLabel: spec.strandLabel,
    basePairIndex: spec.downstreamBpIndex,
    basePairNumber: spec.downstreamBpNumber,
    description: `Covalent backbone bridge joining the 3′-O of nt ${spec.upstreamBpNumber} (${spec.upstreamBase}) via Phosphate to the 5′-O of nt ${spec.downstreamBpNumber} (${spec.downstreamBase}). Distinct from inter-strand H-bonds.`,
    accentHex: spec.strand === 'A' ? '#FBBF24' : '#FB7185',
  };
}

export interface HitboxBoxSpec {
  center: Vec3;
  size: Vec3;
  pairAxis: Vec3;
  normalAxis: Vec3;
  majorAxis: Vec3;
}

function getBasePairLocalBasis(bp: BasePairModel): {
  pairAxis: Vec3;
  normalAxis: Vec3;
  majorAxis: Vec3;
} {
  const pairAxis = vecNormalize(vecSub(bp.strandBC1Prime, bp.strandAC1Prime));
  const dotProd =
    bp.majorGrooveDir.x * pairAxis.x +
    bp.majorGrooveDir.y * pairAxis.y +
    bp.majorGrooveDir.z * pairAxis.z;
  const majorAxis = vecNormalize(vecSub(bp.majorGrooveDir, vecScale(pairAxis, dotProd)));
  const normalAxis = vecNormalize(vecCross(pairAxis, majorAxis));
  return { pairAxis, normalAxis, majorAxis };
}

function projectToLocal(
  pos: Vec3,
  origin: Vec3,
  basis: { pairAxis: Vec3; normalAxis: Vec3; majorAxis: Vec3 },
): Vec3 {
  const rel = vecSub(pos, origin);
  return {
    x: rel.x * basis.pairAxis.x + rel.y * basis.pairAxis.y + rel.z * basis.pairAxis.z,
    y: rel.x * basis.normalAxis.x + rel.y * basis.normalAxis.y + rel.z * basis.normalAxis.z,
    z: rel.x * basis.majorAxis.x + rel.y * basis.majorAxis.y + rel.z * basis.majorAxis.z,
  };
}

function unprojectFromLocal(
  local: Vec3,
  origin: Vec3,
  basis: { pairAxis: Vec3; normalAxis: Vec3; majorAxis: Vec3 },
): Vec3 {
  return {
    x:
      origin.x +
      basis.pairAxis.x * local.x +
      basis.normalAxis.x * local.y +
      basis.majorAxis.x * local.z,
    y:
      origin.y +
      basis.pairAxis.y * local.x +
      basis.normalAxis.y * local.y +
      basis.majorAxis.y * local.z,
    z:
      origin.z +
      basis.pairAxis.z * local.x +
      basis.normalAxis.z * local.y +
      basis.majorAxis.z * local.z,
  };
}

/**
 * Computes an oriented bounding box in Angstroms covering all heavy atoms of a nucleobase
 * (including Thymine's C5-methyl group) without overlapping the complementary strand's base
 * or central Watson-Crick H-bond hitbox.
 */
export function computeBaseHitboxSpec(
  bp: BasePairModel,
  strand: 'A' | 'B',
): HitboxBoxSpec {
  const basis = getBasePairLocalBasis(bp);
  const atoms = bp.atoms.filter((a) => a.layer === 'base' && a.strand === strand);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const a of atoms) {
    const p = projectToLocal(a.position, bp.midpoint, basis);
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  const padOuterX = 0.28;
  const padInnerX = 0.20;
  const padY = 0.54;
  const padZ = 0.50;

  const x0 = strand === 'A' ? minX - padOuterX : minX - padInnerX;
  const x1 = strand === 'A' ? maxX + padInnerX : maxX + padOuterX;
  const y0 = minY - padY;
  const y1 = maxY + padY;
  const z0 = minZ - padZ;
  const z1 = maxZ + padZ;

  const localCenter = {
    x: (x0 + x1) * 0.5,
    y: (y0 + y1) * 0.5,
    z: (z0 + z1) * 0.5,
  };

  return {
    center: unprojectFromLocal(localCenter, bp.midpoint, basis),
    size: { x: x1 - x0, y: y1 - y0, z: z1 - z0 },
    pairAxis: basis.pairAxis,
    normalAxis: basis.normalAxis,
    majorAxis: basis.majorAxis,
  };
}

/**
 * Computes an oriented bounding box in Angstroms covering the inter-strand Watson-Crick
 * hydrogen-bond bridge zone cleanly between the Strand A and Strand B base hitboxes.
 */
export function computeHBondHitboxSpec(bp: BasePairModel): HitboxBoxSpec {
  const basis = getBasePairLocalBasis(bp);
  const atomsA = bp.atoms.filter((a) => a.layer === 'base' && a.strand === 'A');
  const atomsB = bp.atoms.filter((a) => a.layer === 'base' && a.strand === 'B');

  let maxXA = -Infinity;
  for (const a of atomsA) {
    const p = projectToLocal(a.position, bp.midpoint, basis);
    if (p.x > maxXA) maxXA = p.x;
  }

  let minXB = Infinity;
  for (const a of atomsB) {
    const p = projectToLocal(a.position, bp.midpoint, basis);
    if (p.x < minXB) minXB = p.x;
  }

  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const hb of bp.hydrogenBonds) {
    const mid = {
      x: (hb.from.x + hb.to.x) * 0.5,
      y: (hb.from.y + hb.to.y) * 0.5,
      z: (hb.from.z + hb.to.z) * 0.5,
    };
    const p = projectToLocal(mid, bp.midpoint, basis);
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  const padInnerX = 0.20;
  const x0 = maxXA + padInnerX;
  const x1 = minXB - padInnerX;
  const y0 = minY - 0.50;
  const y1 = maxY + 0.50;
  const z0 = minZ - 0.45;
  const z1 = maxZ + 0.45;

  const localCenter = {
    x: (x0 + x1) * 0.5,
    y: (y0 + y1) * 0.5,
    z: (z0 + z1) * 0.5,
  };

  return {
    center: unprojectFromLocal(localCenter, bp.midpoint, basis),
    size: { x: Math.max(0.5, x1 - x0), y: y1 - y0, z: z1 - z0 },
    pairAxis: basis.pairAxis,
    normalAxis: basis.normalAxis,
    majorAxis: basis.majorAxis,
  };
}

