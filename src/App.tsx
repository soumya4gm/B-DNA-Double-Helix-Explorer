import { useCallback, useEffect, useState } from 'react';
import { ComponentTooltip } from './components/ComponentTooltip';
import { ControlDock } from './components/ControlDock';
import { HelixViewport } from './components/HelixViewport';
import { MbbsInspectorDrawer } from './components/MbbsInspectorDrawer';
import { PhosphodiesterPanel } from './components/PhosphodiesterPanel';
import { TopSpecHeader } from './components/TopSpecHeader';
import {
  HUMAN_GENE_LOCI,
  type GeneLocus,
  type PhosphodiesterLinkageSpec,
} from './dna/chemistry';
import type {
  CameraPresetId,
  HoverPayload,
  LayerVisibility,
} from './dna/DnaHelixScene';
import {
  isTextOrSliderTarget,
  resolveExplorerViewOnOpen,
  shouldHandleGlobalSpaceShortcut,
  type ExplorerViewId,
} from './dna/keyboardAccessibility';
import {
  createInitialQuizAttemptState,
  type QuizAttemptState,
} from './dna/quizAssessment';

const DEFAULT_LAYERS: LayerVisibility = {
  ribbons: true,
  backboneAtoms: true,
  sugars: true,
  bases: true,
  hydrogenBonds: true,
  hydrationShell: true,
};

export default function App() {
  const [locus, setLocus] = useState<GeneLocus>(HUMAN_GENE_LOCI[0]);
  const [selectedBpIndex, setSelectedBpIndex] = useState<number>(6);
  const [hoverPayload, setHoverPayload] = useState<HoverPayload | null>(null);
  const [selectedPhosphodiester, setSelectedPhosphodiester] =
    useState<PhosphodiesterLinkageSpec | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [activeInspectorView, setActiveInspectorView] = useState<ExplorerViewId>('basePair');
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYERS);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('full');
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [dismissHoverTrigger, setDismissHoverTrigger] = useState<number>(0);
  const [dismissPhosphodiesterTrigger, setDismissPhosphodiesterTrigger] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 640;
    }
    return false;
  });
  const [quizAttempt, setQuizAttempt] = useState<QuizAttemptState>(() =>
    createInitialQuizAttemptState(),
  );

  const handleOpenInspector = useCallback((bpIndex?: number, requestedView?: ExplorerViewId) => {
    const openedForBasePair = typeof bpIndex === 'number';
    if (openedForBasePair) {
      setSelectedBpIndex(bpIndex);
    }
    setActiveInspectorView((prev) =>
      resolveExplorerViewOnOpen({
        currentView: prev,
        requestedView,
        openedForBasePair,
      }),
    );
    setInspectorOpen(true);
    setSelectedPhosphodiester(null);
    setDismissPhosphodiesterTrigger((n) => n + 1);
    setHoverPayload(null);
    setDismissHoverTrigger((n) => n + 1);
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setDockCollapsed(true);
    }
  }, []);

  const handleToggleInspector = useCallback(() => {
    if (inspectorOpen) {
      setInspectorOpen(false);
    } else {
      handleOpenInspector();
    }
  }, [handleOpenInspector, inspectorOpen]);

  const handleInspectBasePair = useCallback(
    (bpIndex: number) => {
      handleOpenInspector(bpIndex, 'basePair');
    },
    [handleOpenInspector],
  );

  const handleSelectPhosphodiester = useCallback(
    (spec: PhosphodiesterLinkageSpec | null) => {
      setSelectedPhosphodiester(spec);
      if (spec) {
        setInspectorOpen(false);
        if (typeof window !== 'undefined' && window.innerWidth < 640) {
          setDockCollapsed(true);
        }
      }
    },
    [],
  );

  const handleHoverComponent = useCallback(
    (hover: HoverPayload | null) => {
      if (
        hover?.pinned &&
        inspectorOpen &&
        typeof window !== 'undefined' &&
        window.innerWidth < 640
      ) {
        setHoverPayload(null);
        return;
      }
      setHoverPayload(hover);
    },
    [inspectorOpen],
  );

  const handleDismissPhosphodiester = useCallback(() => {
    setSelectedPhosphodiester(null);
    setDismissPhosphodiesterTrigger((n) => n + 1);
  }, []);

  const handleDismissHover = useCallback(() => {
    setHoverPayload(null);
    setDismissHoverTrigger((n) => n + 1);
    setSelectedPhosphodiester(null);
    setDismissPhosphodiesterTrigger((n) => n + 1);
    setInspectorOpen(false);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayers((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === 'backboneAtoms' && !next.backboneAtoms) {
        setSelectedPhosphodiester(null);
        setDismissPhosphodiesterTrigger((n) => n + 1);
      }
      return next;
    });
  }, []);

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleResetAll = useCallback(() => {
    setLayers(DEFAULT_LAYERS);
    setExplodeFactor(0);
    setSpeedMultiplier(1.0);
    setIsPlaying(true);
    setCameraPreset('full');
    setCameraTrigger((n) => n + 1);
    setSelectedPhosphodiester(null);
    setDismissPhosphodiesterTrigger((n) => n + 1);
    setInspectorOpen(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;

      if (e.key === 'Escape') {
        handleDismissHover();
        return;
      }

      if (e.code === 'Space') {
        if (!shouldHandleGlobalSpaceShortcut(target)) {
          return;
        }
        e.preventDefault();
        setIsPlaying((p) => !p);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || isTextOrSliderTarget(target)) {
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetAll();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedBpIndex((i) => Math.min(locus.sequence5to3.length - 1, i + 1));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedBpIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDismissHover, handleResetAll, locus.sequence5to3.length]);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#071426] text-slate-100">
      <TopSpecHeader
        locus={locus}
        selectedBpIndex={selectedBpIndex}
        inspectorOpen={inspectorOpen}
        overlayOpen={inspectorOpen || Boolean(selectedPhosphodiester)}
        onToggleInspector={handleToggleInspector}
      />

      <HelixViewport
        locus={locus}
        selectedBpIndex={selectedBpIndex}
        onSelectBasePair={setSelectedBpIndex}
        onHoverComponent={handleHoverComponent}
        onSelectPhosphodiester={handleSelectPhosphodiester}
        selectedPhosphodiesterId={selectedPhosphodiester?.id ?? null}
        isPlaying={isPlaying}
        speedMultiplier={speedMultiplier}
        explodeFactor={explodeFactor}
        layers={layers}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        dismissHoverTrigger={dismissHoverTrigger}
        dismissPhosphodiesterTrigger={dismissPhosphodiesterTrigger}
      />

      <ComponentTooltip
        hover={hoverPayload}
        onDismiss={handleDismissHover}
        onInspectBasePair={handleInspectBasePair}
      />

      {!selectedPhosphodiester && (
        <MbbsInspectorDrawer
          open={inspectorOpen}
          activeView={activeInspectorView}
          onChangeView={setActiveInspectorView}
          locus={locus}
          selectedBpIndex={selectedBpIndex}
          onSelectBpIndex={setSelectedBpIndex}
          onInspectPhosphodiester={handleSelectPhosphodiester}
          onClose={() => setInspectorOpen(false)}
          dockCollapsed={dockCollapsed}
          quizAttempt={quizAttempt}
          onChangeQuizAttempt={setQuizAttempt}
        />
      )}

      <PhosphodiesterPanel
        linkage={selectedPhosphodiester}
        onClose={handleDismissPhosphodiester}
        dockCollapsed={dockCollapsed}
      />

      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        explodeFactor={explodeFactor}
        onChangeExplode={setExplodeFactor}
        locus={locus}
        onSelectLocus={(next) => {
          setLocus(next);
          setSelectedBpIndex(0);
          setSelectedPhosphodiester(null);
        }}
        selectedBpIndex={selectedBpIndex}
        onSelectBpIndex={setSelectedBpIndex}
        cameraPreset={cameraPreset}
        onSelectCameraPreset={handleSelectCameraPreset}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        speedMultiplier={speedMultiplier}
        onChangeSpeed={setSpeedMultiplier}
        onResetAll={handleResetAll}
        inspectorOpen={inspectorOpen}
        onToggleInspector={handleToggleInspector}
        onInspectBasePair={handleInspectBasePair}
      />

      <footer
        data-testid="educational-disclaimer"
        className="pointer-events-none fixed bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-[#071426] via-[#071426]/92 to-transparent px-4 pt-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] text-center text-[10px] sm:text-[11px] leading-snug text-slate-300/95"
      >
        Disclaimer: For educational purposes only — idealized molecular model, not intended for clinical or diagnostic use.
      </footer>
    </main>
  );
}
