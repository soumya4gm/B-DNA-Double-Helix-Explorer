import { type GrooveTopicId } from '../dna/grooveEducation';

interface GrooveExplorerDiagramProps {
  activeGroove: GrooveTopicId;
  onSelectGroove: (groove: GrooveTopicId) => void;
  majorPpA: number;
  minorPpA: number;
}

const SVG_W = 340;
const SVG_H = 204;

function buildStrandPoints(
  phaseDeg: number,
  thetaStart: number,
  thetaEnd: number,
  xLeft: number,
  xRight: number,
  yMid: number,
  amp: number,
): Array<{ x: number; y: number; theta: number }> {
  const pts: Array<{ x: number; y: number; theta: number }> = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const theta = thetaStart + u * (thetaEnd - thetaStart);
    const x = xLeft + u * (xRight - xLeft);
    const y = yMid + amp * Math.sin(((theta + phaseDeg) * Math.PI) / 180);
    pts.push({ x, y, theta });
  }
  return pts;
}

export function GrooveExplorerDiagram({
  activeGroove,
  onSelectGroove,
  majorPpA,
  minorPpA,
}: GrooveExplorerDiagramProps) {
  // Theta spans -205° to +245° so ends separate cleanly by 43px vertically and
  // Minor (-140°..0°, 140° span) and Major (0°..220°, 220° span) pockets stay wide apart.
  const thetaStart = -205;
  const thetaEnd = 245;
  const xLeft = 42;
  const xRight = 294;
  const yMid = 102;
  const amp = 30;

  const toX = (theta: number) =>
    xLeft + ((theta - thetaStart) / (thetaEnd - thetaStart)) * (xRight - xLeft);

  const strandA = buildStrandPoints(0, thetaStart, thetaEnd, xLeft, xRight, yMid, amp);
  const strandB = buildStrandPoints(140, thetaStart, thetaEnd, xLeft, xRight, yMid, amp);

  const pathA = strandA
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const pathB = strandB
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const rungThetas = [-180, -110, -80, -50, 30, 60, 90, 120, 150, 180, 210];

  const minorX1 = toX(-140);
  const minorX2 = toX(0);
  const minorMid = (minorX1 + minorX2) / 2;

  const majorX1 = toX(0);
  const majorX2 = toX(220);
  const majorMid = (majorX1 + majorX2) / 2;

  const isMajor = activeGroove === 'major';
  const isMinor = activeGroove === 'minor';

  const leftYA = yMid + amp * Math.sin((thetaStart * Math.PI) / 180);
  const leftYB = yMid + amp * Math.sin(((thetaStart + 140) * Math.PI) / 180);
  const rightYA = yMid + amp * Math.sin((thetaEnd * Math.PI) / 180);
  const rightYB = yMid + amp * Math.sin(((thetaEnd + 140) * Math.PI) / 180);

  return (
    <div
      data-testid="groove-explorer-diagram"
      data-active-groove={activeGroove}
      className="space-y-1.5"
    >
      <div className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Educational 2D schematic comparing the wide major groove and narrower minor groove along antiparallel B-DNA backbones"
          className="w-full h-auto block select-none overflow-visible"
        >
          <defs>
            <marker
              id="groove-arrow-cyan"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="4.5"
              markerHeight="4.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#56D9F0" />
            </marker>
            <marker
              id="groove-arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="4.5"
              markerHeight="4.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#FBBF24" />
            </marker>
          </defs>

          {/* Top legend */}
          <g className="font-mono text-[6.8px]">
            <line x1={12} y1={12} x2={28} y2={12} stroke="#E2A83E" strokeWidth={2.2} />
            <text x={33} y={14.5} className="fill-[#FCD34D]">
              Strand A (5′→3′)
            </text>

            <line x1={124} y1={12} x2={140} y2={12} stroke="#E05A6D" strokeWidth={2.2} />
            <text x={145} y={14.5} className="fill-[#FDA4AF]">
              Strand B (3′→5′)
            </text>

            <line x1={238} y1={12} x2={252} y2={12} stroke="#64748B" strokeWidth={1.6} />
            <text x={257} y={14.5} className="fill-slate-300">
              Base pairs
            </text>
          </g>

          <line x1={8} y1={22} x2={332} y2={22} stroke="#1E3152" strokeWidth={1} />

          {/* Interactive Minor Groove Region (Left Pocket) */}
          <g
            role="button"
            tabIndex={0}
            data-testid="groove-svg-minor"
            aria-label="Select minor groove in schematic"
            aria-pressed={isMinor}
            onClick={() => onSelectGroove('minor')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectGroove('minor');
              }
            }}
            className="cursor-pointer"
          >
            <rect
              x={minorX1 - 1}
              y={61}
              width={minorX2 - minorX1 + 2}
              height={82}
              rx={8}
              fill="none"
              stroke="#071426"
              strokeWidth={4}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={minorX1 - 1}
              y={61}
              width={minorX2 - minorX1 + 2}
              height={82}
              rx={8}
              fill="none"
              stroke="#7CE4F5"
              strokeWidth={2.2}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={minorX1 + 2}
              y={64}
              width={minorX2 - minorX1 - 4}
              height={76}
              rx={6}
              fill="#FBBF24"
              fillOpacity={isMinor ? 0.16 : 0.05}
              stroke="#FBBF24"
              strokeOpacity={isMinor ? 0.8 : 0.25}
              strokeWidth={isMinor ? 1.4 : 0.9}
              strokeDasharray="3 2"
            />
            <text
              x={minorMid - 6}
              y={35}
              textAnchor="middle"
              className="fill-[#FDE68A] font-mono text-[7.5px] font-semibold"
            >
              Minor Groove
            </text>
            <text
              x={minorMid - 6}
              y={45}
              textAnchor="middle"
              className="fill-slate-300 font-mono text-[6.5px]"
            >
              ~{minorPpA.toFixed(2)} Å P–P*
            </text>
            <line
              x1={minorX1 + 6}
              y1={55}
              x2={minorX2 - 6}
              y2={55}
              stroke="#FBBF24"
              strokeWidth={1.4}
              markerStart="url(#groove-arrow-amber)"
              markerEnd="url(#groove-arrow-amber)"
            />
          </g>

          {/* Interactive Major Groove Region (Wide Right-Center Pocket) */}
          <g
            role="button"
            tabIndex={0}
            data-testid="groove-svg-major"
            aria-label="Select major groove in schematic"
            aria-pressed={isMajor}
            onClick={() => onSelectGroove('major')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectGroove('major');
              }
            }}
            className="cursor-pointer"
          >
            <rect
              x={majorX1}
              y={61}
              width={majorX2 - majorX1}
              height={82}
              rx={8}
              fill="none"
              stroke="#071426"
              strokeWidth={4}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={majorX1}
              y={61}
              width={majorX2 - majorX1}
              height={82}
              rx={8}
              fill="none"
              stroke="#7CE4F5"
              strokeWidth={2.2}
              className="svg-focus-ring pointer-events-none"
            />
            <rect
              x={majorX1 + 3}
              y={64}
              width={majorX2 - majorX1 - 6}
              height={76}
              rx={6}
              fill="#56D9F0"
              fillOpacity={isMajor ? 0.16 : 0.05}
              stroke="#56D9F0"
              strokeOpacity={isMajor ? 0.85 : 0.25}
              strokeWidth={isMajor ? 1.5 : 0.9}
              strokeDasharray="3 2"
            />
            <text
              x={majorMid + 6}
              y={35}
              textAnchor="middle"
              className="fill-[#7CE4F5] font-mono text-[7.5px] font-semibold"
            >
              Major Groove (Wider)
            </text>
            <text
              x={majorMid + 6}
              y={45}
              textAnchor="middle"
              className="fill-slate-200 font-mono text-[6.5px]"
            >
              ~{majorPpA.toFixed(2)} Å P–P*
            </text>
            <line
              x1={majorX1 + 6}
              y1={55}
              x2={majorX2 - 6}
              y2={55}
              stroke="#56D9F0"
              strokeWidth={1.5}
              markerStart="url(#groove-arrow-cyan)"
              markerEnd="url(#groove-arrow-cyan)"
            />
          </g>

          {/* Base-pair rungs inside the helical envelope */}
          {rungThetas.map((th) => {
            const x = toX(th);
            const yA = yMid + amp * Math.sin((th * Math.PI) / 180);
            const yB = yMid + amp * Math.sin(((th + 140) * Math.PI) / 180);
            if (Math.abs(yA - yB) < 8) return null;
            return (
              <line
                key={th}
                x1={x}
                y1={yA}
                x2={x}
                y2={yB}
                stroke="#475569"
                strokeWidth={1.3}
                pointerEvents="none"
              />
            );
          })}

          {/* Antiparallel sinusoidal sugar-phosphate backbones */}
          <path
            d={pathB}
            fill="none"
            stroke="#E05A6D"
            strokeWidth={2.5}
            strokeLinecap="round"
            pointerEvents="none"
          />
          <path
            d={pathA}
            fill="none"
            stroke="#E2A83E"
            strokeWidth={2.6}
            strokeLinecap="round"
            pointerEvents="none"
          />

          {/* Strand 5' / 3' end labels (well separated vertically) */}
          <text
            x={26}
            y={leftYA + 3}
            textAnchor="middle"
            className="fill-[#FCD34D] font-mono text-[8.5px] font-bold"
          >
            5′
          </text>
          <text
            x={26}
            y={leftYB + 3}
            textAnchor="middle"
            className="fill-[#FDA4AF] font-mono text-[8.5px] font-bold"
          >
            3′
          </text>
          <text
            x={310}
            y={rightYA + 3}
            textAnchor="middle"
            className="fill-[#FCD34D] font-mono text-[8.5px] font-bold"
          >
            3′
          </text>
          <text
            x={310}
            y={rightYB + 3}
            textAnchor="middle"
            className="fill-[#FDA4AF] font-mono text-[8.5px] font-bold"
          >
            5′
          </text>

          {/* Groove recognition callouts beneath the helix (two lines each, ample gap) */}
          <text
            x={minorMid - 6}
            y={153}
            textAnchor="middle"
            className="fill-amber-200 font-mono text-[6.5px]"
          >
            Shape + electrostatic
          </text>
          <text
            x={minorMid - 6}
            y={162}
            textAnchor="middle"
            className="fill-amber-200 font-mono text-[6.5px]"
          >
            readout
          </text>

          <text
            x={majorMid + 6}
            y={153}
            textAnchor="middle"
            className="fill-cyan-200 font-mono text-[6.5px]"
          >
            Unique A/D/M/H
          </text>
          <text
            x={majorMid + 6}
            y={162}
            textAnchor="middle"
            className="fill-cyan-200 font-mono text-[6.5px]"
          >
            chemical code
          </text>

          {/* Asymmetric glycosidic angle & P-P reminder */}
          <text
            x={170}
            y={180}
            textAnchor="middle"
            className="fill-slate-300 font-mono text-[6.5px]"
          >
            Asymmetric (~140°) glycosidic angle → wide &amp; narrow grooves
          </text>
          <text
            x={170}
            y={193}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[6.4px]"
          >
            *Model P–P separation — not outer molecular groove width
          </text>
        </svg>

        <p className="mt-1 text-center font-mono text-[9.5px] text-slate-400 select-text">
          Educational 2D schematic (click Major or Minor groove above or use the buttons below).
        </p>
      </div>
    </div>
  );
}
