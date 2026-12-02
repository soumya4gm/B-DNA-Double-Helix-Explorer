import type { BaseCode, BasePairModel } from '../dna/chemistry';
import type { HydrogenBondDetail } from '../dna/basePairEducation';

interface BasePairAnatomySvgProps {
  bp: BasePairModel;
  hydrogenBonds: HydrogenBondDetail[];
}

interface Pt {
  x: number;
  y: number;
}

const SVG_W = 340;
const SVG_H = 166;

const BASE_STROKE: Record<BaseCode, string> = {
  A: '#34D399',
  T: '#FB923C',
  G: '#60A5FA',
  C: '#C084FC',
};

function mx(x: number, mirror: boolean): number {
  return mirror ? SVG_W - x : x;
}

function pt(x: number, y: number, mirror: boolean): Pt {
  return { x: mx(x, mirror), y };
}

function PurineSchematic({
  code,
  mirror,
}: {
  code: 'A' | 'G';
  mirror: boolean;
}) {
  const stroke = BASE_STROKE[code];

  // Canonical left-side purine orientation facing right toward H-bond center
  const c5 = pt(82, 61, mirror);
  const c4 = pt(79, 93, mirror);
  const n7 = pt(54, 51, mirror);
  const c8 = pt(39, 77, mirror);
  const n9 = pt(52, 104, mirror);
  const c1 = pt(23, 126, mirror);

  const c6 = pt(108, 46, mirror);
  const n1 = pt(133, 71, mirror);
  const c2 = pt(126, 102, mirror);
  const n3 = pt(101, 111, mirror);

  const sub6 = pt(130, 35, mirror);
  const sub2 = pt(133, 120, mirror);

  const ring5 = `${c5.x},${c5.y} ${n7.x},${n7.y} ${c8.x},${c8.y} ${n9.x},${n9.y} ${c4.x},${c4.y}`;
  const ring6 = `${c5.x},${c5.y} ${c6.x},${c6.y} ${n1.x},${n1.y} ${c2.x},${c2.y} ${n3.x},${n3.y} ${c4.x},${c4.y}`;

  const vertices: Array<{ p: Pt; label: string; highlight?: boolean }> = [
    { p: n9, label: 'N9', highlight: true },
    { p: c8, label: 'C8' },
    { p: n7, label: 'N7' },
    { p: c5, label: 'C5' },
    { p: c4, label: 'C4' },
    { p: c6, label: 'C6' },
    { p: n1, label: 'N1', highlight: true },
    { p: c2, label: 'C2' },
    { p: n3, label: 'N3' },
  ];

  return (
    <g>
      {/* Fused 5-membered + 6-membered rings */}
      <polygon
        points={ring5}
        fill={stroke}
        fillOpacity={0.08}
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <polygon
        points={ring6}
        fill={stroke}
        fillOpacity={0.11}
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />

      {/* Glycosidic bond N9 -> C1' */}
      <line
        x1={n9.x}
        y1={n9.y}
        x2={c1.x}
        y2={c1.y}
        stroke="#94A3B8"
        strokeWidth={1.4}
        strokeDasharray="2.5 1.5"
      />
      <text
        x={c1.x}
        y={c1.y + 12}
        textAnchor="middle"
        className="fill-slate-200 font-mono text-[8.5px] font-semibold"
      >
        C1′
      </text>

      {/* Exocyclic C6 substituent (N6-H2 on A, O6= on G) */}
      <line
        x1={c6.x}
        y1={c6.y}
        x2={sub6.x}
        y2={sub6.y}
        stroke={stroke}
        strokeWidth={code === 'G' ? 2.4 : 1.5}
      />
      <text
        x={sub6.x + (mirror ? 3 : -3)}
        y={sub6.y - 5}
        textAnchor={mirror ? 'start' : 'end'}
        className="fill-cyan-200 font-mono text-[8px] font-semibold"
        style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3 }}
      >
        {code === 'A' ? 'N6H₂' : 'O6'}
      </text>

      {/* Exocyclic C2 substituent (N2-H2 on G only) */}
      {code === 'G' && (
        <>
          <line
            x1={c2.x}
            y1={c2.y}
            x2={sub2.x}
            y2={sub2.y}
            stroke={stroke}
            strokeWidth={1.5}
          />
          <text
            x={sub2.x + (mirror ? 3 : -3)}
            y={sub2.y + 10}
            textAnchor={mirror ? 'start' : 'end'}
            className="fill-cyan-200 font-mono text-[8px] font-semibold"
            style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3 }}
          >
            N2H₂
          </text>
        </>
      )}

      {/* Ring atom numbering */}
      {vertices.map((v) => (
        <text
          key={v.label}
          x={v.p.x}
          y={v.p.y + 3}
          textAnchor="middle"
          className={`font-mono text-[7.5px] font-semibold ${
            v.highlight ? 'fill-white' : 'fill-slate-200'
          }`}
          style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3.2 }}
        >
          {v.label}
        </text>
      ))}
    </g>
  );
}

function PyrimidineSchematic({
  code,
  mirror,
}: {
  code: 'T' | 'C';
  mirror: boolean;
}) {
  const stroke = BASE_STROKE[code];

  // Canonical right-side pyrimidine orientation facing left toward H-bond center
  const c4 = pt(234, 46, mirror);
  const n3 = pt(211, 71, mirror);
  const c2 = pt(221, 102, mirror);
  const n1 = pt(253, 109, mirror);
  const c6 = pt(271, 82, mirror);
  const c5 = pt(263, 52, mirror);
  const c1 = pt(292, 126, mirror);

  const sub4 = pt(210, 35, mirror);
  const sub2 = pt(207, 118, mirror);
  const ch3 = pt(290, 34, mirror);

  const ring6 = `${c4.x},${c4.y} ${n3.x},${n3.y} ${c2.x},${c2.y} ${n1.x},${n1.y} ${c6.x},${c6.y} ${c5.x},${c5.y}`;

  const vertices: Array<{ p: Pt; label: string; highlight?: boolean }> = [
    { p: n1, label: 'N1', highlight: true },
    { p: c2, label: 'C2' },
    { p: n3, label: 'N3', highlight: true },
    { p: c4, label: 'C4' },
    { p: c5, label: 'C5', highlight: code === 'T' },
    { p: c6, label: 'C6' },
  ];

  return (
    <g>
      <polygon
        points={ring6}
        fill={stroke}
        fillOpacity={0.11}
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />

      {/* Glycosidic bond N1 -> C1' */}
      <line
        x1={n1.x}
        y1={n1.y}
        x2={c1.x}
        y2={c1.y}
        stroke="#94A3B8"
        strokeWidth={1.4}
        strokeDasharray="2.5 1.5"
      />
      <text
        x={c1.x}
        y={c1.y + 12}
        textAnchor="middle"
        className="fill-slate-200 font-mono text-[8.5px] font-semibold"
      >
        C1′
      </text>

      {/* C4 substituent (O4= on T, N4-H2 on C) */}
      <line
        x1={c4.x}
        y1={c4.y}
        x2={sub4.x}
        y2={sub4.y}
        stroke={stroke}
        strokeWidth={code === 'T' ? 2.4 : 1.5}
      />
      <text
        x={sub4.x + (mirror ? -3 : 3)}
        y={sub4.y - 5}
        textAnchor={mirror ? 'end' : 'start'}
        className="fill-cyan-200 font-mono text-[8px] font-semibold"
        style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3 }}
      >
        {code === 'T' ? 'O4' : 'N4H₂'}
      </text>

      {/* C2=O2 carbonyl */}
      <line
        x1={c2.x}
        y1={c2.y}
        x2={sub2.x}
        y2={sub2.y}
        stroke={stroke}
        strokeWidth={2.2}
      />
      <text
        x={sub2.x + (mirror ? -3 : 3)}
        y={sub2.y + 10}
        textAnchor={mirror ? 'end' : 'start'}
        className="fill-cyan-200 font-mono text-[8px] font-semibold"
        style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3 }}
      >
        O2
      </text>

      {/* Thymine signature C5-methyl (-CH3) group */}
      {code === 'T' && (
        <g>
          <line
            x1={c5.x}
            y1={c5.y}
            x2={ch3.x}
            y2={ch3.y}
            stroke="#F8FAFC"
            strokeWidth={1.6}
          />
          <rect
            x={ch3.x - 22}
            y={ch3.y - 12}
            width={44}
            height={14}
            rx={3}
            fill="#0F1D36"
            stroke="#F8FAFC"
            strokeOpacity={0.75}
            strokeWidth={0.9}
          />
          <text
            x={ch3.x}
            y={ch3.y - 2.5}
            textAnchor="middle"
            className="fill-white font-mono text-[7.5px] font-semibold"
          >
            CH₃ (C5)
          </text>
        </g>
      )}

      {/* Ring atom numbering */}
      {vertices.map((v) => (
        <text
          key={v.label}
          x={v.p.x}
          y={v.p.y + 3}
          textAnchor="middle"
          className={`font-mono text-[7.5px] font-semibold ${
            v.highlight ? 'fill-white' : 'fill-slate-200'
          }`}
          style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3.2 }}
        >
          {v.label}
        </text>
      ))}
    </g>
  );
}

export function BasePairAnatomySvg({ bp, hydrogenBonds }: BasePairAnatomySvgProps) {
  const strandAIsPurine = bp.strandAClass === 'Purine';
  const purineCode = (strandAIsPurine ? bp.strandABase : bp.strandBBase) as 'A' | 'G';
  const pyrimidineCode = (strandAIsPurine ? bp.strandBBase : bp.strandABase) as 'T' | 'C';
  const mirror = !strandAIsPurine;

  // Row coordinates matching canonical left-purine / right-pyrimidine edges
  const hBondRows =
    hydrogenBonds.length === 3
      ? [
          { y: 36, dist: hydrogenBonds[0]?.heavyAtomDistanceA },
          { y: 71, dist: hydrogenBonds[1]?.heavyAtomDistanceA },
          { y: 118, dist: hydrogenBonds[2]?.heavyAtomDistanceA },
        ]
      : [
          { y: 36, dist: hydrogenBonds[0]?.heavyAtomDistanceA },
          { y: 71, dist: hydrogenBonds[1]?.heavyAtomDistanceA },
        ];

  const hbX1 = 142;
  const hbX2 = 198;

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      role="img"
      aria-label={`2D Watson-Crick schematic showing Strand A ${bp.strandABase} paired with Strand B ${bp.strandBBase}, purine bicyclic vs pyrimidine single-ring numbering, and ${hydrogenBonds.length} hydrogen bonds`}
      className="w-full h-auto block select-none"
    >
      {/* Top strand identity header */}
      <text
        x={12}
        y={14}
        textAnchor="start"
        className="fill-[#FCD34D] font-mono text-[8.5px] font-semibold"
      >
        Strand A · {bp.strandABase} ({bp.strandAClass})
      </text>
      <text
        x={SVG_W - 12}
        y={14}
        textAnchor="end"
        className="fill-[#FDA4AF] font-mono text-[8.5px] font-semibold"
      >
        Strand B · {bp.strandBBase} ({bp.strandBClass})
      </text>

      {/* Center dashed hydrogen bonds with measured heavy-atom D...A lengths */}
      {hBondRows.map((row, idx) => (
        <g key={idx}>
          <line
            x1={hbX1}
            y1={row.y}
            x2={hbX2}
            y2={row.y}
            stroke="#22D3EE"
            strokeWidth={1.6}
            strokeDasharray="3.2 2.4"
            strokeLinecap="round"
          />
          {typeof row.dist === 'number' && (
            <text
              x={SVG_W / 2}
              y={row.y - 5}
              textAnchor="middle"
              className="fill-cyan-300 font-mono text-[7.5px] font-semibold"
              style={{ paintOrder: 'stroke', stroke: '#071426', strokeWidth: 3 }}
            >
              {row.dist.toFixed(2)} Å
            </text>
          )}
        </g>
      ))}

      {/* Note for A-T showing why the 3rd H-bond position is absent */}
      {hydrogenBonds.length === 2 && (
        <text
          x={SVG_W / 2}
          y={121}
          textAnchor="middle"
          className="fill-slate-500 font-mono text-[7px]"
        >
          No 3rd H-bond (C2–H)
        </text>
      )}

      {/* Purine (2 fused rings, N9-C1') & Pyrimidine (1 ring, N1-C1') */}
      <PurineSchematic code={purineCode} mirror={mirror} />
      <PyrimidineSchematic code={pyrimidineCode} mirror={mirror} />

      {/* Bottom ring & C1'-C1' structural caption */}
      <text
        x={SVG_W / 2}
        y={158}
        textAnchor="middle"
        className="fill-slate-400 font-mono text-[7.2px]"
      >
        Purine (6+5 rings, N9→C1′) + Pyrimidine (6-ring, N1→C1′) · C1′–C1′ {bp.c1DistanceA.toFixed(2)} Å
      </text>
    </svg>
  );
}
