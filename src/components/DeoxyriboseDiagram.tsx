import { useState } from 'react';
import {
  SUGAR_ATOM_DETAILS,
  SUGAR_ATOM_ORDER,
  type SugarAtomId,
} from '../dna/sugarBackboneEducation';

interface DeoxyriboseDiagramProps {
  initialAtom?: SugarAtomId;
}

interface AtomNodePos {
  id: SugarAtomId;
  x: number;
  y: number;
  ringFill: string;
  ringStroke: string;
  labelColor: string;
}

const SVG_W = 340;
const SVG_H = 198;

const ATOM_POSITIONS: Record<SugarAtomId, AtomNodePos> = {
  "O4'": {
    id: "O4'",
    x: 175,
    y: 48,
    ringFill: '#3B1828',
    ringStroke: '#FB7185',
    labelColor: '#FDA4AF',
  },
  "C1'": {
    id: "C1'",
    x: 232,
    y: 92,
    ringFill: '#132442',
    ringStroke: '#94A3B8',
    labelColor: '#F8FAFC',
  },
  "C2'": {
    id: "C2'",
    x: 208,
    y: 144,
    ringFill: '#132442',
    ringStroke: '#94A3B8',
    labelColor: '#F8FAFC',
  },
  "C3'": {
    id: "C3'",
    x: 142,
    y: 144,
    ringFill: '#102C28',
    ringStroke: '#34D399',
    labelColor: '#A7F3D0',
  },
  "C4'": {
    id: "C4'",
    x: 118,
    y: 92,
    ringFill: '#132442',
    ringStroke: '#94A3B8',
    labelColor: '#F8FAFC',
  },
  "C5'": {
    id: "C5'",
    x: 86,
    y: 56,
    ringFill: '#292012',
    ringStroke: '#FBBF24',
    labelColor: '#FDE68A',
  },
};

export function DeoxyriboseDiagram({ initialAtom = "C1'" }: DeoxyriboseDiagramProps) {
  const [selectedAtom, setSelectedAtom] = useState<SugarAtomId>(initialAtom);
  const activeDetail = SUGAR_ATOM_DETAILS[selectedAtom];

  const o4 = ATOM_POSITIONS["O4'"];
  const c1 = ATOM_POSITIONS["C1'"];
  const c2 = ATOM_POSITIONS["C2'"];
  const c3 = ATOM_POSITIONS["C3'"];
  const c4 = ATOM_POSITIONS["C4'"];
  const c5 = ATOM_POSITIONS["C5'"];

  const furanosePoints = `${o4.x},${o4.y} ${c1.x},${c1.y} ${c2.x},${c2.y} ${c3.x},${c3.y} ${c4.x},${c4.y}`;

  return (
    <div data-testid="deoxyribose-diagram" className="space-y-2.5">
      {/* Interactive 2D Haworth SVG */}
      <div className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label="Educational 2D schematic of beta-D-2-prime-deoxyribofuranose with clickable C1-prime through C5-prime and O4-prime atoms"
          className="w-full h-auto block select-none overflow-visible"
        >
          {/* Compact color-coded legend row */}
          <g className="font-mono text-[7.2px]">
            <circle cx={14} cy={12} r={3} fill="#FB7185" />
            <text x={20} y={14.5} className="fill-slate-300">
              Ring (O4′, C1′–C4′)
            </text>

            <circle cx={116} cy={12} r={3} fill="#FBBF24" />
            <text x={122} y={14.5} className="fill-slate-300">
              C5′→O5′–P
            </text>

            <circle cx={188} cy={12} r={3} fill="#34D399" />
            <text x={194} y={14.5} className="fill-slate-300">
              3′-OH
            </text>

            <circle cx={236} cy={12} r={3} fill="#C084FC" />
            <text x={242} y={14.5} className="fill-slate-300">
              C1′–N9/N1 Base
            </text>
          </g>

          {/* 5-membered furanose ring fill + edges */}
          <polygon
            points={furanosePoints}
            fill="#1E3152"
            fillOpacity={0.28}
            stroke="#94A3B8"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {/* Emphasized front Haworth C2'-C3' bond */}
          <line
            x1={c3.x}
            y1={c3.y}
            x2={c2.x}
            y2={c2.y}
            stroke="#E2E8F0"
            strokeWidth={3}
            strokeLinecap="round"
          />

          {/* External C4' -> C5' bond */}
          <line
            x1={c4.x}
            y1={c4.y}
            x2={c5.x}
            y2={c5.y}
            stroke="#FBBF24"
            strokeWidth={1.8}
          />

          {/* External C5' -> O5' -> Phosphate (5' phosphodiester attachment) */}
          <line
            x1={c5.x}
            y1={c5.y}
            x2={44}
            y2={56}
            stroke="#38BDF8"
            strokeWidth={1.7}
          />
          <text
            x={42}
            y={47}
            textAnchor="middle"
            className="fill-[#38BDF8] font-mono text-[8px] font-semibold"
          >
            O5′
          </text>
          <line
            x1={42}
            y1={56}
            x2={42}
            y2={86}
            stroke="#38BDF8"
            strokeWidth={1.7}
            strokeDasharray="2.5 1.8"
          />
          <rect
            x={10}
            y={87}
            width={64}
            height={26}
            rx={4}
            fill="#101B30"
            stroke="#FBBF24"
            strokeOpacity={0.65}
            strokeWidth={1.1}
          />
          <text
            x={42}
            y={98}
            textAnchor="middle"
            className="fill-[#FCD34D] font-mono text-[7.8px] font-semibold"
          >
            5′-PO₄⁻
          </text>
          <text
            x={42}
            y={108}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[6.6px]"
          >
            via O5′ ester
          </text>

          {/* C1' -> Base glycosidic bond (beta-D upward right) */}
          <line
            x1={c1.x}
            y1={c1.y}
            x2={274}
            y2={56}
            stroke="#C084FC"
            strokeWidth={1.8}
            strokeDasharray="3 2"
          />
          <text
            x={276}
            y={82}
            textAnchor="middle"
            className="fill-purple-300 font-mono text-[7px] font-semibold"
          >
            Glycosidic
          </text>
          <rect
            x={266}
            y={28}
            width={66}
            height={34}
            rx={4}
            fill="#161432"
            stroke="#C084FC"
            strokeOpacity={0.7}
            strokeWidth={1.1}
          />
          <text
            x={299}
            y={39}
            textAnchor="middle"
            className="fill-purple-200 font-mono text-[7.8px] font-semibold"
          >
            Base
          </text>
          <text
            x={299}
            y={49}
            textAnchor="middle"
            className="fill-emerald-300 font-mono text-[6.8px]"
          >
            N9 (Purine)
          </text>
          <text
            x={299}
            y={58}
            textAnchor="middle"
            className="fill-orange-300 font-mono text-[6.8px]"
          >
            N1 (Pyrimidine)
          </text>

          {/* C1' alpha H stub */}
          <line
            x1={c1.x}
            y1={c1.y}
            x2={232}
            y2={116}
            stroke="#64748B"
            strokeWidth={1.2}
          />
          <text
            x={232}
            y={125}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[7.5px]"
          >
            H
          </text>

          {/* C3' -> 3'-OH phosphodiester elongation attachment */}
          <line
            x1={c3.x}
            y1={c3.y}
            x2={c3.x}
            y2={170}
            stroke="#34D399"
            strokeWidth={1.8}
          />
          <text
            x={c3.x - 10}
            y={181}
            textAnchor="middle"
            className="fill-[#34D399] font-mono text-[8.5px] font-semibold"
          >
            3′-OH
          </text>
          <text
            x={c3.x - 10}
            y={191}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[6.8px]"
          >
            Chain elongation
          </text>

          {/* C2' -> 2'-H (Explicit absence of 2'-OH in DNA) */}
          <line
            x1={c2.x}
            y1={c2.y}
            x2={c2.x}
            y2={170}
            stroke="#94A3B8"
            strokeWidth={1.4}
          />
          <text
            x={c2.x + 18}
            y={181}
            textAnchor="middle"
            className="fill-slate-200 font-mono text-[8.2px] font-semibold"
          >
            2′-H
          </text>
          <text
            x={c2.x + 18}
            y={191}
            textAnchor="middle"
            className="fill-amber-300 font-mono text-[6.8px]"
          >
            No 2′-OH (DNA)
          </text>

          {/* Clickable SVG atom nodes */}
          {SUGAR_ATOM_ORDER.map((atomId) => {
            const pos = ATOM_POSITIONS[atomId];
            const detail = SUGAR_ATOM_DETAILS[atomId];
            const isSelected = selectedAtom === atomId;

            return (
              <g
                key={atomId}
                role="button"
                tabIndex={0}
                data-testid={`sugar-svg-atom-${detail.testKey}`}
                aria-label={`Inspect ${detail.displayLabel} atom in diagram`}
                aria-pressed={isSelected}
                onClick={() => setSelectedAtom(atomId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedAtom(atomId);
                  }
                }}
                className="cursor-pointer"
              >
                {/* Generous invisible hit circle for touch/mouse accuracy */}
                <circle cx={pos.x} cy={pos.y} r={19} fill="transparent" />

                {/* High-contrast keyboard focus ring (activated via :focus-visible) */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={17.5}
                  fill="none"
                  stroke="#071426"
                  strokeWidth={4}
                  className="svg-focus-ring pointer-events-none"
                />
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={17.5}
                  fill="none"
                  stroke="#7CE4F5"
                  strokeWidth={2}
                  strokeDasharray="3 1.5"
                  className="svg-focus-ring pointer-events-none"
                />

                {/* Selection ring */}
                {isSelected && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={14.5}
                    fill="none"
                    stroke="#56D9F0"
                    strokeWidth={1.7}
                  />
                )}

                {/* Dashed external marker around C5' */}
                {atomId === "C5'" && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={13}
                    fill="none"
                    stroke="#FBBF24"
                    strokeOpacity={0.6}
                    strokeWidth={0.9}
                    strokeDasharray="2 2"
                  />
                )}

                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={11}
                  fill={isSelected ? '#0C3047' : pos.ringFill}
                  stroke={isSelected ? '#56D9F0' : pos.ringStroke}
                  strokeWidth={isSelected ? 1.8 : 1.3}
                />
                <text
                  x={pos.x}
                  y={pos.y + 3}
                  textAnchor="middle"
                  style={{ fill: isSelected ? '#7CE4F5' : pos.labelColor }}
                  className="font-mono text-[8.2px] font-semibold pointer-events-none"
                >
                  {detail.displayLabel}
                </text>
              </g>
            );
          })}
        </svg>

        <p className="mt-1 text-center font-mono text-[9.5px] text-slate-400 select-text">
          Educational 2D Haworth schematic of β-D-2′-deoxyribofuranose (not a measured 3D projection).
        </p>
      </div>

      {/* Accessible quick atom selector buttons */}
      <div
        role="group"
        aria-label="Select deoxyribose atom"
        className="grid grid-cols-6 gap-1 select-none"
      >
        {SUGAR_ATOM_ORDER.map((atomId) => {
          const detail = SUGAR_ATOM_DETAILS[atomId];
          const isSelected = selectedAtom === atomId;
          return (
            <button
              key={atomId}
              type="button"
              data-testid={`sugar-atom-btn-${detail.testKey}`}
              aria-pressed={isSelected}
              onClick={() => setSelectedAtom(atomId)}
              className={`min-h-[44px] sm:min-h-0 rounded-md border py-2 sm:py-1.5 font-mono text-[11px] font-semibold transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                isSelected
                  ? 'border-[#56D9F0]/70 bg-[#56D9F0]/18 text-[#7CE4F5]'
                  : 'border-[#1E3152] bg-[#071426]/85 text-slate-300 hover:border-[#2C4773] hover:text-white'
              }`}
            >
              {detail.displayLabel}
            </button>
          );
        })}
      </div>

      {/* Active Atom Explanation Card */}
      <div
        data-testid="sugar-atom-explanation"
        data-selected-atom={activeDetail.testKey}
        className="rounded-lg border border-[#253B63] bg-[#101B30]/85 p-2.5 text-[11.5px] leading-relaxed select-text"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-[#56D9F0]">
            {activeDetail.displayLabel}
          </span>
          <span className="font-mono text-[10px] text-slate-400">{activeDetail.role}</span>
        </div>
        <p className="mt-1 text-slate-100">{activeDetail.explanation}</p>
        <p className="mt-1 font-mono text-[10px] text-slate-400">
          {activeDetail.attachmentLabel}
        </p>
      </div>
    </div>
  );
}
