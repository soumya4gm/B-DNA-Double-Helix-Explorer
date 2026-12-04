import { ArrowRight, Layers } from 'lucide-react';
import {
  BASE_METADATA,
  COMPLEMENTARY_BASE,
  DNA_CONSTANTS,
  type GeneLocus,
} from '../dna/chemistry';
import {
  formatInspectBasePairLabel,
  getInspectToggleLabel,
} from '../dna/uiRefinement';

interface TopSpecHeaderProps {
  locus: GeneLocus;
  selectedBpIndex: number;
  inspectorOpen: boolean;
  overlayOpen?: boolean;
  onToggleInspector: () => void;
}

export function TopSpecHeader({
  locus,
  selectedBpIndex,
  inspectorOpen,
  overlayOpen = inspectorOpen,
  onToggleInspector,
}: TopSpecHeaderProps) {
  const strandABase = locus.sequence5to3[selectedBpIndex] ?? 'A';
  const strandBBase = COMPLEMENTARY_BASE[strandABase];
  const metaA = BASE_METADATA[strandABase];
  const metaB = BASE_METADATA[strandBBase];
  const hBondSymbol = metaA.hBonds === 3 ? '≡' : '=';
  const currentBpNumber = selectedBpIndex + 1;

  return (
    <header
      className={`pointer-events-none fixed top-0 left-0 right-0 z-10 flex flex-col gap-1 sm:gap-1.5 bg-gradient-to-b from-[#071426] via-[#071426]/94 sm:from-[#071426]/92 sm:via-[#071426]/65 to-transparent px-3.5 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-7 sm:pt-3.5 ${
        overlayOpen ? 'bg-[#071426]/96 sm:bg-transparent pb-2 sm:pb-2.5' : 'pb-3 sm:pb-3.5'
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 sm:gap-y-2">
        <div className="pointer-events-auto max-w-xl">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1
              className="text-base sm:text-xl font-semibold tracking-tight text-slate-100"
              style={{ textWrap: 'balance' }}
            >
              Human B-DNA Double Helix
            </h1>
            <span
              data-testid="header-author"
              className="font-mono text-[11px] sm:text-xs text-slate-400"
            >
              soumya_gm
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-400">
            <span className="text-slate-300 font-medium">{locus.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Chr {locus.chromosome}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono tabular-nums">
              {DNA_CONSTANTS.BP_PER_TURN} bp/turn
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono tabular-nums">
              {DNA_CONSTANTS.AXIAL_RISE_A} Å rise
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono tabular-nums">
              {DNA_CONSTANTS.TWIST_PER_BP_DEG.toFixed(1)}° twist
            </span>
          </div>
        </div>

        {/* Active Base Pair Stereochemical Readout */}
        <div
          aria-live="polite"
          data-testid="bp-inspector"
          className="pointer-events-auto text-left sm:text-right"
        >
          <div className="flex flex-wrap items-baseline sm:justify-end gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[11px] sm:text-sm font-medium text-slate-100">
            <span className="font-mono tabular-nums text-sky-400">
              Base Pair {String(currentBpNumber).padStart(2, '0')}/22
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>
              {metaA.name} ({strandABase}) {hBondSymbol} {metaB.name} ({strandBBase})
            </span>
            <span className="sm:hidden font-mono text-[10px] text-cyan-300 whitespace-nowrap">
              ({metaA.hBonds} H-bonds)
            </span>
          </div>
          <div className="hidden sm:flex mt-0.5 flex-wrap sm:justify-end items-center gap-x-2 text-xs text-slate-400 font-mono tabular-nums">
            <span>
              {metaA.classification} + {metaB.classification}
            </span>
            <span aria-hidden="true">·</span>
            <span>{metaA.hBonds} Hydrogen Bonds</span>
            <span aria-hidden="true">·</span>
            <span>C1′–C1′ {DNA_CONSTANTS.C1_TO_C1_TARGET_A} Å</span>
            <button
              type="button"
              data-testid="header-inspect-bp-button"
              aria-expanded={inspectorOpen}
              aria-label={
                inspectorOpen
                  ? 'Close DNA Learning Explorer'
                  : `${formatInspectBasePairLabel(currentBpNumber)} in DNA Learning Explorer`
              }
              onClick={onToggleInspector}
              className={`ml-1 inline-flex items-center rounded-md border px-2.5 py-0.5 font-sans text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                inspectorOpen
                  ? 'border-[#56D9F0]/60 bg-[#56D9F0]/16 text-[#7CE4F5]'
                  : 'border-[#253B63] bg-[#0B1426]/90 text-slate-200 hover:border-[#56D9F0]/55 hover:text-white'
              }`}
            >
              {getInspectToggleLabel({ inspectorOpen })}
            </button>
          </div>
        </div>
      </div>

      {/* Compact high-contrast mobile color key (hidden when modal overlay covers mobile screen) */}
      {!overlayOpen && (
        <div
          data-testid="mobile-color-legend"
          className="pointer-events-auto inline-flex md:hidden w-fit max-w-full items-center gap-x-2.5 overflow-x-auto whitespace-nowrap rounded-lg border border-[#1E3152]/90 bg-[#071426]/94 px-2.5 py-1 text-[10px] text-slate-200 shadow-md"
        >
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            PO₄⁻
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-slate-100" aria-hidden="true" />
            Sugar
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            A
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
            T
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-500" aria-hidden="true" />
            G
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-purple-500" aria-hidden="true" />
            C
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-300" aria-hidden="true" />
            H-Bonds
          </span>
        </div>
      )}

      {/* Desktop/Tablet color key constrained cleanly above explorer CTA and panel */}
      <div className="hidden md:flex max-w-3xl flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
          Phosphate Backbone
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-slate-100" aria-hidden="true" />
          2′-Deoxyribose
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Adenine (A)
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-orange-500" aria-hidden="true" />
          Thymine (T + CH₃)
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500" aria-hidden="true" />
          Guanine (G)
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-purple-500" aria-hidden="true" />
          Cytosine (C)
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block h-2 w-2 rounded-full bg-cyan-300" aria-hidden="true" />
          H-Bonds
        </span>
      </div>

      {/* DNA Learning Explorer entry positioned below the complete molecular legend (collapses on mobile when modal is open to maximize reading space) */}
      <div
        data-testid="explorer-discoverability-bar"
        className={`pointer-events-auto mt-0.5 items-center ${
          overlayOpen ? 'hidden sm:flex' : 'flex'
        }`}
      >
        <button
          type="button"
          data-testid="header-open-explorer-button"
          aria-expanded={inspectorOpen}
          onClick={onToggleInspector}
          className={`group my-0.5 sm:my-0 inline-flex w-full sm:w-auto min-h-[46px] sm:min-h-[40px] items-center justify-between sm:justify-center gap-2.5 rounded-xl sm:rounded-lg border px-4 sm:px-5 py-2.5 sm:py-2 text-[15px] sm:text-[14.5px] leading-tight font-semibold tracking-[0.01em] text-white transition-all whitespace-nowrap shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#67E8F9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071426] ${
            inspectorOpen
              ? 'border-[#67E8F9]/75 bg-[#155E75] shadow-[0_2px_14px_rgba(34,211,238,0.28)] hover:bg-[#0E7490] hover:border-[#A5F3FC] active:bg-[#164E63] active:scale-[0.99]'
              : 'border-[#67E8F9]/60 bg-[#0E7490] shadow-[0_4px_18px_rgba(6,182,212,0.34)] hover:bg-[#0891B2] hover:border-[#A5F3FC]/85 hover:shadow-[0_6px_22px_rgba(34,211,238,0.42)] active:bg-[#155E75] active:scale-[0.985]'
          }`}
        >
          <Layers className="h-4 w-4 shrink-0 text-white/95" aria-hidden="true" />
          <span className="flex-1 text-center sm:flex-initial">
            {inspectorOpen ? 'Close Explorer' : 'Open DNA Learning Explorer'}
          </span>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      </div>
    </header>
  );
}
