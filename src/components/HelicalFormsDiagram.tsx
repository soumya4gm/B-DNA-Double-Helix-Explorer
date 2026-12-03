import { DNA_HELICAL_FORMS, type DnaHelicalFormId } from '../dna/grooveEducation';

interface HelicalFormsDiagramProps {
  activeForm: DnaHelicalFormId;
  onSelectForm: (form: DnaHelicalFormId) => void;
}

const SVG_W = 340;
const SVG_H = 166;

export function HelicalFormsDiagram({
  activeForm,
  onSelectForm,
}: HelicalFormsDiagramProps) {
  // Three side-by-side compact schematic cards: B-DNA, A-DNA, Z-DNA
  const bSpec = DNA_HELICAL_FORMS.B;
  const aSpec = DNA_HELICAL_FORMS.A;
  const zSpec = DNA_HELICAL_FORMS.Z;

  // Helper to generate smooth sine wave strand for B-DNA and A-DNA
  const buildSmoothWave = (
    cx: number,
    yTop: number,
    yBot: number,
    ampX: number,
    turns: number,
    phaseRad: number,
  ) => {
    const pts: string[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const y = yTop + u * (yBot - yTop);
      const x = cx + ampX * Math.sin(u * turns * Math.PI * 2 + phaseRad);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  // Z-DNA zigzag backbone coordinates (left-handed slimmer silhouette)
  const zLeftPoints = [
    [269, 34],
    [289, 44],
    [271, 56],
    [293, 66],
    [273, 78],
    [294, 88],
    [274, 100],
    [292, 110],
    [273, 120],
  ];
  const zRightPoints = [
    [292, 34],
    [272, 46],
    [291, 56],
    [270, 68],
    [291, 78],
    [271, 90],
    [292, 100],
    [273, 112],
    [292, 120],
  ];

  const bRungYs = [46, 56, 66, 86, 96, 108];
  const aRungYs = [52, 62, 72, 86, 96, 106];
  const zRungYs = [40, 51, 62, 73, 84, 95, 106, 115];

  return (
    <div
      data-testid="helical-forms-diagram"
      data-active-form={activeForm}
      className="space-y-1.5"
    >
      <div className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Schematic comparison of right-handed B-DNA, shorter wider right-handed A-DNA, and slimmer left-handed zigzag Z-DNA"
          className="w-full h-auto block select-none overflow-visible"
        >
          {/* Card 1: B-DNA (x: 6..110) */}
          <g
            role="button"
            tabIndex={0}
            data-testid="helical-svg-form-B"
            aria-label="Inspect B-DNA helical form schematic"
            aria-pressed={activeForm === 'B'}
            onClick={() => onSelectForm('B')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectForm('B');
              }
            }}
            className="cursor-pointer"
          >
            <rect
              x={3.5}
              y={3.5}
              width={109}
              height={159}
              rx={9}
              fill="none"
              stroke="#071426"
              strokeWidth={4}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={3.5}
              y={3.5}
              width={109}
              height={159}
              rx={9}
              fill="none"
              stroke="#7CE4F5"
              strokeWidth={2.2}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={6}
              y={6}
              width={104}
              height={154}
              rx={7}
              fill={activeForm === 'B' ? '#0C2840' : '#0A172C'}
              stroke={activeForm === 'B' ? '#56D9F0' : '#1E3152'}
              strokeWidth={activeForm === 'B' ? 1.6 : 1}
            />
            <text
              x={58}
              y={19}
              textAnchor="middle"
              className="fill-slate-100 font-mono text-[8.5px] font-bold"
            >
              {bSpec.label}
            </text>
            <text
              x={58}
              y={32}
              textAnchor="middle"
              className="fill-[#56D9F0] font-mono text-[6.6px]"
            >
              Right-handed (RH)
            </text>

            {/* Rungs & classical strands */}
            {bRungYs.map((ry) => (
              <line key={ry} x1={44} y1={ry} x2={72} y2={ry} stroke="#475569" strokeWidth={1.2} />
            ))}
            <path
              d={buildSmoothWave(58, 38, 118, 17, 1.35, 0.35)}
              fill="none"
              stroke="#E05A6D"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <path
              d={buildSmoothWave(58, 38, 118, 17, 1.35, 0.35 + (140 * Math.PI) / 180)}
              fill="none"
              stroke="#E2A83E"
              strokeWidth={2.3}
              strokeLinecap="round"
            />

            <text x={58} y={133} textAnchor="middle" className="fill-slate-200 font-mono text-[6.8px]">
              {bSpec.bpPerTurn} bp/turn
            </text>
            <text x={58} y={143} textAnchor="middle" className="fill-slate-400 font-mono text-[6.5px]">
              Pitch {bSpec.helicalPitch}
            </text>
            <text x={58} y={153} textAnchor="middle" className="fill-emerald-300 font-mono text-[6.4px]">
              Classical physiological
            </text>
          </g>

          {/* Card 2: A-DNA (x: 118..222) */}
          <g
            role="button"
            tabIndex={0}
            data-testid="helical-svg-form-A"
            aria-label="Inspect A-DNA helical form schematic"
            aria-pressed={activeForm === 'A'}
            onClick={() => onSelectForm('A')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectForm('A');
              }
            }}
            className="cursor-pointer"
          >
            <rect
              x={115.5}
              y={3.5}
              width={109}
              height={159}
              rx={9}
              fill="none"
              stroke="#071426"
              strokeWidth={4}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={115.5}
              y={3.5}
              width={109}
              height={159}
              rx={9}
              fill="none"
              stroke="#7CE4F5"
              strokeWidth={2.2}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={118}
              y={6}
              width={104}
              height={154}
              rx={7}
              fill={activeForm === 'A' ? '#0C2840' : '#0A172C'}
              stroke={activeForm === 'A' ? '#56D9F0' : '#1E3152'}
              strokeWidth={activeForm === 'A' ? 1.6 : 1}
            />
            <text
              x={170}
              y={19}
              textAnchor="middle"
              className="fill-slate-100 font-mono text-[8.5px] font-bold"
            >
              {aSpec.label}
            </text>
            <text
              x={170}
              y={32}
              textAnchor="middle"
              className="fill-[#56D9F0] font-mono text-[6.6px]"
            >
              Right-handed (RH)
            </text>

            {/* Shorter & wider helix with tilted rungs */}
            {aRungYs.map((ry) => (
              <line
                key={ry}
                x1={151}
                y1={ry - 3}
                x2={189}
                y2={ry + 3}
                stroke="#475569"
                strokeWidth={1.2}
              />
            ))}
            <path
              d={buildSmoothWave(170, 44, 112, 23, 1.45, 0.2)}
              fill="none"
              stroke="#E05A6D"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <path
              d={buildSmoothWave(170, 44, 112, 23, 1.45, 0.2 + (125 * Math.PI) / 180)}
              fill="none"
              stroke="#E2A83E"
              strokeWidth={2.3}
              strokeLinecap="round"
            />

            <text x={170} y={133} textAnchor="middle" className="fill-slate-200 font-mono text-[6.8px]">
              {aSpec.bpPerTurn} bp/turn
            </text>
            <text x={170} y={143} textAnchor="middle" className="fill-slate-400 font-mono text-[6.5px]">
              Pitch {aSpec.helicalPitch}
            </text>
            <text x={170} y={153} textAnchor="middle" className="fill-amber-300 font-mono text-[6.4px]">
              Shorter &amp; wider
            </text>
          </g>

          {/* Card 3: Z-DNA (x: 230..334) */}
          <g
            role="button"
            tabIndex={0}
            data-testid="helical-svg-form-Z"
            aria-label="Inspect Z-DNA helical form schematic"
            aria-pressed={activeForm === 'Z'}
            onClick={() => onSelectForm('Z')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectForm('Z');
              }
            }}
            className="cursor-pointer"
          >
            <rect
              x={227.5}
              y={3.5}
              width={109}
              height={159}
              rx={9}
              fill="none"
              stroke="#071426"
              strokeWidth={4}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={227.5}
              y={3.5}
              width={109}
              height={159}
              rx={9}
              fill="none"
              stroke="#7CE4F5"
              strokeWidth={2.2}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={230}
              y={6}
              width={104}
              height={154}
              rx={7}
              fill={activeForm === 'Z' ? '#0C2840' : '#0A172C'}
              stroke={activeForm === 'Z' ? '#56D9F0' : '#1E3152'}
              strokeWidth={activeForm === 'Z' ? 1.6 : 1}
            />
            <text
              x={282}
              y={19}
              textAnchor="middle"
              className="fill-slate-100 font-mono text-[8.5px] font-bold"
            >
              {zSpec.label}
            </text>
            <text
              x={282}
              y={32}
              textAnchor="middle"
              className="fill-[#FDA4AF] font-mono text-[6.6px] font-semibold"
            >
              Left-handed (LH)
            </text>

            {/* Slimmer zigzag phosphate backbone */}
            {zRungYs.map((ry) => (
              <line key={ry} x1={274} y1={ry} x2={290} y2={ry} stroke="#475569" strokeWidth={1.1} />
            ))}
            <polyline
              points={zRightPoints.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke="#E05A6D"
              strokeWidth={2.0}
              strokeLinejoin="miter"
            />
            <polyline
              points={zLeftPoints.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke="#E2A83E"
              strokeWidth={2.1}
              strokeLinejoin="miter"
            />

            <text x={282} y={133} textAnchor="middle" className="fill-slate-200 font-mono text-[6.8px]">
              {zSpec.bpPerTurn} bp/turn
            </text>
            <text x={282} y={143} textAnchor="middle" className="fill-slate-400 font-mono text-[6.5px]">
              Pitch {zSpec.helicalPitch}
            </text>
            <text x={282} y={153} textAnchor="middle" className="fill-purple-300 font-mono text-[6.4px]">
              Slimmer zigzag
            </text>
          </g>
        </svg>

        <p className="mt-1 text-center font-mono text-[9.5px] text-slate-400 select-text">
          Educational 2D schematic (approximate canonical proportions; click any form to inspect).
        </p>
      </div>
    </div>
  );
}
