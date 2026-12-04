import { useEffect, useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { PhosphodiesterLinkageSpec } from '../dna/chemistry';

interface PhosphodiesterPanelProps {
  linkage: PhosphodiesterLinkageSpec | null;
  onClose: () => void;
  dockCollapsed?: boolean;
}

export function PhosphodiesterPanel({
  linkage,
  onClose,
  dockCollapsed = true,
}: PhosphodiesterPanelProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  useEffect(() => {
    const isOpen = Boolean(linkage);
    if (!wasOpenRef.current && isOpen) {
      const active = document.activeElement;
      previousFocusRef.current =
        active instanceof HTMLElement && active !== document.body ? active : null;
      closeBtnRef.current?.focus({ preventScroll: true });
    } else if (wasOpenRef.current && !isOpen) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected && prev !== document.body) {
        prev.focus({ preventScroll: true });
      } else {
        const fallbackOpener = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-testid="header-inspect-bp-button"], [data-testid="mobile-inspect-bp-button"]',
          ),
        ).find((el) => el.getClientRects().length > 0);
        fallbackOpener?.focus({ preventScroll: true });
      }
    }
    wasOpenRef.current = isOpen;
  }, [linkage]);

  if (!linkage) return null;

  const strandAccent =
    linkage.strand === 'A'
      ? 'border-[#E2A83E]/60 text-[#FCD34D] bg-[#E2A83E]/10'
      : 'border-[#E05A6D]/60 text-[#FDA4AF] bg-[#E05A6D]/10';

  const mobileMaxHeight = dockCollapsed
    ? 'max-h-[calc(100dvh-188px)] sm:max-h-[calc(100dvh-236px)]'
    : 'max-h-[calc(100dvh-348px)] sm:max-h-[calc(100dvh-436px)]';

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="phosphodiester-dialog-title"
      aria-label="3 prime to 5 prime phosphodiester linkage details"
      data-testid="phosphodiester-panel"
      data-strand={linkage.strand}
      data-linkage-id={linkage.id}
      onKeyDown={(e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          closeBtnRef.current?.focus();
        }
      }}
      className={`fixed left-1/2 top-[86px] sm:top-[152px] z-30 flex flex-col w-[min(392px,calc(100vw-24px))] -translate-x-1/2 ${mobileMaxHeight} overflow-hidden rounded-xl border border-[#253B63] bg-[#0B1426] text-slate-200 shadow-2xl lg:left-6 lg:top-[168px] lg:w-[372px] lg:translate-x-0 lg:max-h-[calc(100dvh-214px)]`}
    >
      {/* Pinned Header */}
      <div className="shrink-0 flex items-start justify-between gap-2.5 border-b border-[#1E3152]/80 px-4 pt-3.5 pb-2.5 sm:pt-4">
        <div className="min-w-0 select-text">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="phosphodiester-dialog-title"
              className="text-sm font-semibold tracking-tight text-slate-100"
            >
              3′,5′-Phosphodiester Linkage
            </h2>
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${strandAccent}`}
            >
              {linkage.strand === 'A' ? 'Strand A · 5′→3′ ↑' : 'Strand B · 5′→3′ ↓'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-[#56D9F0] whitespace-nowrap">
            Covalent Bridge · nt {String(linkage.upstreamBpNumber).padStart(2, '0')} (
            {linkage.upstreamBase}) → nt {String(linkage.downstreamBpNumber).padStart(2, '0')} (
            {linkage.downstreamBase})
          </p>
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close phosphodiester linkage guide"
          className="inline-flex h-11 w-11 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md border border-[#253B63] bg-[#101B30] text-slate-300 hover:bg-[#162542] hover:text-white transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
        >
          <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Educational Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-3 select-text">
        {/* Labelled Structural Schematic matching 3D color highlights */}
        <div
          data-testid="phosphodiester-schematic"
          className="rounded-lg border border-[#1E3152] bg-[#071426]/90 p-3"
        >
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
            <span>3′–5′ Linkage Schematic</span>
            <span className="text-slate-300">5′ → 3′ Polarity</span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-1 text-center">
            {/* Upstream Sugar (3'-O) */}
            <div className="flex-1 rounded-md border border-[#34D399]/40 bg-[#34D399]/10 px-1.5 py-2">
              <div className="text-[11px] font-semibold text-slate-100 leading-tight">
                Sugar <span className="text-[#34D399] whitespace-nowrap">(3′-O)</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                nt {linkage.upstreamBpNumber} ({linkage.upstreamBase})
              </div>
            </div>

            <div className="flex flex-col items-center shrink-0 px-0.5" aria-hidden="true">
              <span className="h-[2px] w-4 rounded bg-[#34D399]" />
              <span className="mt-0.5 font-mono text-[8px] text-slate-400">covalent</span>
            </div>

            {/* Bridging Phosphate */}
            <div className="flex-1 rounded-md border border-[#FBBF24]/45 bg-[#FBBF24]/10 px-1.5 py-2">
              <div className="text-[11px] font-semibold text-[#FCD34D] leading-tight">
                Phosphate
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                PO₄⁻ (P)
              </div>
            </div>

            <div className="flex flex-col items-center shrink-0 px-0.5" aria-hidden="true">
              <span className="h-[2px] w-4 rounded bg-[#38BDF8]" />
              <span className="mt-0.5 font-mono text-[8px] text-slate-400">covalent</span>
            </div>

            {/* Downstream O-(5') Sugar */}
            <div className="flex-1 rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-1.5 py-2">
              <div className="text-[11px] font-semibold text-slate-100 leading-tight">
                <span className="text-[#38BDF8] whitespace-nowrap">O-(5′)</span> Sugar
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                nt {linkage.downstreamBpNumber} ({linkage.downstreamBase})
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-mono text-slate-300">
            <span>Sugar (3′-O) — Phosphate — O-(5′) Sugar</span>
            <ArrowRight className="h-3 w-3 text-[#56D9F0] shrink-0" aria-hidden="true" />
          </div>

          {/* Color key + live measured backbone bond lengths */}
          <div className="mt-2 pt-2 border-t border-[#1E3152]/80 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-mono tabular-nums text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#34D399]" aria-hidden="true" />
                3′-O–P: {linkage.o3ToPLengthA.toFixed(3)} Å
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#FBBF24]" aria-hidden="true" />
                Phosphate (P)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8]" aria-hidden="true" />
                P–O–5′: {linkage.pToO5LengthA.toFixed(3)} Å
              </span>
            </div>
            <p
              data-testid="phosphodiester-ref-note"
              className="mt-1 text-[10px] leading-snug text-slate-400"
            >
              Measured directly from the stereochemically refined 3D B-DNA backbone coordinates
              (canonical B-DNA reference: 3′-O–P ~1.60 Å, P–O–5′ ~1.59 Å).
            </p>
          </div>
        </div>

        {/* Conceptual Breakdown */}
        <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            <strong className="font-semibold text-slate-100">What &amp; Why 3′–5′:</strong> A{' '}
            <span className="text-slate-100">phosphodiester bond</span> forms when a single phosphate
            group creates two covalent ester bonds—joining the <strong className="text-[#34D399]">3′ oxygen (3′-O)</strong>{' '}
            of one deoxyribose sugar to the <strong className="text-[#38BDF8]">5′ oxygen (5′-O)</strong>{' '}
            of the next sugar.
          </p>

          <p>
            <strong className="font-semibold text-slate-100">Backbone &amp; Polarity:</strong> Repeating{' '}
            <span className="font-mono text-[11px] text-slate-200">–Sugar–Phosphate–</span> linkages
            polymerize adjacent nucleotides into the rigid outer sugar-phosphate backbone, impart{' '}
            <strong className="text-slate-100">5′ → 3′ strand directionality</strong> (free 5′-phosphate
            at one terminus, free 3′-OH at the other), and ensure the two complementary strands run{' '}
            <strong className="text-slate-100">antiparallel</strong>.
          </p>

          {/* Covalent vs Hydrogen Bond Contrast */}
          <div
            data-testid="covalent-vs-hbond-note"
            className="rounded-lg border border-[#1E3152] bg-[#101B30]/75 p-2.5 text-[11.5px] leading-relaxed"
          >
            <span className="font-semibold text-[#56D9F0]">
              Covalent Bond vs. Hydrogen Bonds:
            </span>{' '}
            This phosphodiester linkage is a strong <strong className="text-slate-100">covalent bond</strong>{' '}
            holding nucleotides together along a single strand, unlike the weaker non-covalent{' '}
            <strong className="text-cyan-300">hydrogen bonds</strong> (A=T, G≡C) between complementary
            bases that unzip reversibly during replication and transcription.
          </div>
        </div>
      </div>
    </section>
  );
}
