import { useEffect, useRef, useState } from 'react';
import type { GeneLocus, PhosphodiesterLinkageSpec } from '../dna/chemistry';
import {
  DnaHelixScene,
  type CameraPresetId,
  type HoverPayload,
  type LayerVisibility,
  type PolarityLabelId,
  type PolarityLabelState,
} from '../dna/DnaHelixScene';

interface HelixViewportProps {
  locus: GeneLocus;
  selectedBpIndex: number;
  onSelectBasePair: (index: number) => void;
  onHoverComponent: (hover: HoverPayload | null) => void;
  onSelectPhosphodiester: (spec: PhosphodiesterLinkageSpec | null) => void;
  selectedPhosphodiesterId?: string | null;
  isPlaying: boolean;
  speedMultiplier: number;
  explodeFactor: number;
  layers: LayerVisibility;
  cameraPreset: CameraPresetId;
  cameraTrigger: number;
  dismissHoverTrigger?: number;
  dismissPhosphodiesterTrigger?: number;
}

const POLARITY_LABEL_SPECS: Array<{
  id: PolarityLabelId;
  strand: 'A' | 'B';
  end: '5' | '3';
  ariaLabel: string;
  strokeHex: string;
  badgeClass: string;
}> = [
  {
    id: 'A-3',
    strand: 'A',
    end: '3',
    ariaLabel: 'Gold strand A 3-prime direction',
    strokeHex: '#E2A83E',
    badgeClass: 'border-[#E2A83E]/55 text-[#FCD34D]',
  },
  {
    id: 'A-5',
    strand: 'A',
    end: '5',
    ariaLabel: 'Gold strand A 5-prime direction',
    strokeHex: '#E2A83E',
    badgeClass: 'border-[#E2A83E]/55 text-[#FCD34D]',
  },
  {
    id: 'B-5',
    strand: 'B',
    end: '5',
    ariaLabel: 'Coral strand B 5-prime direction',
    strokeHex: '#E05A6D',
    badgeClass: 'border-[#E05A6D]/55 text-[#FDA4AF]',
  },
  {
    id: 'B-3',
    strand: 'B',
    end: '3',
    ariaLabel: 'Coral strand B 3-prime direction',
    strokeHex: '#E05A6D',
    badgeClass: 'border-[#E05A6D]/55 text-[#FDA4AF]',
  },
];

export function HelixViewport({
  locus,
  selectedBpIndex,
  onSelectBasePair,
  onHoverComponent,
  onSelectPhosphodiester,
  selectedPhosphodiesterId = null,
  isPlaying,
  speedMultiplier,
  explodeFactor,
  layers,
  cameraPreset,
  cameraTrigger,
  dismissHoverTrigger = 0,
  dismissPhosphodiesterTrigger = 0,
}: HelixViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DnaHelixScene | null>(null);
  const onSelectRef = useRef(onSelectBasePair);
  onSelectRef.current = onSelectBasePair;
  const onHoverRef = useRef(onHoverComponent);
  onHoverRef.current = onHoverComponent;
  const onSelectPdeRef = useRef(onSelectPhosphodiester);
  onSelectPdeRef.current = onSelectPhosphodiester;

  const svgGroupRefs = useRef<Record<string, SVGGElement | null>>({});
  const lineRefs = useRef<Record<string, SVGLineElement | null>>({});
  const dotRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const badgeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const arrowRefs = useRef<Record<string, SVGSVGElement | null>>({});

  const [contextLost, setContextLost] = useState(false);

  // Mount WebGLRenderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const updatePolarityDom = (labels: PolarityLabelState[]) => {
      for (const item of labels) {
        const g = svgGroupRefs.current[item.id];
        const line = lineRefs.current[item.id];
        const dot = dotRefs.current[item.id];
        const badge = badgeRefs.current[item.id];
        const arrow = arrowRefs.current[item.id];

        if (!badge) continue;
        if (!item.visible) {
          badge.style.display = 'none';
          badge.setAttribute('data-visible', 'false');
          if (g) g.style.display = 'none';
          continue;
        }

        const ax = item.anchorX.toFixed(1);
        const ay = item.anchorY.toFixed(1);
        const bx = item.badgeX.toFixed(1);
        const by = item.badgeY.toFixed(1);
        const op = item.depthOpacity.toFixed(2);

        if (g) {
          g.style.display = '';
          g.style.opacity = Math.max(0.45, item.depthOpacity - 0.16).toFixed(2);
        }
        if (line) {
          line.setAttribute('x1', ax);
          line.setAttribute('y1', ay);
          line.setAttribute('x2', bx);
          line.setAttribute('y2', by);
        }
        if (dot) {
          dot.setAttribute('cx', ax);
          dot.setAttribute('cy', ay);
        }

        badge.style.display = 'flex';
        badge.setAttribute('data-visible', 'true');
        badge.style.opacity = op;
        badge.style.transform = `translate3d(${bx}px, ${by}px, 0) translate(-50%, -50%)`;
        if (arrow) {
          arrow.style.transform = `rotate(${item.arrowDeg.toFixed(1)}deg)`;
        }
      }
    };

    const controller = new DnaHelixScene({
      container,
      initialLocus: locus,
      onSelectBasePair: (idx) => onSelectRef.current(idx),
      onHoverComponent: (hover) => onHoverRef.current(hover),
      onSelectPhosphodiester: (spec) => onSelectPdeRef.current(spec),
      onPolarityUpdate: updatePolarityDom,
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    sceneRef.current = controller;

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
    // Intentionally mount once so HUD state updates never recreate WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setLocus(locus);
  }, [locus]);

  useEffect(() => {
    sceneRef.current?.setSelectedBasePair(selectedBpIndex);
  }, [selectedBpIndex]);

  useEffect(() => {
    sceneRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    sceneRef.current?.setSpeedMultiplier(speedMultiplier);
  }, [speedMultiplier]);

  useEffect(() => {
    sceneRef.current?.setExplodeFactor(explodeFactor);
  }, [explodeFactor]);

  useEffect(() => {
    sceneRef.current?.setLayerVisibility(layers);
  }, [layers]);

  useEffect(() => {
    if (cameraTrigger > 0) {
      sceneRef.current?.setCameraPreset(cameraPreset);
    }
  }, [cameraPreset, cameraTrigger]);

  useEffect(() => {
    if (dismissHoverTrigger > 0) {
      sceneRef.current?.clearActiveHover();
    }
  }, [dismissHoverTrigger]);

  useEffect(() => {
    if (dismissPhosphodiesterTrigger > 0) {
      sceneRef.current?.clearSelectedPhosphodiester();
    }
  }, [dismissPhosphodiesterTrigger]);

  return (
    <div className="relative w-full h-full touch-none select-none">
      <div
        ref={mountRef}
        data-testid="dna-canvas-container"
        data-locus={locus.id}
        data-selected-bp={selectedBpIndex + 1}
        data-selected-phosphodiester={selectedPhosphodiesterId ?? 'none'}
        data-playing={isPlaying ? 'true' : 'false'}
        data-explode={explodeFactor.toFixed(2)}
        className="w-full h-full touch-none select-none"
        aria-label="Interactive 3D B-DNA double helix viewport"
      />

      {/* 5' / 3' Antiparallel Strand Polarity Direction Overlay */}
      <div
        className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
        aria-label="DNA strand polarity indicators"
      >
        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {POLARITY_LABEL_SPECS.map((spec) => (
            <g
              key={spec.id}
              ref={(el) => {
                svgGroupRefs.current[spec.id] = el;
              }}
              style={{ display: 'none' }}
            >
              <line
                ref={(el) => {
                  lineRefs.current[spec.id] = el;
                }}
                stroke={spec.strokeHex}
                strokeWidth="1.15"
                strokeOpacity="0.62"
                strokeLinecap="round"
              />
              <circle
                ref={(el) => {
                  dotRefs.current[spec.id] = el;
                }}
                r="2.4"
                fill={spec.strokeHex}
                fillOpacity="0.92"
              />
            </g>
          ))}
        </svg>

        {POLARITY_LABEL_SPECS.map((spec) => (
          <div
            key={spec.id}
            ref={(el) => {
              badgeRefs.current[spec.id] = el;
            }}
            data-testid={`polarity-label-${spec.id}`}
            data-strand={spec.strand}
            data-end={spec.end}
            data-visible="false"
            aria-label={spec.ariaLabel}
            style={{ display: 'none', left: 0, top: 0 }}
            className={`absolute items-center gap-1 rounded-md border bg-[#071426]/90 px-2 py-1 font-mono text-[12px] font-semibold leading-none tracking-tight shadow-[0_2px_10px_rgba(3,10,22,0.65)] ${spec.badgeClass}`}
          >
            <span>{spec.end}′</span>
            <svg
              ref={(el) => {
                arrowRefs.current[spec.id] = el;
              }}
              viewBox="0 0 12 12"
              fill="none"
              className="h-3 w-3 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M2 6h7.2M6.4 3l3 3-3 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}
      </div>

      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-[#070D1B]/95 p-6 text-center"
        >
          <div className="max-w-md border border-[#213559] bg-[#101B30] p-6 rounded-xl">
            <h2 className="text-lg font-semibold text-slate-100">WebGL Context Suspended</h2>
            <p className="mt-2 text-sm text-slate-400">
              Graphics context was interrupted. Reload the page or restore hardware acceleration to
              resume the 3D B-DNA visualization.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
