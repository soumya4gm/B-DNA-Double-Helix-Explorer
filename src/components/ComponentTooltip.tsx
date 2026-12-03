import { X } from 'lucide-react';
import type { HoverPayload } from '../dna/DnaHelixScene';
import { formatInspectBasePairLabel } from '../dna/uiRefinement';

interface ComponentTooltipProps {
  hover: HoverPayload | null;
  onDismiss?: () => void;
  onInspectBasePair?: (bpIndex: number) => void;
}

export function ComponentTooltip({
  hover,
  onDismiss,
  onInspectBasePair,
}: ComponentTooltipProps) {
  if (!hover) return null;

  const { info, x, y, pinned } = hover;
  const showInspectAction =
    Boolean(pinned && onInspectBasePair && (info.kind === 'base' || info.kind === 'hbond'));
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 900;
  const tooltipWidth = Math.min(372, Math.max(260, viewportW - 32));
  const tooltipHeight = showInspectAction ? 228 : 176;
  const offset = 18;

  const rawLeft =
    viewportW < 640
      ? (viewportW - tooltipWidth) / 2
      : x + offset + tooltipWidth > viewportW - 16
        ? Math.max(16, x - tooltipWidth - offset)
        : x + offset;

  const dockSafeBottom = viewportW < 640 ? viewportH - 360 : viewportH - 210;
  const belowTop = y + offset;
  const aboveTop = y - tooltipHeight - offset;
  const rawTop =
    belowTop + tooltipHeight > dockSafeBottom && aboveTop >= 72
      ? aboveTop
      : belowTop + tooltipHeight > viewportH - 24
        ? Math.max(16, aboveTop)
        : belowTop;

  const left = Math.max(16, Math.min(viewportW - tooltipWidth - 16, rawLeft));
  const top = Math.max(16, Math.min(viewportH - tooltipHeight - 24, rawTop));
  const inspectLabel = formatInspectBasePairLabel(info.basePairNumber);

  return (
    <div
      role="tooltip"
      data-testid="component-tooltip"
      data-component-kind={info.kind}
      data-component-id={info.id}
      data-component-name={info.name}
      data-pinned={pinned ? 'true' : 'false'}
      style={{
        transform: `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`,
        width: `${tooltipWidth}px`,
      }}
      className={`${
        pinned ? 'pointer-events-auto' : 'pointer-events-none'
      } fixed top-0 left-0 z-30 rounded-xl border border-[#253B63] bg-[#0B1426]/95 p-3.5 shadow-2xl`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0 select-text">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: info.accentHex }}
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-slate-100 leading-snug">
            {info.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[11px] tabular-nums text-slate-400 pt-0.5 select-text">
            {info.formula}
          </span>
          {pinned && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close component info"
              className="ml-1 inline-flex h-11 w-11 sm:h-6 sm:w-6 items-center justify-center rounded-md border border-[#253B63] bg-[#101B30] text-slate-300 hover:text-white hover:bg-[#162542] transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-1 text-xs font-medium text-[#56D9F0] select-text">
        {info.subtitle}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300 select-text">
        {info.description}
      </p>

      <div className="mt-2.5 pt-2 border-t border-[#1E3152] flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 select-text">
        <span>{info.strandLabel}</span>
        <span>Base Pair {String(info.basePairNumber).padStart(2, '0')}/22</span>
      </div>

      {showInspectAction && onInspectBasePair && (
        <button
          type="button"
          data-testid="tooltip-inspect-bp-button"
          aria-label={`${inspectLabel} in DNA Learning Explorer`}
          onClick={() => onInspectBasePair(info.basePairIndex)}
          className="mt-2.5 w-full min-h-[44px] sm:min-h-0 rounded-md border border-[#56D9F0]/45 bg-[#56D9F0]/12 px-3 py-2 sm:px-2.5 sm:py-1.5 text-center text-xs sm:text-[11px] font-medium text-[#7CE4F5] hover:bg-[#56D9F0]/20 transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
        >
          {inspectLabel}
        </button>
      )}
    </div>
  );
}
