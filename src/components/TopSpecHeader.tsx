import {
  BASE_METADATA,
  COMPLEMENTARY_BASE,
  DNA_CONSTANTS,
  type GeneLocus,
} from '../dna/chemistry';
import {
  EXPLORER_DISCOVERABILITY_MODULES,
  EXPLORER_INTRO_TEXT,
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
  const moduleListText = EXPLORER_DISCOVERABILITY_MODULES.map((m) => m.label).join(' · ');

  return (
    <header
      className={`pointer-events-none fixed top-0 left-0 right-0 z-10 flex flex-col gap-1 sm:gap-1.5 bg-gradient-to-b from-[#071426] via-[#071426]/94 sm:from-[#071426]/92 sm:via-[#071426]/65 to-transparent px-3.5 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-7 sm:pt-5 ${
        overlayOpen ? 'pb-2 sm:pb-5' : 'pb-3 sm:pb-6'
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

      {/* Concise first-time discoverability line & DNA Learning Explorer entry (collapses on mobile when modal is open to maximize reading space) */}
      <div
        data-testid="explorer-discoverability-bar"
        className={`pointer-events-auto max-w-4xl flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] sm:text-[11px] leading-snug text-slate-300 ${
          overlayOpen ? 'hidden sm:flex' : 'flex'
        }`}
      >
        <span className="text-slate-300/95">
          {EXPLORER_INTRO_TEXT}{' '}
          <span className="text-slate-400">Modules: {moduleListText}.</span>
        </span>
        <button
          type="button"
          data-testid="header-open-explorer-button"
          aria-expanded={inspectorOpen}
          onClick={onToggleInspector}
          className="inline-flex min-h-[44px] sm:min-h-0 items-center rounded-md border border-[#56D9F0]/45 bg-[#071426]/92 px-2.5 py-1 sm:py-0.5 text-[11px] font-medium text-[#7CE4F5] hover:bg-[#56D9F0]/18 hover:text-white transition-colors whitespace-nowrap shrink-0 select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
        >
          {inspectorOpen ? 'Close Explorer' : 'Open DNA Learning Explorer'}
        </button>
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

      {/* Desktop/Tablet color key constrained cleanly above explorer panel */}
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
    </header>
  );
}
