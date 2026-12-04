import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  BASE_METADATA,
  COMPLEMENTARY_BASE,
  computeBasePair,
  type GeneLocus,
  type PhosphodiesterLinkageSpec,
} from '../dna/chemistry';
import {
  BASE_ANATOMY_SPECS,
  describeHydrogenBonds,
  summarizeBasePairWidth,
  summarizeLocusComposition,
} from '../dna/basePairEducation';
import {
  DNA_VS_RNA_SUGAR_ROWS,
  MBBS_SUGAR_BACKBONE_NOTES,
  RNA_ALKALINE_HYDROLYSIS_NOTE,
  SUGAR_PUCKER_SUMMARY,
  getSampleBackboneLinkage,
} from '../dna/sugarBackboneEducation';
import {
  MBBS_REPLICATION_EXAM_NOTES,
  POLYMERASE_REACTION_SPEC,
  REPLICATION_FORK_ORIENTATION,
  REPLICATION_TOPICS,
  REPLICATION_TOPIC_ORDER,
  STRAND_POLARITY_CONCEPTS,
  type ReplicationTopicId,
} from '../dna/replicationEducation';
import {
  DNA_FORMS_DYNAMIC_CONTEXT,
  DNA_FORM_ORDER,
  DNA_HELICAL_FORMS,
  GROOVE_MEASUREMENT_DEFINITIONS,
  GROOVE_TOPICS,
  GROOVE_TOPIC_ORDER,
  MAJOR_GROOVE_CODE_LEGEND,
  MAJOR_GROOVE_CODE_NOTE,
  MAJOR_GROOVE_RECOGNITION_ROWS,
  MBBS_GROOVE_FORMS_NOTES,
  measureModelPhosphorusGrooveSeparations,
  type DnaHelicalFormId,
  type GrooveTopicId,
} from '../dna/grooveEducation';
import {
  getNextFocusableIndex,
  getNextTabIndex,
  type ExplorerViewId,
} from '../dna/keyboardAccessibility';
import { BasePairAnatomySvg } from './BasePairAnatomySvg';
import { DeoxyriboseDiagram } from './DeoxyriboseDiagram';
import { GrooveExplorerDiagram } from './GrooveExplorerDiagram';
import {
  createInitialQuizAttemptState,
  type QuizAttemptState,
} from '../dna/quizAssessment';
import { HelicalFormsDiagram } from './HelicalFormsDiagram';
import { QuizAssessmentPanel } from './QuizAssessmentPanel';
import { ReplicationForkDiagram } from './ReplicationForkDiagram';

type InspectorView = ExplorerViewId;

interface MbbsInspectorDrawerProps {
  open: boolean;
  activeView?: InspectorView;
  onChangeView?: (view: InspectorView) => void;
  locus: GeneLocus;
  selectedBpIndex: number;
  onSelectBpIndex: (index: number) => void;
  onInspectPhosphodiester?: (linkage: PhosphodiesterLinkageSpec) => void;
  onClose: () => void;
  dockCollapsed?: boolean;
  quizAttempt?: QuizAttemptState;
  onChangeQuizAttempt?: Dispatch<SetStateAction<QuizAttemptState>>;
}

const EXPLORER_TABS: Array<{
  id: InspectorView;
  label: string;
  testId: string;
  fullSpan?: boolean;
}> = [
  { id: 'basePair', label: 'Base Pair', testId: 'inspector-tab-base-pair' },
  { id: 'sugarBackbone', label: 'Sugar & Backbone', testId: 'inspector-tab-sugar-backbone' },
  {
    id: 'polarityReplication',
    label: 'Polarity & Replication',
    testId: 'inspector-tab-polarity-replication',
  },
  { id: 'groovesForms', label: 'Grooves & DNA Forms', testId: 'inspector-tab-grooves-forms' },
  {
    id: 'quizAssessment',
    label: 'Quiz & Assessment',
    testId: 'inspector-tab-quiz-assessment',
    fullSpan: true,
  },
];

const FOCUSABLE_IN_DIALOG_SELECTOR = [
  'button:not([disabled]):not([tabindex="-1"])',
  'a[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[role="button"]:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getVisibleFocusableElements(container: HTMLElement): Array<HTMLElement | SVGElement> {
  return Array.from(container.querySelectorAll<HTMLElement | SVGElement>(FOCUSABLE_IN_DIALOG_SELECTOR)).filter(
    (el) =>
      el.getAttribute('tabindex') !== '-1' &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== 'hidden',
  );
}

const BASE_TEXT_ACCENT: Record<'A' | 'T' | 'G' | 'C', string> = {
  A: 'text-emerald-400',
  T: 'text-orange-400',
  G: 'text-blue-400',
  C: 'text-purple-400',
};

export function MbbsInspectorDrawer({
  open,
  activeView: controlledActiveView,
  onChangeView,
  locus,
  selectedBpIndex,
  onSelectBpIndex,
  onInspectPhosphodiester,
  onClose,
  dockCollapsed = true,
  quizAttempt: controlledQuizAttempt,
  onChangeQuizAttempt,
}: MbbsInspectorDrawerProps) {
  const [internalActiveView, setInternalActiveView] = useState<InspectorView>('basePair');
  const activeView = controlledActiveView ?? internalActiveView;
  const setActiveView = (next: InspectorView) => {
    if (onChangeView) {
      onChangeView(next);
    } else {
      setInternalActiveView(next);
    }
  };

  const [internalQuizAttempt, setInternalQuizAttempt] = useState<QuizAttemptState>(() =>
    createInitialQuizAttemptState(),
  );
  const quizAttempt = controlledQuizAttempt ?? internalQuizAttempt;
  const setQuizAttempt: Dispatch<SetStateAction<QuizAttemptState>> = (updater) => {
    if (onChangeQuizAttempt) {
      onChangeQuizAttempt(updater);
    } else {
      setInternalQuizAttempt(updater);
    }
  };

  const drawerRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef<boolean>(false);
  const tabRefs = useRef<Partial<Record<InspectorView, HTMLButtonElement | null>>>({});

  const [activeReplicationTopic, setActiveReplicationTopic] =
    useState<ReplicationTopicId>('polarity');
  const [activeGroove, setActiveGroove] = useState<GrooveTopicId>('major');
  const [activeDnaForm, setActiveDnaForm] = useState<DnaHelicalFormId>('B');
  const safeIndex = Math.max(0, Math.min(locus.sequence5to3.length - 1, selectedBpIndex));
  const strandABase = locus.sequence5to3[safeIndex] ?? 'A';

  const bp = useMemo(() => computeBasePair(safeIndex, strandABase), [safeIndex, strandABase]);
  const hydrogenBonds = useMemo(() => describeHydrogenBonds(bp), [bp]);
  const widthSummary = useMemo(() => summarizeBasePairWidth(bp), [bp]);
  const locusSummary = useMemo(() => summarizeLocusComposition(locus), [locus]);
  const sampleLinkage = useMemo(
    () => getSampleBackboneLinkage(locus, safeIndex),
    [locus, safeIndex],
  );
  const modelGroovePp = useMemo(
    () => measureModelPhosphorusGrooveSeparations(locus),
    [locus],
  );

  useEffect(() => {
    if (!wasOpenRef.current && open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (wasOpenRef.current && !open) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        prev.focus({ preventScroll: true });
      }
    }
    wasOpenRef.current = open;
  }, [open]);

  if (!open) return null;

  const strandBBase = COMPLEMENTARY_BASE[strandABase];
  const metaA = BASE_METADATA[strandABase];
  const metaB = BASE_METADATA[strandBBase];
  const anatomyA = BASE_ANATOMY_SPECS[strandABase];
  const anatomyB = BASE_ANATOMY_SPECS[strandBBase];
  const hSymbol = metaA.hBonds === 3 ? '≡' : '=';

  const mobileMaxHeight = dockCollapsed
    ? 'max-h-[calc(100dvh-188px)] sm:max-h-[calc(100dvh-236px)]'
    : 'max-h-[calc(100dvh-348px)] sm:max-h-[calc(100dvh-436px)]';

  return (
    <section
      ref={drawerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dna-explorer-dialog-title"
      aria-describedby="dna-explorer-dialog-description"
      data-testid="mbbs-inspector-drawer"
      data-bp-index={safeIndex + 1}
      data-locus={locus.id}
      onKeyDown={(e) => {
        if (e.key !== 'Tab' || !drawerRef.current) return;
        const focusables = getVisibleFocusableElements(drawerRef.current);
        const currentIdx = focusables.indexOf(document.activeElement as HTMLElement | SVGElement);
        const nextIdx = getNextFocusableIndex(currentIdx, focusables.length, e.shiftKey);
        if (nextIdx !== null) {
          e.preventDefault();
          (focusables[nextIdx] as HTMLElement).focus();
        }
      }}
      className={`fixed left-1/2 top-[86px] sm:top-[152px] z-30 flex flex-col w-[min(392px,calc(100vw-24px))] -translate-x-1/2 ${mobileMaxHeight} overflow-hidden rounded-xl border border-[#253B63] bg-[#0B1426] text-slate-200 shadow-2xl lg:left-6 lg:top-[168px] lg:w-[372px] lg:translate-x-0 lg:max-h-[calc(100dvh-214px)]`}
    >
      {/* Pinned Header + Navigation Tabs */}
      <div className="shrink-0 border-b border-[#1E3152]/80 bg-[#0B1426] px-3 pt-2.5 pb-2 sm:px-4 sm:pt-3.5 sm:pb-2.5">
        {/* Header + BP stepping */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 select-text">
            <div className="flex items-baseline gap-1.5">
              <h2
                id="dna-explorer-dialog-title"
                className="text-[13px] sm:text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap"
              >
                DNA Learning Explorer
              </h2>
              {activeView !== 'quizAssessment' && (
                <span className="font-mono text-[10.5px] sm:text-[11px] tabular-nums text-[#56D9F0] whitespace-nowrap">
                  BP {String(safeIndex + 1).padStart(2, '0')}/{locus.sequence5to3.length}
                </span>
              )}
            </div>
            {activeView === 'quizAssessment' ? (
              <p
                id="dna-explorer-dialog-description"
                className="mt-0.5 text-[11px] sm:text-xs text-slate-300 whitespace-nowrap"
              >
                5 Topics · 20 Questions · Interactive Review
              </p>
            ) : (
              <p
                id="dna-explorer-dialog-description"
                className="mt-0.5 text-[11px] sm:text-xs text-slate-300 whitespace-nowrap"
              >
                <span className={BASE_TEXT_ACCENT[strandABase]}>{metaA.name} ({strandABase})</span>{' '}
                <span className="font-mono text-cyan-300">{hSymbol}</span>{' '}
                <span className={BASE_TEXT_ACCENT[strandBBase]}>{metaB.name} ({strandBBase})</span>
                <span className="text-slate-400"> · {metaA.hBonds} H-bonds</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 select-none">
            {activeView !== 'quizAssessment' && (
              <>
                <button
                  type="button"
                  onClick={() => onSelectBpIndex(Math.max(0, safeIndex - 1))}
                  disabled={safeIndex === 0}
                  aria-label="Previous base pair"
                  className="inline-flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-[#253B63] bg-[#101B30] text-slate-300 hover:bg-[#162542] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                >
                  <ChevronLeft className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectBpIndex(Math.min(locus.sequence5to3.length - 1, safeIndex + 1))}
                  disabled={safeIndex >= locus.sequence5to3.length - 1}
                  aria-label="Next base pair"
                  className="inline-flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-[#253B63] bg-[#101B30] text-slate-300 hover:bg-[#162542] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                >
                  <ChevronRight className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close DNA Learning Explorer"
              className="inline-flex h-11 w-11 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-[#253B63] bg-[#101B30] text-slate-300 hover:bg-[#162542] hover:text-white transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* View Switcher: Base Pair | Sugar & Backbone | Polarity & Replication | Grooves & DNA Forms | Quiz & Assessment */}
        <div
          role="tablist"
          aria-label="DNA Learning Explorer sections"
          className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg border border-[#1E3152] bg-[#071426]/90 p-1 select-none"
        >
          {EXPLORER_TABS.map((tab, idx) => {
            const isSelected = activeView === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`explorer-tab-${tab.id}`}
                type="button"
                role="tab"
                data-testid={tab.testId}
                aria-selected={isSelected}
                aria-controls={`explorer-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveView(tab.id)}
                onKeyDown={(e) => {
                  const nextIdx = getNextTabIndex(idx, e.key, EXPLORER_TABS.length);
                  if (nextIdx === null) return;
                  e.preventDefault();
                  const nextTab = EXPLORER_TABS[nextIdx];
                  setActiveView(nextTab.id);
                  tabRefs.current[nextTab.id]?.focus();
                }}
                className={`${tab.fullSpan ? 'col-span-2 ' : ''}min-h-[44px] sm:min-h-0 rounded-md px-2 py-2 sm:py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                  isSelected
                    ? 'bg-[#56D9F0]/16 text-[#7CE4F5] border border-[#56D9F0]/40'
                    : tab.fullSpan
                      ? 'text-slate-300 hover:text-slate-100 border border-[#1E3152]/70 bg-[#0B1426]/60'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Independent Scrollable Reading Body */}
      <div
        role="tabpanel"
        id={`explorer-panel-${activeView}`}
        aria-labelledby={`explorer-tab-${activeView}`}
        data-testid="explorer-scroll-body"
        className="flex-1 min-h-0 overflow-y-auto px-3.5 pb-4 pt-3 sm:px-4 select-text"
      >
      {activeView === 'basePair' ? (
        <>
      {/* A. Base Identity */}
      <div
        data-testid="bp-identity-section"
        className="grid grid-cols-2 gap-2.5 text-xs select-text"
      >
        <div className="rounded-lg border border-[#E2A83E]/35 bg-[#071426]/85 p-2.5">
          <div className="font-mono text-[10px] text-[#FCD34D]">Strand A (5′ → 3′)</div>
          <div className="mt-0.5 font-semibold text-slate-100">
            {metaA.name} ({strandABase})
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 font-mono">
            {metaA.classification} · {metaA.ringCount === 2 ? '2 rings' : '1 ring'}
          </div>
          <div className="text-[10.5px] text-slate-400 font-mono tabular-nums">
            {metaA.formula}
          </div>
        </div>

        <div className="rounded-lg border border-[#E05A6D]/35 bg-[#071426]/85 p-2.5">
          <div className="font-mono text-[10px] text-[#FDA4AF]">Strand B (3′ → 5′)</div>
          <div className="mt-0.5 font-semibold text-slate-100">
            {metaB.name} ({strandBBase})
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 font-mono">
            {metaB.classification} · {metaB.ringCount === 2 ? '2 rings' : '1 ring'}
          </div>
          <div className="text-[10.5px] text-slate-400 font-mono tabular-nums">
            {metaB.formula}
          </div>
        </div>
      </div>

      {/* B. Hydrogen-Bond Inspector */}
      <div
        data-testid="bp-hbond-inspector"
        className="mt-3 pt-3 border-t border-[#1E3152]/80 space-y-2"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-100 whitespace-nowrap">
            Hydrogen-Bond Inspector ({hydrogenBonds.length})
          </h3>
          <span className="font-mono text-[10px] text-cyan-300 whitespace-nowrap">
            Heavy-atom D···A
          </span>
        </div>

        <div className="space-y-1.5">
          {hydrogenBonds.map((hb) => (
            <div
              key={`${hb.index}-${hb.notation}`}
              data-testid={`hbond-row-${hb.index}`}
              className="rounded-lg border border-[#1E3152] bg-[#071426]/90 px-2.5 py-2 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                <span className="font-semibold text-slate-100">
                  {hb.index}. {hb.donorBase}({hb.donorAtom}–H){' '}
                  <span className="text-cyan-300">···</span> {hb.acceptorBase}({hb.acceptorAtom})
                </span>
                <span className="font-semibold text-[#56D9F0]">
                  {hb.heavyAtomDistanceA.toFixed(2)} Å
                </span>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-1.5 text-[10.5px] leading-snug text-slate-300">
                <div>
                  <span className="text-slate-400">Donor (Strand {hb.donorStrand}):</span>{' '}
                  {hb.donorGroup}
                </div>
                <div>
                  <span className="text-slate-400">Acceptor (Strand {hb.acceptorStrand}):</span>{' '}
                  {hb.acceptorGroup}
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          Each measured distance (<span className="font-mono text-slate-300">2.88–3.02 Å</span>) is
          the heavy-atom <strong className="text-slate-200">donor–acceptor (D···A)</strong>{' '}
          separation in the coordinate model—distinct from the shorter{' '}
          <strong className="text-slate-200">H···A (~1.8–2.0 Å)</strong> distance and H-bond
          dissociation energy (~2–5 kcal/mol per bond).
        </p>
      </div>

      {/* C. Purine and Pyrimidine Anatomy */}
      <div
        data-testid="bp-anatomy-section"
        className="mt-3 pt-3 border-t border-[#1E3152]/80 space-y-2"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-100">
            Purine &amp; Pyrimidine Ring Anatomy
          </h3>
          <span className="font-mono text-[10px] text-slate-400">2D Numbered Schematic</span>
        </div>

        <div className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2">
          <BasePairAnatomySvg bp={bp} hydrogenBonds={hydrogenBonds} />
        </div>

        <div className="space-y-1 text-[11px] leading-relaxed text-slate-300">
          <p>
            <strong className="text-slate-100">
              {anatomyA.name} ({anatomyA.code}, {anatomyA.classification}):
            </strong>{' '}
            {anatomyA.ringSummary}; {anatomyA.glycosidicAttachment}. {anatomyA.keyGroups}.
          </p>
          <p>
            <strong className="text-slate-100">
              {anatomyB.name} ({anatomyB.code}, {anatomyB.classification}):
            </strong>{' '}
            {anatomyB.ringSummary}; {anatomyB.glycosidicAttachment}. {anatomyB.keyGroups}.
          </p>
        </div>
      </div>

      {/* D. Structural Width */}
      <div
        data-testid="bp-width-section"
        className="mt-3 pt-3 border-t border-[#1E3152]/80 space-y-1"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-100">Helix Structural Width</h3>
          <span className="font-mono text-[11px] tabular-nums text-[#56D9F0]">
            C1′–C1′: {widthSummary.c1DistanceFormatted} Å
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-300">
          <span className="font-medium text-slate-100">{widthSummary.pairingPattern}:</span>{' '}
          {widthSummary.explanation}
        </p>
      </div>

      {/* E. MBBS Learning Notes & F. Locus Context */}
      <div
        data-testid="bp-mbbs-locus-section"
        className="mt-3 pt-3 border-t border-[#1E3152]/80 space-y-2.5 text-[11px] leading-relaxed text-slate-300"
      >
        <div>
          <h3 className="text-xs font-semibold text-slate-100">
            Key Learning Points: Chargaff&apos;s Rules &amp; Melting Temperature (Tm)
          </h3>
          <ul className="mt-1 space-y-1 list-disc pl-4 text-slate-300">
            <li>
              <strong className="text-slate-100">Chargaff&apos;s rules:</strong> In double-stranded
              DNA, base pairing mandates equal molar amounts of{' '}
              <span className="font-mono text-slate-100">A = T</span> and{' '}
              <span className="font-mono text-slate-100">G = C</span> (in this 22-bp duplex:{' '}
              <span className="font-mono tabular-nums text-slate-200">
                A={locusSummary.duplexCounts.A}, T={locusSummary.duplexCounts.T}, G=
                {locusSummary.duplexCounts.G}, C={locusSummary.duplexCounts.C}
              </span>
              ; purines = pyrimidines = {locusSummary.purineCount}).
            </li>
            <li>
              <strong className="text-slate-100">GC content &amp; Tm:</strong> Regions rich in G≡C
              pairs exhibit a higher DNA melting temperature (Tm) because G≡C pairs form three
              hydrogen bonds (vs. two in A=T) and stronger aromatic base-stacking interactions.
            </li>
          </ul>
        </div>

        <div
          data-testid="locus-context-card"
          className="rounded-lg border border-[#1E3152] bg-[#101B30]/75 p-2.5 space-y-1"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="font-semibold text-slate-100">{locus.name}</span>
            <span className="font-mono text-[10px] text-[#56D9F0]">Chr {locus.chromosome}</span>
          </div>
          <p className="text-slate-300">{locus.description}</p>
          <div className="font-mono text-[10.5px] tabular-nums text-slate-400">
            {locusSummary.gcPairCount} G≡C ({locusSummary.gcPercent}%) ·{' '}
            {locusSummary.atPairCount} A=T ({locusSummary.atPercent}%) ·{' '}
            {locusSummary.totalHydrogenBonds} total H-bonds
          </div>
          <p className="text-slate-400">{locusSummary.stabilitySummary}</p>
          <p className="text-[10px] text-slate-500">
            Reference 22-bp structural motif for educational study; this short segment alone does not
            diagnose any clinical condition.
          </p>
        </div>
      </div>
        </>
      ) : activeView === 'sugarBackbone' ? (
        <div data-testid="sugar-backbone-view" className="space-y-3 select-text">
          {/* 1. Interactive 2D Deoxyribose Diagram */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">
                β-D-2′-Deoxyribose Anatomy
              </h3>
              <span className="font-mono text-[10px] text-[#56D9F0]">Select atom</span>
            </div>
            <DeoxyriboseDiagram />
          </div>

          {/* 2. C2'-endo Sugar Pucker */}
          <div
            data-testid="sugar-pucker-section"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">
                C2′-endo Sugar Pucker (Non-Planar Ring)
              </h3>
              <span className="font-mono text-[10px] text-slate-400">Stage 7D model</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px] tabular-nums">
              <div className="rounded-lg border border-[#1E3152] bg-[#071426]/90 px-2 py-1.5">
                <div className="text-[9.5px] text-slate-400">Conformation</div>
                <div className="mt-0.5 font-semibold text-[#56D9F0]">
                  {SUGAR_PUCKER_SUMMARY.conformation}
                </div>
              </div>
              <div className="rounded-lg border border-[#1E3152] bg-[#071426]/90 px-2 py-1.5">
                <div className="text-[9.5px] text-slate-400">Phase P</div>
                <div className="mt-0.5 font-semibold text-slate-100">
                  {SUGAR_PUCKER_SUMMARY.pseudorotationPhaseDeg.toFixed(2)}°
                </div>
              </div>
              <div className="rounded-lg border border-[#1E3152] bg-[#071426]/90 px-2 py-1.5">
                <div className="text-[9.5px] text-slate-400">Amplitude τm</div>
                <div className="mt-0.5 font-semibold text-slate-100">
                  {SUGAR_PUCKER_SUMMARY.puckerAmplitudeDeg.toFixed(2)}°
                </div>
              </div>
            </div>

            <ul className="space-y-1 list-disc pl-4 text-[11px] leading-relaxed text-slate-300">
              {SUGAR_PUCKER_SUMMARY.summaryPoints.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </div>

          {/* 3. DNA versus RNA Sugar Comparison */}
          <div
            data-testid="dna-rna-comparison-section"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2"
          >
            <h3 className="text-xs font-semibold text-slate-100">DNA vs. RNA Sugar Comparison</h3>

            <div className="overflow-hidden rounded-lg border border-[#1E3152] bg-[#071426]/90">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-[#1E3152] bg-[#101B30]/80 font-mono text-[10px] text-slate-300">
                    <th className="px-2.5 py-1.5 font-semibold">Feature</th>
                    <th className="px-2.5 py-1.5 font-semibold text-[#56D9F0]">DNA</th>
                    <th className="px-2.5 py-1.5 font-semibold text-[#FDA4AF]">RNA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3152]/70 text-slate-300">
                  {DNA_VS_RNA_SUGAR_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td className="px-2.5 py-1.5 font-medium text-slate-200">{row.feature}</td>
                      <td className="px-2.5 py-1.5 font-mono text-[10.5px] text-slate-100">
                        {row.dna}
                      </td>
                      <td className="px-2.5 py-1.5 font-mono text-[10.5px] text-slate-300">
                        {row.rna}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-300">
              <strong className="text-slate-100">Why RNA cleaves in alkali:</strong>{' '}
              {RNA_ALKALINE_HYDROLYSIS_NOTE}
            </p>
          </div>

          {/* 4. Sugar-Phosphate Backbone & Phosphodiester Linkage */}
          <div
            data-testid="backbone-linkage-summary"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2 text-[11px] leading-relaxed text-slate-300"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">
                Sugar-Phosphate Backbone &amp; 3′,5′-Linkage
              </h3>
              <span className="font-mono text-[10px] text-slate-400">
                nt {String(sampleLinkage.upstreamBpNumber).padStart(2, '0')}→
                {String(sampleLinkage.downstreamBpNumber).padStart(2, '0')}
              </span>
            </div>

            <div className="rounded-lg border border-[#1E3152] bg-[#071426]/90 p-2.5 space-y-1.5">
              <div className="text-center font-mono text-[11px] text-slate-100">
                Sugar (3′-O) — Phosphate — O-(5′) Sugar
              </div>
              <div className="flex items-center justify-center gap-4 font-mono text-[10.5px] tabular-nums">
                <span className="text-[#34D399]">
                  O3′–P: {sampleLinkage.o3ToPLengthA.toFixed(3)} Å
                </span>
                <span className="text-[#38BDF8]">
                  P–O5′: {sampleLinkage.pToO5LengthA.toFixed(3)} Å
                </span>
              </div>
              <p className="text-center text-[10px] text-slate-400">
                Live Stage 7D measurements (click any 3′–O–P linkage on the 3D helix to highlight
                atoms and inspect details).
              </p>
              {onInspectPhosphodiester && (
                <button
                  type="button"
                  data-testid="sugar-inspect-phosphodiester-button"
                  onClick={() => onInspectPhosphodiester(sampleLinkage)}
                  className="w-full min-h-[44px] sm:min-h-0 rounded-md border border-[#56D9F0]/45 bg-[#56D9F0]/12 px-2.5 py-2 sm:py-1.5 text-[11px] sm:text-[10.5px] font-medium text-[#7CE4F5] hover:bg-[#56D9F0]/20 transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                >
                  Inspect 3′–O–P Linkage Guide (nt{' '}
                  {String(sampleLinkage.upstreamBpNumber).padStart(2, '0')}→
                  {String(sampleLinkage.downstreamBpNumber).padStart(2, '0')})
                </button>
              )}
            </div>

            <ul className="space-y-1 list-disc pl-4">
              <li>
                <strong className="text-slate-100">3′,5′-Phosphodiester linkage:</strong> Connects
                the 3′ oxygen of one deoxyribose sugar to the phosphate attached to the 5′ oxygen of
                the next sugar.
              </li>
              <li>
                <strong className="text-slate-100">Directionality &amp; antiparallel strands:</strong>{' '}
                Repeating sugar-phosphate links give each strand a 5′ → 3′ polarity, and the two
                complementary DNA strands run antiparallel in opposite directions.
              </li>
              <li>
                <strong className="text-slate-100">Covalent vs. hydrogen bonds:</strong>{' '}
                Phosphodiester bonds are strong covalent bonds maintaining backbone integrity,
                whereas base-pair hydrogen bonds are weaker non-covalent interactions that separate
                reversibly during replication and transcription.
              </li>
            </ul>
          </div>

          {/* 5. High-Yield MBBS Examination Notes */}
          <div
            data-testid="mbbs-sugar-exam-notes"
            className="pt-3 border-t border-[#1E3152]/80 space-y-1.5"
          >
            <h3 className="text-xs font-semibold text-slate-100">Key Learning Points</h3>
            <ol className="space-y-1 list-decimal pl-4 text-[11px] leading-relaxed text-slate-300">
              {MBBS_SUGAR_BACKBONE_NOTES.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ol>
          </div>
        </div>
      ) : activeView === 'polarityReplication' ? (
        <div data-testid="polarity-replication-view" className="space-y-3 select-text">
          {/* 1. Interactive Replication Fork Schematic */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">
                Antiparallel Polarity &amp; Replication Fork
              </h3>
              <span className="font-mono text-[10px] text-[#56D9F0]">Select topic</span>
            </div>

            <p className="text-[10.5px] font-mono text-cyan-300">
              {REPLICATION_TOPICS[activeReplicationTopic].svgFocusLabel}
            </p>

            <ReplicationForkDiagram activeTopic={activeReplicationTopic} />

            {/* 5 Selectable Educational Section Buttons */}
            <div
              role="group"
              aria-label="Select DNA replication topic"
              className="flex flex-wrap gap-1.5 select-none"
            >
              {REPLICATION_TOPIC_ORDER.map((topicId) => {
                const spec = REPLICATION_TOPICS[topicId];
                const isSelected = activeReplicationTopic === topicId;
                return (
                  <button
                    key={topicId}
                    type="button"
                    data-testid={`replication-topic-btn-${topicId}`}
                    aria-pressed={isSelected}
                    onClick={() => setActiveReplicationTopic(topicId)}
                    className={`min-h-[44px] sm:min-h-0 rounded-md border px-3 py-2 sm:px-2.5 sm:py-1 text-[11px] sm:text-[10.5px] font-medium transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                      isSelected
                        ? 'border-[#56D9F0]/70 bg-[#56D9F0]/18 text-[#7CE4F5]'
                        : 'border-[#1E3152] bg-[#071426]/85 text-slate-300 hover:border-[#2C4773] hover:text-white'
                    }`}
                  >
                    {spec.buttonLabel}
                  </button>
                );
              })}
            </div>

            {/* Active Topic Explanation Card */}
            <div
              data-testid="replication-topic-explanation"
              data-selected-topic={activeReplicationTopic}
              className="rounded-lg border border-[#253B63] bg-[#101B30]/85 p-2.5 text-[11px] leading-relaxed space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-semibold text-[#7CE4F5]">
                  {REPLICATION_TOPICS[activeReplicationTopic].title}
                </h4>
                <span className="shrink-0 font-mono text-[9.5px] text-slate-400">
                  {REPLICATION_TOPICS[activeReplicationTopic].badge}
                </span>
              </div>
              <p className="text-slate-100">
                {REPLICATION_TOPICS[activeReplicationTopic].summary}
              </p>
              <ul className="space-y-1 list-disc pl-4 text-slate-300">
                {REPLICATION_TOPICS[activeReplicationTopic].bulletPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <p className="rounded border border-[#1E3152] bg-[#071426]/90 px-2 py-1.5 text-[10.5px] text-amber-200">
                <strong className="font-mono text-[10px] text-[#FCD34D]">Key Insight: </strong>
                {REPLICATION_TOPICS[activeReplicationTopic].examPearl}
              </p>
            </div>
          </div>

          {/* 2. Section A Summary: Antiparallel Polarity & Terminal Chemistry */}
          <div
            data-testid="strand-polarity-section"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2"
          >
            <h3 className="text-xs font-semibold text-slate-100">
              5′ &amp; 3′ Ends &amp; Antiparallel Chemistry
            </h3>
            <div className="space-y-1.5">
              {STRAND_POLARITY_CONCEPTS.map((concept) => (
                <div
                  key={concept.label}
                  className="rounded-lg border border-[#1E3152] bg-[#071426]/90 px-2.5 py-2 text-[11px]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="font-semibold text-slate-100">{concept.label}</span>
                    <span className="font-mono text-[10px] text-[#56D9F0]">
                      {concept.chemicalGroup}
                    </span>
                  </div>
                  <p className="mt-0.5 leading-relaxed text-slate-300">{concept.explanation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Section B Summary: DNA Polymerase Directionality & Reaction */}
          <div
            data-testid="polymerase-reaction-section"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2 text-[11px] leading-relaxed"
          >
            <h3 className="text-xs font-semibold text-slate-100">
              DNA Polymerase Directionality &amp; Reaction
            </h3>

            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <div className="rounded-lg border border-emerald-500/35 bg-[#071426]/90 px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400">New DNA Synthesis</div>
                <div className="mt-0.5 font-semibold text-[#34D399]">
                  {POLYMERASE_REACTION_SPEC.synthesisDirection} ONLY
                </div>
              </div>
              <div className="rounded-lg border border-amber-400/35 bg-[#071426]/90 px-2.5 py-1.5">
                <div className="text-[9.5px] text-slate-400">Template Read</div>
                <div className="mt-0.5 font-semibold text-[#FBBF24]">
                  {POLYMERASE_REACTION_SPEC.templateReadingDirection}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#1E3152] bg-[#071426]/95 p-2.5 space-y-1 text-center">
              <div className="font-mono text-[11px] font-semibold text-[#7CE4F5]">
                {POLYMERASE_REACTION_SPEC.reactionEquation}
              </div>
              <p className="text-[10px] text-slate-400">
                Nucleophilic 3′-OH attacks α-phosphate of incoming dNTP; PPᵢ hydrolysis drives
                synthesis forward.
              </p>
            </div>

            <p className="text-slate-300">
              <strong className="text-slate-100">RNA Primer Requirement:</strong>{' '}
              {POLYMERASE_REACTION_SPEC.primerRequirement}
            </p>
          </div>

          {/* 4. Sections C, D & E: Leading vs. Lagging & Okazaki Maturation */}
          <div
            data-testid="leading-lagging-summary"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2 text-[11px] leading-relaxed"
          >
            <h3 className="text-xs font-semibold text-slate-100">
              Leading vs. Lagging Strand &amp; Okazaki Fragments
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-emerald-500/30 bg-[#071426]/90 p-2 space-y-1">
                <div className="font-mono text-[10px] font-semibold text-[#34D399]">
                  Leading Strand
                </div>
                <div className="text-slate-100 font-medium">Continuous 5′ → 3′</div>
                <p className="text-[10.5px] text-slate-300">
                  {REPLICATION_FORK_ORIENTATION.leadingDaughter.synthesisDirection}.{' '}
                  {REPLICATION_FORK_ORIENTATION.leadingDaughter.primerSummary}.
                </p>
              </div>

              <div className="rounded-lg border border-purple-400/30 bg-[#071426]/90 p-2 space-y-1">
                <div className="font-mono text-[10px] font-semibold text-purple-300">
                  Lagging Strand
                </div>
                <div className="text-slate-100 font-medium">Discontinuous 5′ → 3′</div>
                <p className="text-[10.5px] text-slate-300">
                  Okazaki fragments grow {REPLICATION_FORK_ORIENTATION.laggingDaughter.synthesisDirection}.{' '}
                  {REPLICATION_FORK_ORIENTATION.laggingDaughter.sealingEnzyme}.
                </p>
              </div>
            </div>
          </div>

          {/* 5. High-Yield MBBS Replication Notes */}
          <div
            data-testid="mbbs-replication-exam-notes"
            className="pt-3 border-t border-[#1E3152]/80 space-y-1.5"
          >
            <h3 className="text-xs font-semibold text-slate-100">Key Learning Points</h3>
            <ol className="space-y-1 list-decimal pl-4 text-[11px] leading-relaxed text-slate-300">
              {MBBS_REPLICATION_EXAM_NOTES.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ol>
          </div>
        </div>
      ) : activeView === 'groovesForms' ? (
        <div data-testid="grooves-forms-view" className="space-y-3 select-text">
          {/* SECTION 1 — GROOVE EXPLORER */}
          <div
            data-testid="groove-explorer-section"
            className="space-y-2.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">
                Section 1 · Groove Explorer
              </h3>
              <span className="font-mono text-[10px] text-[#56D9F0]">Select groove</span>
            </div>

            <GrooveExplorerDiagram
              activeGroove={activeGroove}
              onSelectGroove={setActiveGroove}
              majorPpA={modelGroovePp.majorSidePpA}
              minorPpA={modelGroovePp.minorSidePpA}
            />

            {/* Two selectable Groove topic buttons */}
            <div
              role="group"
              aria-label="Select DNA groove"
              className="grid grid-cols-2 gap-1.5 select-none"
            >
              {GROOVE_TOPIC_ORDER.map((grooveId) => {
                const spec = GROOVE_TOPICS[grooveId];
                const isSelected = activeGroove === grooveId;
                return (
                  <button
                    key={grooveId}
                    type="button"
                    data-testid={`groove-topic-btn-${grooveId}`}
                    aria-pressed={isSelected}
                    onClick={() => setActiveGroove(grooveId)}
                    className={`min-h-[44px] sm:min-h-0 rounded-md border px-2.5 py-2 sm:py-1.5 text-[11px] font-medium transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                      isSelected
                        ? 'border-[#56D9F0]/70 bg-[#56D9F0]/18 text-[#7CE4F5]'
                        : 'border-[#1E3152] bg-[#071426]/85 text-slate-300 hover:border-[#2C4773] hover:text-white'
                    }`}
                  >
                    {spec.buttonLabel}
                  </button>
                );
              })}
            </div>

            {/* Active Groove Explanation Card */}
            <div
              data-testid="groove-explanation-card"
              data-selected-groove={activeGroove}
              className="rounded-lg border border-[#253B63] bg-[#101B30]/85 p-2.5 text-[11px] leading-relaxed space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-semibold text-[#7CE4F5]">
                  {GROOVE_TOPICS[activeGroove].title}
                </h4>
                <span className="shrink-0 font-mono text-[9.5px] text-slate-400">
                  {GROOVE_TOPICS[activeGroove].badge}
                </span>
              </div>

              <div className="rounded border border-[#1E3152] bg-[#071426]/95 px-2.5 py-1.5 font-mono text-[10.5px]">
                <span className="text-[#56D9F0] font-semibold">
                  ~{GROOVE_TOPICS[activeGroove].modelPpSeparationA.toFixed(2)} Å
                </span>{' '}
                <span className="text-slate-300">
                  ({GROOVE_TOPICS[activeGroove].ppDefinitionLabel})
                </span>
              </div>

              <p className="text-slate-200">{GROOVE_TOPICS[activeGroove].widthSummary}</p>
              <p className="text-slate-300">
                <strong className="text-slate-100">Chemical readout:</strong>{' '}
                {GROOVE_TOPICS[activeGroove].chemicalAccessSummary}
              </p>
              <p className="text-slate-300">
                <strong className="text-slate-100">Protein-binding relevance:</strong>{' '}
                {GROOVE_TOPICS[activeGroove].proteinRelevance}
              </p>
              <ul className="space-y-0.5 list-disc pl-4 text-slate-300">
                {GROOVE_TOPICS[activeGroove].examples.map((ex) => (
                  <li key={ex}>{ex}</li>
                ))}
              </ul>
            </div>

            {/* C. Groove Measurement Definitions */}
            <div
              data-testid="groove-definitions-section"
              className="space-y-1.5 text-[11px] leading-relaxed"
            >
              <h4 className="text-xs font-semibold text-slate-100">
                Groove Measurement Definitions (P–P vs. Outer Width vs. Diameter)
              </h4>
              {GROOVE_MEASUREMENT_DEFINITIONS.map((def) => (
                <div
                  key={def.id}
                  className="rounded-lg border border-[#1E3152] bg-[#071426]/90 px-2.5 py-2"
                >
                  <div className="font-semibold text-slate-100">{def.title}</div>
                  <div className="font-mono text-[10px] text-[#56D9F0]">{def.valueLabel}</div>
                  <p className="mt-0.5 text-slate-300">{def.clarification}</p>
                </div>
              ))}
            </div>

            {/* D. Major-Groove Chemical Recognition Code */}
            <div
              data-testid="major-groove-code-section"
              className="space-y-2 text-[11px] leading-relaxed"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-xs font-semibold text-slate-100">
                  Major-Groove Chemical Recognition Code
                </h4>
                <span className="font-mono text-[9.5px] text-slate-400">4-position code</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                {MAJOR_GROOVE_CODE_LEGEND.map((item) => (
                  <div
                    key={item.code}
                    className="rounded border border-[#1E3152] bg-[#071426]/90 px-2 py-1"
                  >
                    <span className="font-mono font-bold text-[#56D9F0]">{item.code}</span>{' '}
                    <span className="font-medium text-slate-100">= {item.meaning}</span>
                  </div>
                ))}
              </div>

              <div className="overflow-hidden rounded-lg border border-[#1E3152] bg-[#071426]/90">
                <table className="w-full text-left text-[10.5px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E3152] bg-[#101B30]/80 font-mono text-[10px] text-slate-300">
                      <th className="px-2 py-1.5 font-semibold">Pair</th>
                      <th className="px-2 py-1.5 font-semibold text-[#56D9F0]">Code</th>
                      <th className="px-2 py-1.5 font-semibold">Major-Groove Pattern</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E3152]/70 text-slate-300">
                    {MAJOR_GROOVE_RECOGNITION_ROWS.map((row) => (
                      <tr key={row.orientation}>
                        <td className="px-2 py-1.5 font-mono font-semibold text-slate-100 whitespace-nowrap">
                          {row.orientation}
                        </td>
                        <td className="px-2 py-1.5 font-mono font-bold text-[#7CE4F5] whitespace-nowrap">
                          {row.pattern.join('·')}
                        </td>
                        <td className="px-2 py-1.5 text-slate-300">{row.annotatedPattern}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[10.5px] text-slate-400">{MAJOR_GROOVE_CODE_NOTE}</p>
            </div>
          </div>

          {/* SECTION 2 — DNA HELICAL FORMS */}
          <div
            data-testid="dna-forms-section"
            className="pt-3 border-t border-[#1E3152]/80 space-y-2.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-100">
                Section 2 · DNA Helical Forms (B / A / Z)
              </h3>
              <span className="font-mono text-[10px] text-[#56D9F0]">Select form</span>
            </div>

            <HelicalFormsDiagram activeForm={activeDnaForm} onSelectForm={setActiveDnaForm} />

            {/* Three selectable DNA form buttons */}
            <div
              role="group"
              aria-label="Select DNA helical form"
              className="grid grid-cols-3 gap-1.5 select-none"
            >
              {DNA_FORM_ORDER.map((formId) => {
                const formSpec = DNA_HELICAL_FORMS[formId];
                const isSelected = activeDnaForm === formId;
                return (
                  <button
                    key={formId}
                    type="button"
                    data-testid={`dna-form-btn-${formId}`}
                    aria-pressed={isSelected}
                    onClick={() => setActiveDnaForm(formId)}
                    className={`min-h-[44px] sm:min-h-0 rounded-md border px-2 py-2 sm:py-1.5 font-mono text-[11px] font-semibold transition-colors select-none focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                      isSelected
                        ? 'border-[#56D9F0]/70 bg-[#56D9F0]/18 text-[#7CE4F5]'
                        : 'border-[#1E3152] bg-[#071426]/85 text-slate-300 hover:border-[#2C4773] hover:text-white'
                    }`}
                  >
                    {formSpec.label}
                  </button>
                );
              })}
            </div>

            {/* Active Helical Form Parameter Card */}
            <div
              data-testid="dna-form-detail-card"
              data-selected-form={activeDnaForm}
              className="rounded-lg border border-[#253B63] bg-[#101B30]/85 p-2.5 text-[11px] leading-relaxed space-y-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-semibold text-[#7CE4F5]">
                  {DNA_HELICAL_FORMS[activeDnaForm].label} ·{' '}
                  {DNA_HELICAL_FORMS[activeDnaForm].generalAppearance}
                </h4>
                <span
                  className={`shrink-0 font-mono text-[10px] font-semibold ${
                    activeDnaForm === 'Z' ? 'text-[#FDA4AF]' : 'text-[#34D399]'
                  }`}
                >
                  {DNA_HELICAL_FORMS[activeDnaForm].handedness}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] tabular-nums">
                <div className="rounded border border-[#1E3152] bg-[#071426]/90 px-2 py-1">
                  <div className="text-[9px] text-slate-400">bp / turn</div>
                  <div className="font-semibold text-slate-100">
                    {DNA_HELICAL_FORMS[activeDnaForm].bpPerTurn}
                  </div>
                </div>
                <div className="rounded border border-[#1E3152] bg-[#071426]/90 px-2 py-1">
                  <div className="text-[9px] text-slate-400">Rise / bp</div>
                  <div className="font-semibold text-slate-100">
                    {DNA_HELICAL_FORMS[activeDnaForm].risePerBp}
                  </div>
                </div>
                <div className="rounded border border-[#1E3152] bg-[#071426]/90 px-2 py-1">
                  <div className="text-[9px] text-slate-400">Pitch</div>
                  <div className="font-semibold text-slate-100">
                    {DNA_HELICAL_FORMS[activeDnaForm].helicalPitch}
                  </div>
                </div>
              </div>

              <div className="space-y-1 text-slate-300">
                <p>
                  <strong className="text-slate-100">Backbone:</strong>{' '}
                  {DNA_HELICAL_FORMS[activeDnaForm].backboneAppearance} ·{' '}
                  {DNA_HELICAL_FORMS[activeDnaForm].grooveCharacter}.
                </p>
                <p>
                  <strong className="text-slate-100">Biological context:</strong>{' '}
                  {DNA_HELICAL_FORMS[activeDnaForm].biologicalContext}
                </p>
              </div>
            </div>

            {/* Canonical B / A / Z Comparison Table */}
            <div className="overflow-hidden rounded-lg border border-[#1E3152] bg-[#071426]/90">
              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="border-b border-[#1E3152] bg-[#101B30]/80 font-mono text-[9.5px] text-slate-300">
                    <th className="px-2 py-1.5 font-semibold">Feature (approx.)</th>
                    <th className="px-1.5 py-1.5 font-semibold text-[#56D9F0]">B-DNA</th>
                    <th className="px-1.5 py-1.5 font-semibold text-[#FCD34D]">A-DNA</th>
                    <th className="px-1.5 py-1.5 font-semibold text-[#FDA4AF]">Z-DNA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3152]/70 text-slate-300">
                  <tr>
                    <td className="px-2 py-1 font-medium text-slate-200">Handedness</td>
                    <td className="px-1.5 py-1">Right-handed</td>
                    <td className="px-1.5 py-1">Right-handed</td>
                    <td className="px-1.5 py-1 text-[#FDA4AF]">Left-handed</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1 font-medium text-slate-200">bp / turn</td>
                    <td className="px-1.5 py-1 font-mono">~10.5</td>
                    <td className="px-1.5 py-1 font-mono">~11</td>
                    <td className="px-1.5 py-1 font-mono">~12</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1 font-medium text-slate-200">Rise / bp</td>
                    <td className="px-1.5 py-1 font-mono">~3.4 Å</td>
                    <td className="px-1.5 py-1 font-mono">~2.6 Å</td>
                    <td className="px-1.5 py-1 font-mono">~3.7 Å</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1 font-medium text-slate-200">Pitch</td>
                    <td className="px-1.5 py-1 font-mono">~35.7 Å</td>
                    <td className="px-1.5 py-1 font-mono">~28 Å</td>
                    <td className="px-1.5 py-1 font-mono">~44 Å</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1 font-medium text-slate-200">Appearance</td>
                    <td className="px-1.5 py-1">Classical helix</td>
                    <td className="px-1.5 py-1">Shorter &amp; wider</td>
                    <td className="px-1.5 py-1">Slimmer zigzag</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1 font-medium text-slate-200">Backbone</td>
                    <td className="px-1.5 py-1">Smooth</td>
                    <td className="px-1.5 py-1">Smooth</td>
                    <td className="px-1.5 py-1">Zigzag P</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-[10.5px] leading-relaxed text-slate-300">
              {DNA_FORMS_DYNAMIC_CONTEXT}
            </p>
          </div>

          {/* 6. MBBS Examination Notes */}
          <div
            data-testid="mbbs-grooves-forms-exam-notes"
            className="pt-3 border-t border-[#1E3152]/80 space-y-1.5"
          >
            <h3 className="text-xs font-semibold text-slate-100">Key Learning Points</h3>
            <ol className="space-y-1 list-decimal pl-4 text-[11px] leading-relaxed text-slate-300">
              {MBBS_GROOVE_FORMS_NOTES.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <QuizAssessmentPanel
          attemptState={quizAttempt}
          onChangeAttemptState={setQuizAttempt}
          onNavigateExplorerTab={(tab) => setActiveView(tab)}
        />
      )}
      </div>
    </section>
  );
}
