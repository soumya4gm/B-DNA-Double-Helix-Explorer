import { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Dna,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  COMPLEMENTARY_BASE,
  HUMAN_GENE_LOCI,
  type GeneLocus,
} from '../dna/chemistry';
import type { CameraPresetId, LayerVisibility } from '../dna/DnaHelixScene';
import { getNextTabIndex, type DockTabId } from '../dna/keyboardAccessibility';
import { formatInspectBasePairLabel, getInspectToggleLabel } from '../dna/uiRefinement';

type DockTab = DockTabId;

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  layers: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  explodeFactor: number;
  onChangeExplode: (value: number) => void;
  locus: GeneLocus;
  onSelectLocus: (locus: GeneLocus) => void;
  selectedBpIndex: number;
  onSelectBpIndex: (index: number) => void;
  cameraPreset: CameraPresetId;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  speedMultiplier: number;
  onChangeSpeed: (speed: number) => void;
  onResetAll: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onInspectBasePair: (bpIndex: number) => void;
}

const LAYER_ITEMS: Array<{ key: keyof LayerVisibility; label: string }> = [
  { key: 'ribbons', label: 'Backbone Ribbons' },
  { key: 'backboneAtoms', label: 'Phosphates & Bonds' },
  { key: 'sugars', label: 'Deoxyribose Sugars' },
  { key: 'bases', label: 'Base Rings' },
  { key: 'hydrogenBonds', label: 'Hydrogen Bonds' },
  { key: 'hydrationShell', label: 'Hydration Shell' },
];

const CAMERA_PRESETS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'full', label: 'Full Helix' },
  { id: 'majorGroove', label: 'Major Groove' },
  { id: 'crossSection', label: 'Axial Cross-Section' },
  { id: 'backbone', label: 'Sugar-Phosphate' },
];

const SPEED_OPTIONS = [0.5, 1.0, 1.5, 2.5];

export function ControlDock({
  collapsed,
  onToggleCollapse,
  layers,
  onToggleLayer,
  explodeFactor,
  onChangeExplode,
  locus,
  onSelectLocus,
  selectedBpIndex,
  onSelectBpIndex,
  cameraPreset,
  onSelectCameraPreset,
  isPlaying,
  onTogglePlay,
  speedMultiplier,
  onChangeSpeed,
  onResetAll,
  inspectorOpen,
  onToggleInspector,
  onInspectBasePair,
}: ControlDockProps) {
  const [activeTab, setActiveTab] = useState<DockTab>('layers');
  const tabRefs = useRef<Partial<Record<DockTab, HTMLButtonElement | null>>>({});

  const dockTabs = [
    { id: 'layers' as const, label: 'Layers', Icon: Layers },
    { id: 'sequence' as const, label: 'Sequence', Icon: Dna },
    { id: 'camera' as const, label: 'Camera', Icon: Camera },
    { id: 'motion' as const, label: 'Motion', Icon: isPlaying ? Play : Pause },
  ];

  const mobileMaxHeight = inspectorOpen
    ? 'max-h-[20dvh] overflow-y-auto sm:max-h-none sm:overflow-visible'
    : 'max-h-[36dvh] overflow-y-auto sm:max-h-none sm:overflow-visible';

  return (
    <aside
      aria-label="Helix controls"
      className="fixed bottom-10 pb-[env(safe-area-inset-bottom)] sm:pb-0 sm:bottom-5 left-1/2 z-20 w-[min(750px,94vw)] sm:w-[min(750px,92vw)] -translate-x-1/2 lg:left-auto lg:right-6 lg:bottom-8 lg:translate-x-0 lg:w-[356px] flex flex-col items-center"
    >
      {/* Collapse / Expand toggle + quick mobile Pause/Resume & Inspect Base Pair */}
      <div className="mb-1 lg:mb-0 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-controls="helix-control-drawer"
          className={`inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 border border-[#253B63]/90 sm:border-[#1E3152]/75 bg-[#071426]/94 sm:bg-[#0B1426]/82 px-3 py-2 sm:py-1 text-[11px] font-medium text-slate-200 hover:text-white shadow-md sm:shadow-none transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
            collapsed
              ? 'rounded-lg sm:rounded-b-none sm:border-b-0 lg:rounded-lg lg:border-b'
              : 'rounded-t-lg border-b-0'
          }`}
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {collapsed && (
          <button
            type="button"
            onClick={onTogglePlay}
            className="sm:hidden inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#253B63]/90 bg-[#071426]/94 px-3 py-2 text-[11px] font-medium text-slate-200 hover:text-white shadow-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[#56D9F0]" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[#56D9F0]" aria-hidden="true" />
                <span>Resume</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          data-testid="mobile-inspect-bp-button"
          aria-expanded={inspectorOpen}
          aria-label={
            inspectorOpen
              ? 'Close DNA Learning Explorer'
              : formatInspectBasePairLabel(selectedBpIndex + 1)
          }
          onClick={onToggleInspector}
          className={`sm:hidden inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 py-2 text-[11px] font-medium shadow-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
            inspectorOpen
              ? 'border-[#56D9F0]/65 bg-[#071426]/95 text-[#7CE4F5]'
              : 'border-[#253B63]/90 bg-[#071426]/94 text-[#7CE4F5] hover:text-white'
          }`}
        >
          <span>{getInspectToggleLabel({ inspectorOpen })}</span>
        </button>
      </div>

      {/* Main Dock Panel (compact translucent midnight navy, no backdrop-filter over WebGL) */}
      <div
        id="helix-control-drawer"
        aria-hidden={collapsed}
        inert={collapsed || undefined}
        className={`w-full rounded-xl border border-[#253B63]/90 sm:border-[#1E3152]/75 bg-[#071426]/94 sm:bg-[#0B1426]/76 shadow-lg transition-all duration-200 ease-out origin-bottom ${
          collapsed
            ? 'pointer-events-none translate-y-6 opacity-0 h-0 overflow-hidden border-0'
            : `translate-y-0 opacity-100 p-2 sm:p-2.5 ${mobileMaxHeight}`
        }`}
      >
        {/* Top Row: Tabs + Quick Play/Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 sm:pb-2 border-b border-[#1E3152]/70">
          <div role="tablist" aria-label="Control categories" className="flex items-center gap-1 lg:w-full lg:justify-between">
            {dockTabs.map(({ id, label, Icon }, idx) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  ref={(el) => {
                    tabRefs.current[id] = el;
                  }}
                  id={`dock-tab-${id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`dock-panel-${id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(id)}
                  onKeyDown={(e) => {
                    const nextIdx = getNextTabIndex(idx, e.key, dockTabs.length);
                    if (nextIdx === null) return;
                    e.preventDefault();
                    const nextTab = dockTabs[nextIdx];
                    setActiveTab(nextTab.id);
                    tabRefs.current[nextTab.id]?.focus();
                  }}
                  className={`inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 sm:gap-1.5 lg:gap-1 rounded-lg px-2.5 py-2 sm:px-3 sm:py-1.5 lg:px-2 lg:py-1 text-[11px] sm:text-xs lg:text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                    selected
                      ? 'bg-[#56D9F0]/14 text-[#7CE4F5] border border-[#56D9F0]/40'
                      : 'text-slate-300 sm:text-slate-400 hover:text-slate-100 border border-transparent hover:bg-[#172642]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 lg:w-full lg:grid lg:grid-cols-2 shrink-0">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center lg:justify-center gap-1.5 rounded-lg border border-[#24395E] bg-[#0B1426] px-3 py-2 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 hover:bg-[#162542] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#56D9F0]" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[#56D9F0]" aria-hidden="true" />
                  <span>Resume</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center lg:justify-center gap-1.5 rounded-lg border border-[#24395E] bg-[#0B1426] px-3 py-2 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-300 hover:text-white hover:bg-[#162542] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Active Tab Content */}
        <div
          role="tabpanel"
          id={`dock-panel-${activeTab}`}
          aria-labelledby={`dock-tab-${activeTab}`}
          className="pt-2 sm:pt-2.5"
        >
          {activeTab === 'layers' && (
            <div className="flex flex-col gap-2 sm:gap-2.5">
              <div className="flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-stretch gap-1.5 sm:gap-4 lg:gap-1.5">
                <label
                  htmlFor="explode-layers-slider"
                  className="text-xs font-medium text-slate-300 whitespace-nowrap shrink-0 flex items-center justify-between sm:justify-start lg:justify-between gap-2"
                >
                  <span>Radial Layer Separation</span>
                  <span className="font-mono tabular-nums text-[#56D9F0]">
                    {Math.round(explodeFactor * 100)}%
                  </span>
                </label>
                <input
                  id="explode-layers-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(explodeFactor * 100)}
                  onChange={(e) => onChangeExplode(Number(e.target.value) / 100)}
                  className="precision-slider w-full"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:grid lg:grid-cols-2 items-center gap-1.5">
                {LAYER_ITEMS.map((item) => {
                  const active = layers[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onToggleLayer(item.key)}
                      className={`min-h-[44px] sm:min-h-0 rounded-lg px-2.5 py-2 sm:px-2 sm:py-1 lg:px-2 lg:py-1.5 text-[11px] sm:text-xs lg:text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                        active
                          ? 'bg-[#192A4A] text-slate-100 border-[#314D7D]'
                          : 'bg-[#091020]/70 text-slate-400 sm:text-slate-500 border-[#1A2B4A] hover:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'sequence' && (
            <div className="flex flex-col gap-2.5 sm:gap-3">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:grid lg:grid-cols-2 items-center gap-1.5">
                {HUMAN_GENE_LOCI.map((item) => {
                  const active = locus.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectLocus(item)}
                      className={`min-h-[44px] sm:min-h-0 rounded-lg px-2.5 py-2 sm:px-3 sm:py-1.5 lg:px-2 lg:py-1.5 text-[11px] sm:text-xs lg:text-[11px] font-medium transition-colors truncate sm:whitespace-nowrap lg:truncate shrink-0 border focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                        active
                          ? 'bg-[#56D9F0]/14 text-[#7CE4F5] border-[#56D9F0]/40'
                          : 'bg-[#0B1426]/80 text-slate-300 sm:text-slate-400 border-[#1E3152] hover:text-slate-200'
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>

              {/* Interactive 5'->3' Base-Pair Sequence Ladder */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                <span className="text-[11px] font-mono text-[#56D9F0] pr-1 whitespace-nowrap shrink-0">
                  5′
                </span>
                {locus.sequence5to3.map((base, idx) => {
                  const comp = COMPLEMENTARY_BASE[base];
                  const selected = selectedBpIndex === idx;
                  return (
                    <button
                      key={`${locus.id}-${idx}`}
                      type="button"
                      onClick={() => onSelectBpIndex(idx)}
                      aria-label={`${formatInspectBasePairLabel(idx + 1)}: ${base} paired with ${comp}`}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center rounded-md px-1.5 py-1.5 sm:py-1 min-w-[44px] min-h-[44px] sm:min-w-[28px] sm:min-h-0 font-mono text-[11px] leading-tight transition-colors shrink-0 border focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                        selected
                          ? 'bg-[#56D9F0]/20 border-[#56D9F0] text-white'
                          : 'bg-[#0B1426]/80 border-[#1E3152] text-slate-300 sm:text-slate-400 hover:text-slate-100 hover:border-[#2C4570]'
                      }`}
                    >
                      <span>{base}</span>
                      <span className="text-[9px] text-slate-400 sm:text-slate-500">{comp}</span>
                    </button>
                  );
                })}
                <span className="text-[11px] font-mono text-[#56D9F0] pl-1 whitespace-nowrap shrink-0">
                  3′
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                <span className="truncate text-slate-300 sm:text-slate-400">{locus.description}</span>
                <button
                  type="button"
                  data-testid="sequence-inspect-bp-button"
                  onClick={() =>
                    inspectorOpen ? onToggleInspector() : onInspectBasePair(selectedBpIndex)
                  }
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center rounded-md border border-[#56D9F0]/45 bg-[#56D9F0]/12 px-3 py-2 sm:px-2 sm:py-1 text-[11px] font-medium text-[#7CE4F5] hover:bg-[#56D9F0]/20 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#56D9F0]"
                >
                  {getInspectToggleLabel({ inspectorOpen, bpNumber: selectedBpIndex + 1 })}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'camera' && (
            <div className="flex flex-col sm:flex-row lg:flex-col sm:flex-wrap sm:items-center lg:items-stretch justify-between gap-2.5 sm:gap-3 lg:gap-2">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:grid lg:grid-cols-2 items-center gap-1.5">
                {CAMERA_PRESETS.map((preset) => {
                  const active = cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectCameraPreset(preset.id)}
                      className={`min-h-[44px] sm:min-h-0 rounded-lg px-2.5 py-2 sm:px-3 sm:py-1.5 lg:px-2 lg:py-1.5 text-[11px] sm:text-xs lg:text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                        active
                          ? 'bg-[#56D9F0]/14 text-[#7CE4F5] border-[#56D9F0]/40'
                          : 'bg-[#0B1426]/80 text-slate-300 border-[#1E3152] hover:bg-[#162542]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] sm:text-xs lg:text-[11px] text-slate-400">
                <span className="sm:hidden">Drag to orbit · Pinch to zoom · Tap any atom or bond</span>
                <span className="hidden sm:inline">Drag to orbit · Scroll to zoom · Click any base pair</span>
              </span>
            </div>
          )}

          {activeTab === 'motion' && (
            <div className="flex flex-col sm:flex-row lg:flex-col sm:flex-wrap sm:items-center lg:items-stretch justify-between gap-2.5 sm:gap-3 lg:gap-2">
              <div className="flex flex-wrap items-center justify-between sm:justify-start lg:justify-between gap-2">
                <span className="text-xs lg:text-[11px] font-medium text-slate-300 whitespace-nowrap shrink-0">
                  Helical Rotation Speed
                </span>
                <div className="flex items-center gap-1">
                  {SPEED_OPTIONS.map((spd) => {
                    const active = speedMultiplier === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeSpeed(spd)}
                        className={`min-h-[44px] sm:min-h-0 rounded-lg px-2.5 py-2 sm:px-3 sm:py-1.5 lg:px-2 lg:py-1 font-mono text-xs lg:text-[11px] tabular-nums transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#56D9F0] ${
                          active
                            ? 'bg-[#56D9F0]/14 text-[#7CE4F5] border-[#56D9F0]/40'
                            : 'bg-[#0B1426]/80 text-slate-300 border-[#1E3152] hover:bg-[#162542]'
                        }`}
                      >
                        {spd}×
                      </button>
                    );
                  })}
                </div>
              </div>
              <span className="hidden sm:inline text-xs lg:text-[11px] text-slate-400">
                Shortcuts: Space play/pause · H hide controls · R reset
              </span>
              <span className="sm:hidden text-[11px] text-slate-400">
                Tap any nucleotide component to inspect its stereochemistry
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
