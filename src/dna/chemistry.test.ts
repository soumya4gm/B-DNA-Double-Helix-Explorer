import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_METADATA,
  BASE_PAIR_PIVOT_DEG,
  COMPLEMENTARY_BASE,
  CPPTRAJ_BASE_REFERENCES,
  DNA_CONSTANTS,
  HUMAN_GENE_LOCI,
  type BaseCode,
  type BasePairModel,
  type Vec3,
  buildDnaHelixModel,
  buildFullSpiralModel,
  computeBaseHitboxSpec,
  computeBasePair,
  computeExplodedOffsets,
  computeHBondHitboxSpec,
  distance3,
  getChemicalComponentInfo,
  getPhosphodiesterComponentInfo,
  getPhosphodiesterLinkageSpec,
  isCoreLocusPhosphodiesterInterval,
} from './chemistry';

test('Watson-Crick complementarity and hydrogen bond counts are biologically exact', () => {
  assert.equal(COMPLEMENTARY_BASE.A, 'T');
  assert.equal(COMPLEMENTARY_BASE.T, 'A');
  assert.equal(COMPLEMENTARY_BASE.G, 'C');
  assert.equal(COMPLEMENTARY_BASE.C, 'G');

  const atPair = computeBasePair(0, 'A');
  assert.equal(atPair.strandBBase, 'T');
  assert.equal(atPair.strandAClass, 'Purine');
  assert.equal(atPair.strandBClass, 'Pyrimidine');
  assert.equal(atPair.hydrogenBondCount, 2);
  assert.equal(atPair.hydrogenBonds.length, 2);

  const gcPair = computeBasePair(1, 'G');
  assert.equal(gcPair.strandBBase, 'C');
  assert.equal(gcPair.strandAClass, 'Purine');
  assert.equal(gcPair.strandBClass, 'Pyrimidine');
  assert.equal(gcPair.hydrogenBondCount, 3);
  assert.equal(gcPair.hydrogenBonds.length, 3);
});

test('B-DNA C1-C1 distance and Major/Minor groove asymmetry match canonical parameters', () => {
  const bp = computeBasePair(0, 'G');
  // At 140° glycosidic offset with C1_RADIUS_A = 5.773 Å, C1'-C1' span must be ~10.85 Å
  assert.ok(Math.abs(bp.c1DistanceA - DNA_CONSTANTS.C1_TO_C1_TARGET_A) < 0.05);

  // Hydrogen bond lengths must stay in physical Watson-Crick range (2.4 - 3.3 Å)
  for (const hb of bp.hydrogenBonds) {
    assert.ok(
      hb.lengthAngstroms >= 2.4 && hb.lengthAngstroms <= 3.3,
      `Unexpected H-bond length ${hb.lengthAngstroms}`,
    );
  }
});

test('Purine vs Pyrimidine ring topology and Thymine C5-methyl group are accurate', () => {
  const atPair = computeBasePair(0, 'A');
  // Adenine (Purine): 2 rings (5-membered + 6-membered); Thymine (Pyrimidine): 1 ring + CH3
  const strandARings = atPair.rings.filter((r) => r.strand === 'A' && r.kind !== 'sugar');
  const strandBRings = atPair.rings.filter((r) => r.strand === 'B' && r.kind !== 'sugar');
  assert.equal(strandARings.length, 2);
  assert.equal(strandBRings.length, 1);

  const thymineMethyl = atPair.atoms.find((a) => a.strand === 'B' && a.element === 'CH3');
  assert.ok(thymineMethyl, 'Thymine must include its C5-methyl group');

  const gcPair = computeBasePair(0, 'G');
  const gcMethyl = gcPair.atoms.find((a) => a.element === 'CH3');
  assert.equal(gcMethyl, undefined, 'Guanine-Cytosine pair must not have a Thymine methyl group');
});

test('Antiparallel sugar-phosphate polarity and phosphodiester bridges are continuous', () => {
  const hbb = HUMAN_GENE_LOCI[0];
  const model = buildDnaHelixModel(hbb);

  assert.equal(model.basePairs.length, 22);
  // 21 intervals * 2 strands = 42 inter-nucleotide phosphodiester bonds
  assert.equal(model.phosphodiesterLinks.length, 42);

  // Verify axial rise (3.4 Å per bp) and twist (34.2857° per bp)
  const bp0 = model.basePairs[0];
  const bp1 = model.basePairs[1];
  assert.ok(Math.abs((bp1.centerY - bp0.centerY) - DNA_CONSTANTS.AXIAL_RISE_A) < 1e-6);
  assert.ok(Math.abs((bp1.twistDeg - bp0.twistDeg) - DNA_CONSTANTS.TWIST_PER_BP_DEG) < 1e-6);

  // Verify antiparallel sugar O4' orientation: Strand A O4' lies below C1' (-Y), Strand B O4' lies above C1' (+Y)
  const o4A = bp0.atoms.find((a) => a.strand === 'A' && a.id.endsWith('-O4'))!;
  const c1A = bp0.atoms.find((a) => a.strand === 'A' && a.id.endsWith('-C1'))!;
  const o4B = bp0.atoms.find((a) => a.strand === 'B' && a.id.endsWith('-O4'))!;
  const c1B = bp0.atoms.find((a) => a.strand === 'B' && a.id.endsWith('-C1'))!;
  assert.ok(o4A.position.y < c1A.position.y);
  assert.ok(o4B.position.y > c1B.position.y);

  // Verify every phosphodiester bridge is finite and physically reasonable (< 4.5 Å)
  for (const link of model.phosphodiesterLinks) {
    const len = distance3(link.from, link.to);
    assert.ok(Number.isFinite(len) && len > 0.8 && len < 4.5, `Invalid P-O3' bridge length ${len}`);
  }
});

test('All human gene loci have valid 22-bp sequences and metadata', () => {
  assert.ok(HUMAN_GENE_LOCI.length >= 4);
  for (const locus of HUMAN_GENE_LOCI) {
    assert.equal(locus.sequence5to3.length, 22);
    for (const base of locus.sequence5to3) {
      assert.ok(BASE_METADATA[base], `Unknown base ${base}`);
    }
  }
});

test('Exploded layer offset helper clamps smoothly between 0 and 1', () => {
  const zero = computeExplodedOffsets(0);
  assert.equal(zero.ribbonRadialOffset, 0);
  assert.equal(zero.backboneRadialOffset, 0);
  assert.equal(zero.hydrationScale, 1);

  const full = computeExplodedOffsets(2);
  assert.ok(full.ribbonRadialOffset > full.backboneRadialOffset);
  assert.ok(full.backboneRadialOffset > full.sugarRadialOffset);
});

test('Chemical component metadata returns accurate names, formulas, and descriptions', () => {
  const atPair = computeBasePair(0, 'A');
  const adenine = getChemicalComponentInfo(atPair, 'base', 'A');
  assert.equal(adenine.name, 'Adenine (A)');
  assert.equal(adenine.formula, 'C5H5N5');
  assert.match(adenine.description, /2 Watson-Crick hydrogen bonds/);

  const thymine = getChemicalComponentInfo(atPair, 'base', 'B');
  assert.equal(thymine.name, 'Thymine (T)');
  assert.match(thymine.description, /C5-methyl/);

  const sugar = getChemicalComponentInfo(atPair, 'sugar', 'A');
  assert.equal(sugar.name, '2′-Deoxyribose Sugar');
  assert.equal(sugar.formula, 'C5H10O4');

  const phosphate = getChemicalComponentInfo(atPair, 'phosphate', 'B');
  assert.equal(phosphate.name, 'Phosphate Group & Ester Linkage');
  assert.equal(phosphate.strandLabel, 'Strand B (3′ → 5′)');

  const gcPair = computeBasePair(1, 'G');
  const hbond = getChemicalComponentInfo(gcPair, 'hbond', 'pair');
  assert.equal(hbond.name, 'Watson-Crick Hydrogen Bonds (3)');
  assert.match(hbond.subtitle, /G ≡ C/);
});

test('Full extended spiral model renders all components continuously across both ends', () => {
  const core = buildDnaHelixModel(HUMAN_GENE_LOCI[0]);
  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[0], 18);

  assert.equal(full.basePairs.length, 58);
  assert.equal(full.coreStartIndex, 18);
  assert.equal(full.coreCount, 22);
  assert.equal(full.phosphodiesterLinks.length, 57 * 2);

  // Center 22 base pairs align identically with core model coordinates
  for (let i = 0; i < 22; i++) {
    const cBp: BasePairModel = core.basePairs[i];
    const fBp: BasePairModel = full.basePairs[full.coreStartIndex + i];
    assert.deepEqual(fBp.strandAPhosphate, cBp.strandAPhosphate);
    assert.deepEqual(fBp.strandBPhosphate, cBp.strandBPhosphate);
    assert.equal(fBp.atoms.length, cBp.atoms.length);
    assert.equal(fBp.rings.length, cBp.rings.length);
  }

  // Every extended base pair has complete sugar-phosphate-base stereochemistry
  for (const bp of full.basePairs) {
    assert.ok(bp.atoms.length >= 37);
    assert.ok(bp.rings.length >= 3);
    assert.ok(bp.hydrogenBonds.length === 2 || bp.hydrogenBonds.length === 3);
  }
});

test('Phosphodiester linkage specs accurately trace 3-prime O to P to 5-prime O on both antiparallel strands', () => {
  const model = buildDnaHelixModel(HUMAN_GENE_LOCI[0]); // HBB: 5'-A-T-G-...
  const bp0 = model.basePairs[0]; // A / T
  const bp1 = model.basePairs[1]; // T / A

  // Strand A ascends 5' -> 3': bp0 (3'-O) -> P -> bp1 (O-5')
  const specA = getPhosphodiesterLinkageSpec(bp0, bp1, 'A');
  assert.equal(specA.strand, 'A');
  assert.equal(specA.upstreamBpNumber, 1);
  assert.equal(specA.upstreamBase, 'A');
  assert.equal(specA.downstreamBpNumber, 2);
  assert.equal(specA.downstreamBase, 'T');
  assert.deepEqual(specA.o3PrimePos, bp0.strandAO3Prime);
  assert.deepEqual(specA.phosphatePos, bp1.strandAPhosphate);
  assert.deepEqual(specA.o5PrimePos, bp1.strandAO5Prime);
  assert.ok(specA.o3PrimePos.y < specA.phosphatePos.y && specA.phosphatePos.y < specA.o5PrimePos.y);

  // Strand B descends 5' -> 3': bp1 (3'-O) -> P -> bp0 (O-5')
  const specB = getPhosphodiesterLinkageSpec(bp1, bp0, 'B');
  assert.equal(specB.strand, 'B');
  assert.equal(specB.upstreamBpNumber, 2);
  assert.equal(specB.upstreamBase, 'A');
  assert.equal(specB.downstreamBpNumber, 1);
  assert.equal(specB.downstreamBase, 'T');
  assert.deepEqual(specB.o3PrimePos, bp1.strandBO3Prime);
  assert.deepEqual(specB.phosphatePos, bp0.strandBPhosphate);
  assert.deepEqual(specB.o5PrimePos, bp0.strandBO5Prime);
  assert.ok(specB.o3PrimePos.y > specB.phosphatePos.y && specB.phosphatePos.y > specB.o5PrimePos.y);

  const infoA = getPhosphodiesterComponentInfo(specA);
  assert.equal(infoA.kind, 'phosphodiester');
  assert.match(infoA.formula, /3′-O/);
  assert.match(infoA.description, /Covalent/);
});

test('Core locus phosphodiester interval filter excludes artificial extensions and 22->1 wraps', () => {
  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[0], 18);
  const coreIntervals: number[] = [];
  for (let i = 0; i < full.basePairs.length - 1; i++) {
    if (isCoreLocusPhosphodiesterInterval(full, i)) {
      coreIntervals.push(i);
    }
  }

  // 22-bp core locus has exactly 21 inter-nucleotide intervals (42 total linkages across A & B)
  assert.equal(coreIntervals.length, 21);
  assert.equal(coreIntervals[0], full.coreStartIndex); // 18: nt 1 <-> nt 2
  assert.equal(coreIntervals[coreIntervals.length - 1], full.coreStartIndex + full.coreCount - 2); // 38: nt 21 <-> nt 22

  // Boundary wrap intervals (17: ext 22 -> core 1, 39: core 22 -> ext 1) must be excluded
  assert.equal(isCoreLocusPhosphodiesterInterval(full, 17), false);
  assert.equal(isCoreLocusPhosphodiesterInterval(full, 39), false);

  for (const idx of coreIntervals) {
    const bpCurr = full.basePairs[idx];
    const bpNext = full.basePairs[idx + 1];
    const specA = getPhosphodiesterLinkageSpec(bpCurr, bpNext, 'A', idx);
    const specB = getPhosphodiesterLinkageSpec(bpNext, bpCurr, 'B', idx);
    assert.equal(specA.downstreamBpNumber, specA.upstreamBpNumber + 1);
    assert.equal(specB.upstreamBpNumber, specB.downstreamBpNumber + 1);
  }
});

test('Corrected sugar-phosphate backbone bond lengths and O5-P clearance hold on both strands across core locus', () => {
  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[0], 18);
  const findAtom = (bp: BasePairModel, strand: 'A' | 'B', key: string) =>
    bp.atoms.find((a) => a.id === `${strand}-${key}`)!.position;

  for (let i = full.coreStartIndex; i < full.coreStartIndex + full.coreCount - 1; i++) {
    const bpCurr = full.basePairs[i];
    const bpNext = full.basePairs[i + 1];

    for (const strand of ['A', 'B'] as const) {
      const up = strand === 'A' ? bpCurr : bpNext;
      const dn = strand === 'A' ? bpNext : bpCurr;

      const c3Up = findAtom(up, strand, 'C3');
      const o3Up = findAtom(up, strand, 'O3');
      const pDn = findAtom(dn, strand, 'P');
      const o5Dn = findAtom(dn, strand, 'O5');
      const c5Dn = findAtom(dn, strand, 'C5');
      const c4Dn = findAtom(dn, strand, 'C4');

      const dC3O3 = distance3(c3Up, o3Up);
      const dO3P = distance3(o3Up, pDn);
      const dPO5 = distance3(pDn, o5Dn);
      const dO5C5 = distance3(o5Dn, c5Dn);
      const dC5C4 = distance3(c5Dn, c4Dn);

      assert.ok(Math.abs(dC3O3 - 1.43) < 0.03, `C3'-O3' ${dC3O3} out of range`);
      assert.ok(Math.abs(dO3P - 1.61) < 0.03, `O3'-P ${dO3P} out of range`);
      assert.ok(Math.abs(dPO5 - 1.59) < 0.03, `P-O5' ${dPO5} out of range`);
      assert.ok(Math.abs(dO5C5 - 1.43) < 0.03, `O5'-C5' ${dO5C5} out of range`);
      assert.ok(Math.abs(dC5C4 - 1.52) < 0.03, `C5'-C4' ${dC5C4} out of range`);

      // O5' (0.094 scene units) must clear P (0.155 scene units) -> > 0.249 / 0.24 = 1.0375 Å
      assert.ok(dPO5 > 1.25, `O5' too close to P sphere: ${dPO5}`);
    }
  }
});

test('Phosphate phosphorus exhibits tetrahedral coordination geometry and valid P-O bond lengths on both strands', () => {
  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[0], 18);
  const findAtom = (bp: BasePairModel, strand: 'A' | 'B', key: string) =>
    bp.atoms.find((a) => a.id === `${strand}-${key}`)!.position;

  const angleDeg = (a: { x: number; y: number; z: number }, center: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
    const ux = a.x - center.x;
    const uy = a.y - center.y;
    const uz = a.z - center.z;
    const vx = b.x - center.x;
    const vy = b.y - center.y;
    const vz = b.z - center.z;
    const uLen = Math.hypot(ux, uy, uz);
    const vLen = Math.hypot(vx, vy, vz);
    const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / (uLen * vLen)));
    return (Math.acos(cos) * 180) / Math.PI;
  };

  for (let i = full.coreStartIndex; i < full.coreStartIndex + full.coreCount - 1; i++) {
    const bpCurr = full.basePairs[i];
    const bpNext = full.basePairs[i + 1];

    for (const strand of ['A', 'B'] as const) {
      const up = strand === 'A' ? bpCurr : bpNext;
      const dn = strand === 'A' ? bpNext : bpCurr;
      const idxDn = strand === 'A' ? i + 1 : i;

      const p = findAtom(dn, strand, 'P');
      const o1p = findAtom(dn, strand, 'O1P');
      const o2p = findAtom(dn, strand, 'O2P');
      const o5 = findAtom(dn, strand, 'O5');
      const o3 = findAtom(up, strand, 'O3');

      const dPO1P = distance3(p, o1p);
      const dPO2P = distance3(p, o2p);
      const dPO5 = distance3(p, o5);
      const dPO3 = distance3(p, o3);

      // P-O1P, P-O2P, P-O5' within 1.50-1.60 Å; O3'-P preserved from Stage 5E (~1.61-1.62 Å)
      assert.ok(dPO1P >= 1.50 && dPO1P <= 1.60, `P-O1P ${dPO1P} out of [1.50, 1.60] Å`);
      assert.ok(dPO2P >= 1.50 && dPO2P <= 1.60, `P-O2P ${dPO2P} out of [1.50, 1.60] Å`);
      assert.ok(dPO5 >= 1.50 && dPO5 <= 1.60, `P-O5' ${dPO5} out of [1.50, 1.60] Å`);
      assert.ok(Math.abs(dPO3 - 1.61) < 0.03, `O3'-P ${dPO3} drifted from Stage 5E target`);

      const aO1PO2P = angleDeg(o1p, p, o2p);
      const aO3O5 = angleDeg(o3, p, o5);
      const aO3O1P = angleDeg(o3, p, o1p);
      const aO3O2P = angleDeg(o3, p, o2p);
      const aO5O1P = angleDeg(o5, p, o1p);
      const aO5O2P = angleDeg(o5, p, o2p);

      // Target O1P-P-O2P = 120° ± 3°; ester/non-bridging tetrahedral angles ~107-108°
      assert.ok(Math.abs(aO1PO2P - 120) <= 3, `O1P-P-O2P ${aO1PO2P}° outside 120° ± 3°`);
      assert.ok(aO3O5 >= 104 && aO3O5 <= 112, `O3'-P-O5' ${aO3O5}° out of tetrahedral range`);
      for (const [label, deg] of [
        ['O3-P-O1P', aO3O1P],
        ['O3-P-O2P', aO3O2P],
        ['O5-P-O1P', aO5O1P],
        ['O5-P-O2P', aO5O2P],
      ] as const) {
        assert.ok(deg >= 103 && deg <= 112, `${label} ${deg}° out of tetrahedral range`);
      }

      // Non-bonded steric clearance around O1P / O2P across neighboring base pairs
      for (let k = Math.max(0, idxDn - 1); k <= Math.min(full.basePairs.length - 1, idxDn + 1); k++) {
        for (const atom of full.basePairs[k].atoms) {
          if (k === idxDn && (atom.id === `${strand}-P` || atom.id === `${strand}-O1P` || atom.id === `${strand}-O2P`)) {
            continue;
          }
          assert.ok(distance3(o1p, atom.position) > 2.0, `O1P clash with ${k}:${atom.id}`);
          assert.ok(distance3(o2p, atom.position) > 2.0, `O2P clash with ${k}:${atom.id}`);
        }
      }
    }
  }
});

test('Reconstructed D-2-deoxyribose ring exhibits canonical bond lengths, C2-endo pucker, and D-chirality on both strands', () => {
  type V = { x: number; y: number; z: number };
  const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const dot = (a: V, b: V): number => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a: V, b: V): V => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  });
  const unit = (a: V): V => {
    const len = Math.hypot(a.x, a.y, a.z) || 1;
    return { x: a.x / len, y: a.y / len, z: a.z / len };
  };
  const angleDeg = (a: V, b: V, c: V): number => {
    const u = unit(sub(a, b));
    const v = unit(sub(c, b));
    return (Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * 180) / Math.PI;
  };
  const torsionDeg = (a: V, b: V, c: V, d: V): number => {
    const b1 = sub(b, a);
    const b2 = sub(c, b);
    const b3 = sub(d, c);
    const n1 = cross(b1, b2);
    const n2 = cross(b2, b3);
    return (Math.atan2(dot(unit(b2), cross(n1, n2)), dot(n1, n2)) * 180) / Math.PI;
  };
  const chiralVol = (c: V, a: V, b: V, d: V): number =>
    dot(sub(a, c), cross(sub(b, c), sub(d, c)));

  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[0], 18);
  const findAtom = (bp: BasePairModel, strand: 'A' | 'B', key: string) =>
    bp.atoms.find((a) => a.id === `${strand}-${key}`)!.position;

  for (let i = full.coreStartIndex; i < full.coreStartIndex + full.coreCount; i++) {
    const bp = full.basePairs[i];
    for (const strand of ['A', 'B'] as const) {
      const c1 = findAtom(bp, strand, 'C1');
      const o4 = findAtom(bp, strand, 'O4');
      const c4 = findAtom(bp, strand, 'C4');
      const c3 = findAtom(bp, strand, 'C3');
      const c2 = findAtom(bp, strand, 'C2');
      const c5 = findAtom(bp, strand, 'C5');
      const o3 = findAtom(bp, strand, 'O3');

      // 1. All five sugar-ring bond lengths + C1'-C4' diagonal
      const dC1O4 = distance3(c1, o4);
      const dO4C4 = distance3(o4, c4);
      const dC4C3 = distance3(c4, c3);
      const dC3C2 = distance3(c3, c2);
      const dC2C1 = distance3(c2, c1);
      const dC1C4 = distance3(c1, c4);

      assert.ok(Math.abs(dC1O4 - 1.41) < 0.04, `C1'-O4' ${dC1O4}`);
      assert.ok(Math.abs(dO4C4 - 1.45) < 0.04, `O4'-C4' ${dO4C4}`);
      assert.ok(Math.abs(dC4C3 - 1.52) < 0.04, `C4'-C3' ${dC4C3}`);
      assert.ok(Math.abs(dC3C2 - 1.53) < 0.04, `C3'-C2' ${dC3C2}`);
      assert.ok(Math.abs(dC2C1 - 1.52) < 0.04, `C2'-C1' ${dC2C1}`);
      assert.ok(dC1C4 >= 2.20 && dC1C4 <= 2.40, `C1'-C4' diagonal ${dC1C4}`);

      // 2. Internal ring angles and puckered sum (< 535° non-planar)
      const ringAngles = [
        angleDeg(c2, c1, o4),
        angleDeg(c1, o4, c4),
        angleDeg(o4, c4, c3),
        angleDeg(c4, c3, c2),
        angleDeg(c3, c2, c1),
      ];
      const ringSum = ringAngles.reduce((acc, a) => acc + a, 0);
      assert.ok(ringSum >= 518 && ringSum <= 532, `Sugar ring angle sum ${ringSum}°`);

      // 3. Altona-Sundaralingam C2'-endo pseudorotation & C2' endo displacement toward C5'
      const nu0 = torsionDeg(c4, o4, c1, c2);
      const nu1 = torsionDeg(o4, c1, c2, c3);
      const nu2 = torsionDeg(c1, c2, c3, c4);
      const nu3 = torsionDeg(c2, c3, c4, o4);
      const nu4 = torsionDeg(c3, c4, o4, c1);
      const rad = (deg: number) => (deg * Math.PI) / 180;
      let phaseP =
        (Math.atan2(nu4 + nu1 - (nu3 + nu0), 2 * nu2 * (Math.sin(rad(36)) + Math.sin(rad(72)))) *
          180) /
        Math.PI;
      if (phaseP < 0) phaseP += 360;
      const tauM = Math.abs(nu2 / Math.cos(rad(phaseP)));

      assert.ok(nu2 < -20, `nu2 must be negative for C2'-endo (${nu2}°)`);
      assert.ok(phaseP >= 140 && phaseP <= 175, `Pseudorotation P=${phaseP}° outside C2'-endo`);
      assert.ok(tauM >= 32 && tauM <= 45, `Puckering amplitude tauM=${tauM}° out of range`);

      const n143 = unit(cross(sub(o4, c1), sub(c3, c1)));
      const endoSign = dot(sub(c5, c1), n143) >= 0 ? 1 : -1;
      const c2Disp = dot(sub(c2, c1), n143) * endoSign;
      assert.ok(c2Disp >= 0.45 && c2Disp <= 0.75, `C2' endo displacement ${c2Disp} Å`);

      const delta = torsionDeg(c5, c4, c3, o3);
      assert.ok(delta >= 115 && delta <= 150, `Delta torsion ${delta}° out of C2'-endo range`);

      // 4. D-2'-deoxyribose chirality (matches beta-D configuration on both strands)
      assert.ok(chiralVol(c4, o4, c3, c5) < -1.0, 'C4 chiral center must be D-configuration');
      assert.ok(chiralVol(c3, c4, c2, o3) > 1.0, 'C3 chiral center must be D-configuration');

      // 5. Glycosidic bond, C1' tetrahedral geometry, and anti chi torsion
      const baseCode = strand === 'A' ? bp.strandABase : bp.strandBBase;
      const glycKey = baseCode === 'A' || baseCode === 'G' ? 'N9' : 'N1';
      const orthoKey = baseCode === 'A' || baseCode === 'G' ? 'C4' : 'C2';
      const nGlyc = bp.atoms.find(
        (a) => a.strand === strand && a.layer === 'base' && a.id.endsWith(`-${strand}-${glycKey}`),
      )!.position;
      const cOrtho = bp.atoms.find(
        (a) => a.strand === strand && a.layer === 'base' && a.id.endsWith(`-${strand}-${orthoKey}`),
      )!.position;

      const dC1N = distance3(c1, nGlyc);
      assert.ok(Math.abs(dC1N - 1.45) < 0.04, `Glycosidic C1'-N ${dC1N}`);
      assert.ok(chiralVol(c1, o4, c2, nGlyc) > 1.0, 'C1 anomeric center must be beta-D');

      const aO4C1N = angleDeg(o4, c1, nGlyc);
      const aC2C1N = angleDeg(c2, c1, nGlyc);
      const c1Sum = ringAngles[0] + aO4C1N + aC2C1N;
      assert.ok(aO4C1N >= 106 && aO4C1N <= 118, `O4'-C1'-N ${aO4C1N}°`);
      assert.ok(aC2C1N >= 106 && aC2C1N <= 122, `C2'-C1'-N ${aC2C1N}°`);
      assert.ok(c1Sum >= 325 && c1Sum <= 343, `C1' tetrahedral angle sum ${c1Sum}°`);

      const chi = torsionDeg(o4, c1, nGlyc, cOrtho);
      assert.ok(chi >= -160 && chi <= -100, `Glycosidic chi torsion ${chi}° outside anti B-DNA range`);
    }
  }
});

test('All four human gene loci preserve continuous O3-P connectivity, antiparallel polarity, and global B-DNA geometry', () => {
  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);
    assert.equal(full.basePairs.length, 58);

    for (let i = 0; i < full.basePairs.length - 1; i++) {
      const bpCurr = full.basePairs[i];
      const bpNext = full.basePairs[i + 1];

      // Global B-DNA parameters preserved
      assert.ok(Math.abs(bpCurr.c1DistanceA - DNA_CONSTANTS.C1_TO_C1_TARGET_A) < 0.05);
      assert.ok(Math.abs((bpNext.centerY - bpCurr.centerY) - DNA_CONSTANTS.AXIAL_RISE_A) < 1e-6);
      assert.ok(Math.abs((bpNext.twistDeg - bpCurr.twistDeg) - DNA_CONSTANTS.TWIST_PER_BP_DEG) < 1e-6);

      // Strand A (5'->3' ascending): O3'[i] -> P[i+1] -> O5'[i+1]
      const o3A = bpCurr.strandAO3Prime;
      const pA = bpNext.strandAPhosphate;
      const o5A = bpNext.strandAO5Prime;
      const dO3PA = distance3(o3A, pA);
      assert.ok(Math.abs(dO3PA - 1.61) < 0.03, `${locus.id} Strand A O3'-P=${dO3PA}`);
      assert.ok(o3A.y < pA.y && pA.y < o5A.y, `${locus.id} Strand A polarity broken at ${i}`);

      // Strand B (5'->3' descending): O3'[i+1] -> P[i] -> O5'[i]
      const o3B = bpNext.strandBO3Prime;
      const pB = bpCurr.strandBPhosphate;
      const o5B = bpCurr.strandBO5Prime;
      const dO3PB = distance3(o3B, pB);
      assert.ok(Math.abs(dO3PB - 1.61) < 0.03, `${locus.id} Strand B O3'-P=${dO3PB}`);
      assert.ok(o3B.y > pB.y && pB.y > o5B.y, `${locus.id} Strand B polarity broken at ${i}`);
    }
  }
});

// ============================================================================
// Stage 7D Regression Suite (14 targeted stereochemical & structural tests)
// ============================================================================

function vSub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function vDot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
function vCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
function vUnit(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}
function vAngleDeg(a: Vec3, b: Vec3, c: Vec3): number {
  const u = vUnit(vSub(a, b));
  const v = vUnit(vSub(c, b));
  return (Math.acos(Math.max(-1, Math.min(1, vDot(u, v)))) * 180) / Math.PI;
}
function vTorsionDeg(a: Vec3, b: Vec3, c: Vec3, d: Vec3): number {
  const b1 = vSub(b, a);
  const b2 = vSub(c, b);
  const b3 = vSub(d, c);
  const n1 = vCross(b1, b2);
  const n2 = vCross(b2, b3);
  return (Math.atan2(vDot(vUnit(b2), vCross(n1, n2)), vDot(n1, n2)) * 180) / Math.PI;
}
function findLayerAtom(bp: BasePairModel, strand: 'A' | 'B', layer: 'sugar' | 'backbone' | 'base', key: string): Vec3 {
  const found = bp.atoms.find((a) => a.strand === strand && a.layer === layer && a.id.endsWith(`-${key}`));
  assert.ok(found, `Missing ${layer} atom ${strand}-${key}`);
  return found.position;
}

test('Stage 7D-1: Verbatim AMBER CPPTRAJ AxisType base references and rigid placement distances match exactly', () => {
  assert.deepEqual(CPPTRAJ_BASE_REFERENCES.A.c1Ref, { x: -2.479, y: 5.346, z: 0.0 });
  assert.deepEqual(CPPTRAJ_BASE_REFERENCES.T.c1Ref, { x: -2.481, y: 5.354, z: 0.0 });
  assert.deepEqual(CPPTRAJ_BASE_REFERENCES.G.c1Ref, { x: -2.477, y: 5.399, z: 0.0 });
  assert.deepEqual(CPPTRAJ_BASE_REFERENCES.C.c1Ref, { x: -2.477, y: 5.402, z: 0.0 });

  assert.equal(CPPTRAJ_BASE_REFERENCES.A.atoms.length, 10);
  assert.equal(CPPTRAJ_BASE_REFERENCES.T.atoms.length, 9);
  assert.equal(CPPTRAJ_BASE_REFERENCES.G.atoms.length, 11);
  assert.equal(CPPTRAJ_BASE_REFERENCES.C.atoms.length, 8);

  // Verify rigid transformation preserves every pairwise heavy-atom distance from CPPTRAJ_BASE_REFERENCES
  for (const code of ['A', 'T', 'G', 'C'] as const) {
    const bp = computeBasePair(3, code);
    const ref = CPPTRAJ_BASE_REFERENCES[code];
    for (let i = 0; i < ref.atoms.length; i++) {
      const ra = ref.atoms[i];
      const wa = findLayerAtom(bp, 'A', 'base', ra.key);
      assert.ok(
        Math.abs(distance3(bp.strandAC1Prime, wa) - distance3(ref.c1Ref, ra)) < 1e-6,
        `${code} C1'-${ra.key} distance drifted`,
      );
      for (let j = i + 1; j < ref.atoms.length; j++) {
        const rb = ref.atoms[j];
        const wb = findLayerAtom(bp, 'A', 'base', rb.key);
        assert.ok(
          Math.abs(distance3(wa, wb) - distance3(ra, rb)) < 1e-6,
          `${code} ${ra.key}-${rb.key} internal geometry distorted`,
        );
      }
    }
  }
});

test('Stage 7D-2: Purine and pyrimidine ring topology, planarity, bond lengths, Kekule orders, and T-CH3 are exact', () => {
  for (const code of ['A', 'T', 'G', 'C'] as const) {
    const ref = CPPTRAJ_BASE_REFERENCES[code];
    for (const a of ref.atoms) {
      assert.ok(Math.abs(a.z) <= 0.002, `${code} ${a.key} non-planar z=${a.z}`);
    }
  }

  const gBp = computeBasePair(0, 'G');
  const gBaseBonds = gBp.covalentBonds.filter((b) => b.layer === 'base' && b.strand === 'A');
  assert.equal(gBaseBonds.length, 12);
  // Confirm Guanine C2-N3 double bond (order === 2) in lactam conjugation
  const c2Pos = findLayerAtom(gBp, 'A', 'base', 'C2');
  const n3Pos = findLayerAtom(gBp, 'A', 'base', 'N3');
  const c2N3Bond = gBaseBonds.find(
    (b) =>
      (distance3(b.from, c2Pos) < 1e-6 && distance3(b.to, n3Pos) < 1e-6) ||
      (distance3(b.from, n3Pos) < 1e-6 && distance3(b.to, c2Pos) < 1e-6),
  );
  assert.ok(c2N3Bond && c2N3Bond.order === 2, 'Guanine C2-N3 must be a double bond (order 2)');

  // Check Thymine C5-CH3 bond length (~1.496 Å in Olson/CPPTRAJ)
  const tBp = computeBasePair(0, 'T');
  const c5Pos = findLayerAtom(tBp, 'A', 'base', 'C5');
  const ch3Pos = findLayerAtom(tBp, 'A', 'base', 'CH3');
  const dC5CH3 = distance3(c5Pos, ch3Pos);
  assert.ok(Math.abs(dC5CH3 - 1.496) < 0.01, `T C5-CH3 length ${dC5CH3}`);
});

test('Stage 7D-3: Glycosidic C1-N9 and C1-N1 bond lengths match CPPTRAJ references across A, T, G, and C', () => {
  const expected: Record<BaseCode, { key: string; len: number }> = {
    A: { key: 'N9', len: 1.4596 },
    G: { key: 'N9', len: 1.4596 },
    T: { key: 'N1', len: 1.4704 },
    C: { key: 'N1', len: 1.4699 },
  };
  for (const code of ['A', 'T', 'G', 'C'] as const) {
    const bp = computeBasePair(2, code);
    const partner = COMPLEMENTARY_BASE[code];
    const nA = findLayerAtom(bp, 'A', 'base', expected[code].key);
    const nB = findLayerAtom(bp, 'B', 'base', expected[partner].key);
    assert.ok(Math.abs(distance3(bp.strandAC1Prime, nA) - expected[code].len) < 0.002);
    assert.ok(Math.abs(distance3(bp.strandBC1Prime, nB) - expected[partner].len) < 0.002);
  }
});

test('Stage 7D-4: Glycosidic angles, C1 tetrahedral sum, lambda, and anti chi torsion hold for all four bases', () => {
  for (const code of ['A', 'T', 'G', 'C'] as const) {
    const bp = computeBasePair(1, code);
    for (const st of ['A', 'B'] as const) {
      const bCode = st === 'A' ? bp.strandABase : bp.strandBBase;
      const c1 = findLayerAtom(bp, st, 'sugar', 'C1');
      const o4 = findLayerAtom(bp, st, 'sugar', 'O4');
      const c2 = findLayerAtom(bp, st, 'sugar', 'C2');
      const partnerC1 = st === 'A' ? bp.strandBC1Prime : bp.strandAC1Prime;
      const glycKey = bCode === 'A' || bCode === 'G' ? 'N9' : 'N1';
      const orthoKey = bCode === 'A' || bCode === 'G' ? 'C4' : 'C2';
      const nGlyc = findLayerAtom(bp, st, 'base', glycKey);
      const cOrtho = findLayerAtom(bp, st, 'base', orthoKey);

      const aO4C1N = vAngleDeg(o4, c1, nGlyc);
      const aC2C1N = vAngleDeg(c2, c1, nGlyc);
      const aO4C1C2 = vAngleDeg(o4, c1, c2);
      const c1Sum = aO4C1N + aC2C1N + aO4C1C2;
      const lambda = vAngleDeg(partnerC1, c1, nGlyc);
      const chi = vTorsionDeg(o4, c1, nGlyc, cOrtho);

      assert.ok(aO4C1N >= 108.5 && aO4C1N <= 109.6, `${bCode} O4'-C1'-N=${aO4C1N}`);
      assert.ok(aC2C1N >= 114.4 && aC2C1N <= 115.6, `${bCode} C2'-C1'-N=${aC2C1N}`);
      assert.ok(c1Sum >= 328.0 && c1Sum <= 332.0, `${bCode} C1' sum=${c1Sum}`);
      assert.ok(lambda >= 52.5 && lambda <= 54.0, `${bCode} lambda=${lambda}`);
      assert.ok(chi >= -112.0 && chi <= -110.5, `${bCode} chi=${chi}`);
    }
  }
});

test('Stage 7D-5: Stage 7C M1 sugar exhibits exact C2-endo pucker and beta-D chirality on both strands', () => {
  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[1], 18);
  for (let i = full.coreStartIndex; i < full.coreStartIndex + full.coreCount; i++) {
    const bp = full.basePairs[i];
    for (const st of ['A', 'B'] as const) {
      const c1 = findLayerAtom(bp, st, 'sugar', 'C1');
      const o4 = findLayerAtom(bp, st, 'sugar', 'O4');
      const c4 = findLayerAtom(bp, st, 'sugar', 'C4');
      const c3 = findLayerAtom(bp, st, 'sugar', 'C3');
      const c2 = findLayerAtom(bp, st, 'sugar', 'C2');
      const c5 = findLayerAtom(bp, st, 'sugar', 'C5');
      const o3 = findLayerAtom(bp, st, 'backbone', 'O3');

      const nu0 = vTorsionDeg(c4, o4, c1, c2);
      const nu1 = vTorsionDeg(o4, c1, c2, c3);
      const nu2 = vTorsionDeg(c1, c2, c3, c4);
      const nu3 = vTorsionDeg(c2, c3, c4, o4);
      const nu4 = vTorsionDeg(c3, c4, o4, c1);
      const rad = (deg: number) => (deg * Math.PI) / 180;
      let P =
        (Math.atan2(nu4 + nu1 - (nu3 + nu0), 2 * nu2 * (Math.sin(rad(36)) + Math.sin(rad(72)))) *
          180) /
        Math.PI;
      if (P < 0) P += 360;
      const tauM = Math.abs(nu2 / Math.cos(rad(P)));
      const delta = vTorsionDeg(c5, c4, c3, o3);

      assert.ok(Math.abs(P - 152.93) < 0.25, `P=${P}`);
      assert.ok(Math.abs(tauM - 35.34) < 0.25, `tauM=${tauM}`);
      assert.ok(Math.abs(delta - 129.65) < 0.25, `delta=${delta}`);
    }
  }
});

test('Stage 7D-6: Phosphate tetrahedral geometry and backbone bond lengths match M1 across all 456 linkages', () => {
  let linkageCount = 0;
  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);
    for (let i = 0; i < full.basePairs.length - 1; i++) {
      const bpCurr = full.basePairs[i];
      const bpNext = full.basePairs[i + 1];
      for (const st of ['A', 'B'] as const) {
        linkageCount++;
        const up = st === 'A' ? bpCurr : bpNext;
        const dn = st === 'A' ? bpNext : bpCurr;
        const o3 = findLayerAtom(up, st, 'backbone', 'O3');
        const p = findLayerAtom(dn, st, 'backbone', 'P');
        const o1p = findLayerAtom(dn, st, 'backbone', 'O1P');
        const o2p = findLayerAtom(dn, st, 'backbone', 'O2P');
        const o5 = findLayerAtom(dn, st, 'backbone', 'O5');

        assert.ok(Math.abs(distance3(o3, p) - 1.6052) < 0.005);
        assert.ok(Math.abs(distance3(p, o5) - 1.5775) < 0.005);
        assert.ok(Math.abs(distance3(p, o1p) - 1.520) < 0.005);
        assert.ok(Math.abs(distance3(p, o2p) - 1.520) < 0.005);

        assert.ok(Math.abs(vAngleDeg(o1p, p, o2p) - 119.98) < 0.2);
        assert.ok(Math.abs(vAngleDeg(o3, p, o5) - 104.91) < 0.2);
        assert.ok(Math.abs(vAngleDeg(o3, p, o1p) - 107.75) < 0.2);
        assert.ok(Math.abs(vAngleDeg(o3, p, o2p) - 107.75) < 0.2);
        assert.ok(Math.abs(vAngleDeg(o5, p, o1p) - 107.75) < 0.2);
        assert.ok(Math.abs(vAngleDeg(o5, p, o2p) - 107.75) < 0.2);
      }
    }
  }
  assert.equal(linkageCount, 456);
});

test('Stage 7D-7: BI-family backbone torsion angles hold cleanly on both strands', () => {
  const full = buildFullSpiralModel(HUMAN_GENE_LOCI[2], 18);
  const bp0 = full.basePairs[20];
  const bp1 = full.basePairs[21];
  for (const st of ['A', 'B'] as const) {
    const up = st === 'A' ? bp0 : bp1;
    const dn = st === 'A' ? bp1 : bp0;
    const o3u = findLayerAtom(up, st, 'backbone', 'O3');
    const c3u = findLayerAtom(up, st, 'sugar', 'C3');
    const c4u = findLayerAtom(up, st, 'sugar', 'C4');
    const p = findLayerAtom(dn, st, 'backbone', 'P');
    const o5 = findLayerAtom(dn, st, 'backbone', 'O5');
    const c5 = findLayerAtom(dn, st, 'sugar', 'C5');
    const c4 = findLayerAtom(dn, st, 'sugar', 'C4');
    const c3 = findLayerAtom(dn, st, 'sugar', 'C3');
    const o3 = findLayerAtom(dn, st, 'backbone', 'O3');

    const alpha = vTorsionDeg(o3u, p, o5, c5);
    const beta = vTorsionDeg(p, o5, c5, c4);
    const gamma = vTorsionDeg(o5, c5, c4, c3);
    const delta = vTorsionDeg(c5, c4, c3, o3);
    const epsilon = vTorsionDeg(c4u, c3u, o3u, p);
    const zeta = vTorsionDeg(c3u, o3u, p, o5);

    assert.ok(Math.abs(alpha - -60.36) < 0.3, `alpha=${alpha}`);
    assert.ok(Math.abs(beta - 160.89) < 0.3, `beta=${beta}`);
    assert.ok(Math.abs(gamma - 46.02) < 0.3, `gamma=${gamma}`);
    assert.ok(Math.abs(delta - 129.65) < 0.3, `delta=${delta}`);
    assert.ok(Math.abs(epsilon - -158.10) < 0.3, `epsilon=${epsilon}`);
    assert.ok(Math.abs(zeta - -108.95) < 0.3, `zeta=${zeta}`);
    assert.ok(epsilon - zeta < -30, `BI substate requires eps - zeta < 0 (${epsilon - zeta})`);
  }
});

test('Stage 7D-8: Chemistry-driven Watson-Crick donor/acceptor identities and H-bond lengths hold in both orientations', () => {
  assert.equal(BASE_PAIR_PIVOT_DEG.AT, -1.4);
  assert.equal(BASE_PAIR_PIVOT_DEG.GC, -1.2);

  for (const code of ['A', 'T'] as const) {
    const bp = computeBasePair(0, code);
    const labels = bp.hydrogenBonds.map((h) => `${h.donorLabel}->${h.acceptorLabel}`);
    assert.deepEqual(labels, ['A(N6)->T(O4)', 'T(N3)->A(N1)']);
    assert.ok(Math.abs(bp.hydrogenBonds[0].lengthAngstroms - 2.9942) < 0.01);
    assert.ok(Math.abs(bp.hydrogenBonds[1].lengthAngstroms - 3.0224) < 0.01);
  }

  for (const code of ['G', 'C'] as const) {
    const bp = computeBasePair(0, code);
    const labels = bp.hydrogenBonds.map((h) => `${h.donorLabel}->${h.acceptorLabel}`);
    assert.deepEqual(labels, ['C(N4)->G(O6)', 'G(N1)->C(N3)', 'G(N2)->C(O2)']);
    assert.ok(Math.abs(bp.hydrogenBonds[0].lengthAngstroms - 2.8774) < 0.01);
    assert.ok(Math.abs(bp.hydrogenBonds[1].lengthAngstroms - 2.9745) < 0.01);
    assert.ok(Math.abs(bp.hydrogenBonds[2].lengthAngstroms - 2.9355) < 0.01);
  }
});

test('Stage 7D-9: Exact A-T/T-A and G-C/C-G dyad symmetry preserves matching H-bond lengths and zero stagger', () => {
  for (const [fwd, rev] of [
    ['A', 'T'],
    ['G', 'C'],
  ] as const) {
    const bpFwd = computeBasePair(5, fwd);
    const bpRev = computeBasePair(5, rev);
    assert.equal(bpFwd.hydrogenBonds.length, bpRev.hydrogenBonds.length);
    for (let k = 0; k < bpFwd.hydrogenBonds.length; k++) {
      assert.ok(
        Math.abs(bpFwd.hydrogenBonds[k].lengthAngstroms - bpRev.hydrogenBonds[k].lengthAngstroms) < 1e-6,
      );
    }
    // Zero artificial out-of-plane stagger relative to base-pair plane normal
    const ex = vUnit(vSub(bpFwd.strandBC1Prime, bpFwd.strandAC1Prime));
    const ey = vUnit(bpFwd.majorGrooveDir);
    const ez = vCross(ex, ey);
    for (const atom of bpFwd.atoms.filter((a) => a.layer === 'base')) {
      const zOff = Math.abs(vDot(vSub(atom.position, bpFwd.midpoint), ez));
      assert.ok(zOff <= 0.002, `Out-of-plane stagger/buckle ${zOff} for ${atom.id}`);
    }
  }
});

test('Stage 7D-10: Antiparallel strand polarity holds monotonically across all 456 linkages', () => {
  let count = 0;
  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);
    for (let i = 0; i < full.basePairs.length - 1; i++) {
      const curr = full.basePairs[i];
      const next = full.basePairs[i + 1];
      assert.ok(
        curr.strandAO3Prime.y < next.strandAPhosphate.y &&
          next.strandAPhosphate.y < next.strandAO5Prime.y,
      );
      assert.ok(
        next.strandBO3Prime.y > curr.strandBPhosphate.y &&
          curr.strandBPhosphate.y > curr.strandBO5Prime.y,
      );
      count += 2;
    }
  }
  assert.equal(count, 456);
});

test('Stage 7D-11: All four human genomic loci retain exact 22-bp sequences and canonical identities', () => {
  assert.deepEqual(
    HUMAN_GENE_LOCI.map((l) => l.id),
    ['hbb', 'tp53', 'brca1', 'telomere'],
  );
  assert.equal(HUMAN_GENE_LOCI[0].sequence5to3.join(''), 'ATGGTGCACCTGACTCCTGAGG');
  assert.equal(HUMAN_GENE_LOCI[1].sequence5to3.join(''), 'GGCATGAACCGGAGGCCCATCC');
  assert.equal(HUMAN_GENE_LOCI[2].sequence5to3.join(''), 'ATGGATTTATCTGCTCTTCGCG');
  assert.equal(HUMAN_GENE_LOCI[3].sequence5to3.join(''), 'TTAGGGTTAGGGTTAGGGTTAG');
});

test('Stage 7D-12: Full 4-locus x 58-bp steric check passes all six clash thresholds (232 bp, 464 nt, 456 linkages)', () => {
  const baseEdges = (code: BaseCode): Array<[string, string]> => {
    if (code === 'A') {
      return [
        ['N9', 'C8'], ['C8', 'N7'], ['N7', 'C5'], ['C5', 'C4'], ['C4', 'N9'],
        ['C5', 'C6'], ['C6', 'N1'], ['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C6', 'N6'],
      ];
    }
    if (code === 'G') {
      return [
        ['N9', 'C8'], ['C8', 'N7'], ['N7', 'C5'], ['C5', 'C4'], ['C4', 'N9'],
        ['C5', 'C6'], ['C6', 'N1'], ['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C6', 'O6'], ['C2', 'N2'],
      ];
    }
    if (code === 'T') {
      return [
        ['N1', 'C6'], ['C6', 'C5'], ['C5', 'C4'], ['C4', 'N3'], ['N3', 'C2'],
        ['C2', 'N1'], ['C2', 'O2'], ['C4', 'O4'], ['C5', 'CH3'],
      ];
    }
    return [
      ['N1', 'C6'], ['C6', 'C5'], ['C5', 'C4'], ['C4', 'N3'], ['N3', 'C2'],
      ['C2', 'N1'], ['C2', 'O2'], ['C4', 'N4'],
    ];
  };
  const backEdges: Array<[string, string]> = [
    ['P', 'O1P'], ['P', 'O2P'], ['P', 'O5'], ['O5', 'C5'], ['C5', 'C4'],
    ['C4', 'O4'], ['O4', 'C1'], ['C1', 'C2'], ['C2', 'C3'], ['C3', 'C4'], ['C3', 'O3'],
  ];

  const shortestGraphSteps = (adj: Map<string, string[]>, start: string) => {
    const dist = new Map<string, number>([[start, 0]]);
    const queue = [start];
    while (queue.length > 0) {
      const u = queue.shift()!;
      const du = dist.get(u)!;
      if (du >= 5) continue;
      for (const v of adj.get(u) ?? []) {
        if (!dist.has(v)) {
          dist.set(v, du + 1);
          queue.push(v);
        }
      }
    }
    return dist;
  };

  let totalBp = 0;
  let totalNt = 0;
  let minIntra14 = Infinity;
  let minIntra15 = Infinity;
  let minSameInter = Infinity;
  let minCrossNonHb = Infinity;
  let minBaseStack = Infinity;
  let minSugarBase = Infinity;

  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);
    totalBp += full.basePairs.length;

    for (let i = 0; i < full.basePairs.length; i++) {
      const bp = full.basePairs[i];
      for (const st of ['A', 'B'] as const) {
        totalNt++;
        const bCode = st === 'A' ? bp.strandABase : bp.strandBBase;
        const glyc = bCode === 'A' || bCode === 'G' ? 'N9' : 'N1';
        const atoms = bp.atoms.filter((a) => a.strand === st);
        const adj = new Map<string, string[]>();
        const addE = (u: string, v: string) => {
          if (!adj.has(u)) adj.set(u, []);
          if (!adj.has(v)) adj.set(v, []);
          adj.get(u)!.push(v);
          adj.get(v)!.push(u);
        };
        for (const [u, v] of backEdges) addE(u, v);
        for (const [u, v] of baseEdges(bCode)) addE(u, v);
        addE('C1', glyc);

        for (let a = 0; a < atoms.length; a++) {
          const ka = atoms[a].id.split('-').pop()!;
          const gd = shortestGraphSteps(adj, ka);
          for (let b = a + 1; b < atoms.length; b++) {
            const kb = atoms[b].id.split('-').pop()!;
            const steps = gd.get(kb) ?? 99;
            const d = distance3(atoms[a].position, atoms[b].position);
            if (steps >= 3) minIntra14 = Math.min(minIntra14, d);
            if (steps >= 4) minIntra15 = Math.min(minIntra15, d);
            if (
              steps >= 3 &&
              ((atoms[a].layer === 'sugar' && atoms[b].layer === 'base') ||
                (atoms[b].layer === 'sugar' && atoms[a].layer === 'base'))
            ) {
              minSugarBase = Math.min(minSugarBase, d);
            }
          }
        }
      }

      const aAtoms = bp.atoms.filter((a) => a.strand === 'A');
      const bAtoms = bp.atoms.filter((a) => a.strand === 'B');
      const hbSet = new Set(bp.hydrogenBonds.map((h) => `${h.donorLabel}|${h.acceptorLabel}`));
      for (const aa of aAtoms) {
        for (const ba of bAtoms) {
          const kA = aa.id.split('-').pop()!;
          const kB = ba.id.split('-').pop()!;
          const t1 = `${bp.strandABase}(${kA})|${bp.strandBBase}(${kB})`;
          const t2 = `${bp.strandBBase}(${kB})|${bp.strandABase}(${kA})`;
          if (hbSet.has(t1) || hbSet.has(t2)) continue;
          minCrossNonHb = Math.min(minCrossNonHb, distance3(aa.position, ba.position));
        }
      }
    }

    for (let i = 0; i < full.basePairs.length; i++) {
      for (let j = i + 1; j < full.basePairs.length; j++) {
        const bpi = full.basePairs[i];
        const bpj = full.basePairs[j];
        for (const st of ['A', 'B'] as const) {
          const ai = bpi.atoms.filter((a) => a.strand === st);
          const aj = bpj.atoms.filter((a) => a.strand === st);
          for (const u of ai) {
            const ku = u.id.split('-').pop()!;
            for (const v of aj) {
              const kv = v.id.split('-').pop()!;
              if (j === i + 1) {
                const upK = st === 'A' ? ku : kv;
                const dnK = st === 'A' ? kv : ku;
                const isBridge12 = upK === 'O3' && dnK === 'P';
                const isBridge13 =
                  (upK === 'C3' && dnK === 'P') ||
                  (upK === 'O3' && (dnK === 'O1P' || dnK === 'O2P' || dnK === 'O5'));
                if (isBridge12 || isBridge13) continue;
              }
              const d = distance3(u.position, v.position);
              minSameInter = Math.min(minSameInter, d);
              if (u.layer === 'base' && v.layer === 'base') {
                minBaseStack = Math.min(minBaseStack, d);
              }
            }
          }
        }
      }
    }
  }

  assert.equal(totalBp, 232);
  assert.equal(totalNt, 464);
  assert.ok(minIntra14 > 2.35, `minIntra14=${minIntra14}`);
  assert.ok(minIntra15 > 2.50, `minIntra15=${minIntra15}`);
  assert.ok(minSameInter > 2.50, `minSameInter=${minSameInter}`);
  assert.ok(minCrossNonHb > 2.50, `minCrossNonHb=${minCrossNonHb}`);
  assert.ok(minBaseStack > 2.80, `minBaseStack=${minBaseStack}`);
  assert.ok(minSugarBase > 2.50, `minSugarBase=${minSugarBase}`);
});

test('Stage 7D-13: Base hitboxes strictly enclose all base heavy atoms including Thymine CH3 without strand or H-bond overlap', () => {
  for (const code of ['A', 'T', 'G', 'C'] as const) {
    const bp = computeBasePair(7, code);
    const boxA = computeBaseHitboxSpec(bp, 'A');
    const boxB = computeBaseHitboxSpec(bp, 'B');
    const boxHB = computeHBondHitboxSpec(bp);

    const projectX = (p: Vec3) => vDot(vSub(p, bp.midpoint), boxA.pairAxis);

    for (const st of ['A', 'B'] as const) {
      const box = st === 'A' ? boxA : boxB;
      const baseAtoms = bp.atoms.filter((a) => a.layer === 'base' && a.strand === st);
      for (const atom of baseAtoms) {
        const rel = vSub(atom.position, box.center);
        assert.ok(Math.abs(vDot(rel, box.pairAxis)) <= box.size.x * 0.5 - 0.15, `${atom.id} x edge`);
        assert.ok(Math.abs(vDot(rel, box.normalAxis)) <= box.size.y * 0.5 - 0.15, `${atom.id} y edge`);
        assert.ok(Math.abs(vDot(rel, box.majorAxis)) <= box.size.z * 0.5 - 0.15, `${atom.id} z edge`);
      }
    }

    // Strand A, H-bond, and Strand B hitboxes partition pairAxis cleanly without overlap
    const maxA = projectX(boxA.center) + boxA.size.x * 0.5;
    const minHB = projectX(boxHB.center) - boxHB.size.x * 0.5;
    const maxHB = projectX(boxHB.center) + boxHB.size.x * 0.5;
    const minB = projectX(boxB.center) - boxB.size.x * 0.5;
    assert.ok(maxA <= minHB + 1e-6, `Base A overlaps H-bond hitbox: ${maxA} vs ${minHB}`);
    assert.ok(maxHB <= minB + 1e-6, `H-bond overlaps Base B hitbox: ${maxHB} vs ${minB}`);

    for (const hb of bp.hydrogenBonds) {
      const mid = {
        x: (hb.from.x + hb.to.x) * 0.5,
        y: (hb.from.y + hb.to.y) * 0.5,
        z: (hb.from.z + hb.to.z) * 0.5,
      };
      const rel = vSub(mid, boxHB.center);
      assert.ok(Math.abs(vDot(rel, boxHB.pairAxis)) <= boxHB.size.x * 0.5 + 1e-6);
      assert.ok(Math.abs(vDot(rel, boxHB.normalAxis)) <= boxHB.size.y * 0.5 + 1e-6);
      assert.ok(Math.abs(vDot(rel, boxHB.majorAxis)) <= boxHB.size.z * 0.5 + 1e-6);
    }
  }
});

test('Stage 7D-14: Ribbon and C1 anchors, backbone paths, and helical symmetry are preserved across all loci', () => {
  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);
    assert.equal(full.strandABackbonePath.length, 58);
    assert.equal(full.strandBBackbonePath.length, 58);
    assert.ok(Math.abs(full.totalHeightA - 57 * 3.4) < 1e-6);
    assert.ok(Math.abs(full.totalTwistDeg - 57 * (360 / 10.5)) < 1e-6);

    for (let i = 0; i < full.basePairs.length; i++) {
      const bp = full.basePairs[i];
      const rC1A = Math.hypot(bp.strandAC1Prime.x, bp.strandAC1Prime.z);
      const rC1B = Math.hypot(bp.strandBC1Prime.x, bp.strandBC1Prime.z);
      assert.ok(Math.abs(rC1A - DNA_CONSTANTS.C1_RADIUS_A) < 1e-6);
      assert.ok(Math.abs(rC1B - DNA_CONSTANTS.C1_RADIUS_A) < 1e-6);

      assert.deepEqual(full.strandABackbonePath[i], bp.strandARibbonAnchor);
      assert.deepEqual(full.strandBBackbonePath[i], bp.strandBRibbonAnchor);
      const rRibA = Math.hypot(bp.strandARibbonAnchor.x, bp.strandARibbonAnchor.z);
      const rRibB = Math.hypot(bp.strandBRibbonAnchor.x, bp.strandBRibbonAnchor.z);
      const expectedRibR = Math.hypot(DNA_CONSTANTS.PHOSPHATE_RADIUS_A, 2.05);
      assert.ok(Math.abs(rRibA - expectedRibR) < 1e-6);
      assert.ok(Math.abs(rRibB - expectedRibR) < 1e-6);
    }
  }
});

// ============================================================================
// Stage 7F Steric Regression Expansion (2 targeted full-search tests)
// ============================================================================

test('Stage 7F-1: Complete cross-strand non-hydrogen-bond steric search across all 4 loci x 58 bp (same-index and different-index)', (t) => {
  const THRESHOLD_A = 2.50;
  let candidateCount = 0;
  let excludedCount = 0;
  let evaluatedCount = 0;
  let violationCount = 0;
  const violations: string[] = [];

  let globalMin = {
    dist: Infinity,
    locusId: '',
    idxA: -1,
    baseA: '' as BaseCode,
    atomA: '',
    idxB: -1,
    baseB: '' as BaseCode,
    atomB: '',
  };

  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);

    for (let i = 0; i < full.basePairs.length; i++) {
      const bpA = full.basePairs[i];
      const atomsA = bpA.atoms.filter((a) => a.strand === 'A');

      for (let j = 0; j < full.basePairs.length; j++) {
        const bpB = full.basePairs[j];
        const atomsB = bpB.atoms.filter((a) => a.strand === 'B');

        // Explicit intentional Watson-Crick heavy-atom donor-acceptor pairs exist ONLY at i === j
        const intentionalWcPairs = new Set<string>();
        if (i === j) {
          for (const hb of bpA.hydrogenBonds) {
            intentionalWcPairs.add(`${hb.donorLabel}|${hb.acceptorLabel}`);
            intentionalWcPairs.add(`${hb.acceptorLabel}|${hb.donorLabel}`);
          }
        }

        for (const aa of atomsA) {
          const keyA = aa.id.split('-').pop()!;
          const tagA = `${bpA.strandABase}(${keyA})`;

          for (const ba of atomsB) {
            const keyB = ba.id.split('-').pop()!;
            const tagB = `${bpB.strandBBase}(${keyB})`;
            candidateCount++;

            // Exclude ONLY the specific intentional Watson-Crick H-bonded atom pairs (layer === 'base')
            if (
              i === j &&
              aa.layer === 'base' &&
              ba.layer === 'base' &&
              intentionalWcPairs.has(`${tagA}|${tagB}`)
            ) {
              excludedCount++;
              continue;
            }

            evaluatedCount++;
            const d = distance3(aa.position, ba.position);

            if (d < globalMin.dist) {
              globalMin = {
                dist: d,
                locusId: locus.id,
                idxA: i,
                baseA: bpA.strandABase,
                atomA: `${aa.layer}:${aa.id}`,
                idxB: j,
                baseB: bpB.strandBBase,
                atomB: `${ba.layer}:${ba.id}`,
              };
            }

            if (d <= THRESHOLD_A) {
              violationCount++;
              if (violations.length < 10) {
                violations.push(
                  `${locus.id} A[idx=${i}:${bpA.strandABase} ${aa.layer}:${aa.id}]--B[idx=${j}:${bpB.strandBBase} ${ba.layer}:${ba.id}] = ${d.toFixed(4)} Å`,
                );
              }
            }
          }
        }
      }
    }
  }

  // Each of 4 loci has 58 bp; each bp has 2 or 3 intentional WC H-bond atom pairs (same-index only)
  const expectedExcluded = HUMAN_GENE_LOCI.reduce((acc, locus) => {
    const full = buildFullSpiralModel(locus, 18);
    return acc + full.basePairs.reduce((s, bp) => s + bp.hydrogenBonds.length, 0);
  }, 0);
  assert.equal(excludedCount, expectedExcluded, 'Excluded count must equal exact intentional WC H-bond atom-pair count');

  t.diagnostic(
    `[Stage 7F-1] candidates=${candidateCount}, excluded=${excludedCount} (WC D-A pairs), evaluated=${evaluatedCount}, violations=${violationCount}, min=${globalMin.dist.toFixed(4)} Å at ${globalMin.locusId} A[idx=${globalMin.idxA}:${globalMin.baseA} ${globalMin.atomA}]--B[idx=${globalMin.idxB}:${globalMin.baseB} ${globalMin.atomB}]`,
  );

  assert.equal(
    violationCount,
    0,
    `Found ${violationCount} cross-strand non-HB clashes <= ${THRESHOLD_A} Å: ${violations.join('; ')}`,
  );
  assert.ok(
    globalMin.dist > THRESHOLD_A,
    `Global cross-strand min ${globalMin.dist.toFixed(4)} Å <= ${THRESHOLD_A} Å (${globalMin.locusId} ${globalMin.atomA}--${globalMin.atomB})`,
  );
  // Regression check against Stage 7E independently reproduced minimum (~3.4391 Å)
  assert.ok(
    Math.abs(globalMin.dist - 3.4391) < 0.01,
    `Global cross-strand min ${globalMin.dist.toFixed(4)} Å shifted from Stage 7E baseline 3.4391 Å`,
  );
});

test('Stage 7F-2: Inter-nucleotide sugar-base steric search across all 4 loci x 58 bp and both strands', (t) => {
  const THRESHOLD_A = 2.50;
  let candidateCount = 0;
  let excludedCount = 0;
  let evaluatedCount = 0;
  let violationCount = 0;
  const violations: string[] = [];

  let globalMin = {
    dist: Infinity,
    locusId: '',
    sugarIdx: -1,
    sugarStrand: 'A' as 'A' | 'B',
    sugarBase: '' as BaseCode,
    sugarAtom: '',
    baseIdx: -1,
    baseStrand: 'A' as 'A' | 'B',
    baseBase: '' as BaseCode,
    baseAtom: '',
  };

  for (const locus of HUMAN_GENE_LOCI) {
    const full = buildFullSpiralModel(locus, 18);

    // Inspect all distinct base-pair index pairs i !== j across both strands (same-strand & cross-strand)
    for (let i = 0; i < full.basePairs.length; i++) {
      const bpi = full.basePairs[i];
      for (let j = i + 1; j < full.basePairs.length; j++) {
        const bpj = full.basePairs[j];

        for (const sSugar of ['A', 'B'] as const) {
          for (const sBase of ['A', 'B'] as const) {
            // Direction 1: sugar at index i (sSugar) vs base at index j (sBase)
            const sugarAtomsI = bpi.atoms.filter((a) => a.strand === sSugar && a.layer === 'sugar');
            const baseAtomsJ = bpj.atoms.filter((a) => a.strand === sBase && a.layer === 'base');
            const sugarBaseCodeI = sSugar === 'A' ? bpi.strandABase : bpi.strandBBase;
            const baseCodeJ = sBase === 'A' ? bpj.strandABase : bpj.strandBBase;

            for (const sa of sugarAtomsI) {
              for (const ba of baseAtomsJ) {
                candidateCount++;
                // Inter-nucleotide sugar-base pairs (i !== j) are separated by >= 7 covalent bonds; none excluded
                evaluatedCount++;
                const d = distance3(sa.position, ba.position);

                if (d < globalMin.dist) {
                  globalMin = {
                    dist: d,
                    locusId: locus.id,
                    sugarIdx: i,
                    sugarStrand: sSugar,
                    sugarBase: sugarBaseCodeI,
                    sugarAtom: sa.id,
                    baseIdx: j,
                    baseStrand: sBase,
                    baseBase: baseCodeJ,
                    baseAtom: ba.id,
                  };
                }

                if (d <= THRESHOLD_A) {
                  violationCount++;
                  if (violations.length < 10) {
                    violations.push(
                      `${locus.id} sugar[idx=${i} st=${sSugar}(${sugarBaseCodeI}) ${sa.id}]--base[idx=${j} st=${sBase}(${baseCodeJ}) ${ba.id}] = ${d.toFixed(4)} Å`,
                    );
                  }
                }
              }
            }

            // Direction 2: base at index i (sBase) vs sugar at index j (sSugar)
            const baseAtomsI = bpi.atoms.filter((a) => a.strand === sBase && a.layer === 'base');
            const sugarAtomsJ = bpj.atoms.filter((a) => a.strand === sSugar && a.layer === 'sugar');
            const baseCodeI = sBase === 'A' ? bpi.strandABase : bpi.strandBBase;
            const sugarBaseCodeJ = sSugar === 'A' ? bpj.strandABase : bpj.strandBBase;

            for (const sa of sugarAtomsJ) {
              for (const ba of baseAtomsI) {
                candidateCount++;
                evaluatedCount++;
                const d = distance3(sa.position, ba.position);

                if (d < globalMin.dist) {
                  globalMin = {
                    dist: d,
                    locusId: locus.id,
                    sugarIdx: j,
                    sugarStrand: sSugar,
                    sugarBase: sugarBaseCodeJ,
                    sugarAtom: sa.id,
                    baseIdx: i,
                    baseStrand: sBase,
                    baseBase: baseCodeI,
                    baseAtom: ba.id,
                  };
                }

                if (d <= THRESHOLD_A) {
                  violationCount++;
                  if (violations.length < 10) {
                    violations.push(
                      `${locus.id} sugar[idx=${j} st=${sSugar}(${sugarBaseCodeJ}) ${sa.id}]--base[idx=${i} st=${sBase}(${baseCodeI}) ${ba.id}] = ${d.toFixed(4)} Å`,
                    );
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  assert.equal(excludedCount, 0);
  t.diagnostic(
    `[Stage 7F-2] candidates=${candidateCount}, excluded=${excludedCount}, evaluated=${evaluatedCount}, violations=${violationCount}, min=${globalMin.dist.toFixed(4)} Å at ${globalMin.locusId} sugar[idx=${globalMin.sugarIdx} st=${globalMin.sugarStrand}(${globalMin.sugarBase}) ${globalMin.sugarAtom}]--base[idx=${globalMin.baseIdx} st=${globalMin.baseStrand}(${globalMin.baseBase}) ${globalMin.baseAtom}]`,
  );

  assert.equal(
    violationCount,
    0,
    `Found ${violationCount} inter-nucleotide sugar-base clashes <= ${THRESHOLD_A} Å: ${violations.join('; ')}`,
  );
  assert.ok(
    globalMin.dist > THRESHOLD_A,
    `Global inter-nucleotide sugar-base min ${globalMin.dist.toFixed(4)} Å <= ${THRESHOLD_A} Å (${globalMin.locusId} ${globalMin.sugarAtom}--${globalMin.baseAtom})`,
  );
  // Regression check against Stage 7E independently reproduced minimum (~2.9810 Å)
  assert.ok(
    Math.abs(globalMin.dist - 2.9810) < 0.01,
    `Global inter-nucleotide sugar-base min ${globalMin.dist.toFixed(4)} Å shifted from Stage 7E baseline 2.9810 Å`,
  );
});



