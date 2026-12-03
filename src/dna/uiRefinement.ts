export interface ExplorerModuleSummary {
  id: 'basePair' | 'sugarBackbone' | 'polarityReplication' | 'groovesForms' | 'quizAssessment';
  label: string;
}

export const EXPLORER_DISCOVERABILITY_MODULES: ExplorerModuleSummary[] = [
  { id: 'basePair', label: 'Base Pair' },
  { id: 'sugarBackbone', label: 'Sugar & Backbone' },
  { id: 'polarityReplication', label: 'Polarity & Replication' },
  { id: 'groovesForms', label: 'Grooves & DNA Forms' },
  { id: 'quizAssessment', label: 'Quiz & Assessment' },
];

export const EXPLORER_INTRO_TEXT =
  'Interactive 3D DNA structure and learning explorer for biology, biochemistry, biotechnology, and medical sciences.';

/**
 * Formats standardized base-pair inspection button copy.
 */
export function formatInspectBasePairLabel(bpNumber?: number): string {
  if (typeof bpNumber === 'number' && Number.isFinite(bpNumber) && bpNumber >= 1) {
    return `Inspect Base Pair ${String(Math.floor(bpNumber)).padStart(2, '0')}`;
  }
  return 'Inspect Base Pair';
}

/**
 * Resolves the user-facing label for a toggleable Inspect Base Pair control.
 */
export function getInspectToggleLabel({
  inspectorOpen,
  bpNumber,
}: {
  inspectorOpen: boolean;
  bpNumber?: number;
}): string {
  if (inspectorOpen) {
    return 'Close Explorer';
  }
  return formatInspectBasePairLabel(bpNumber);
}

export interface MobileVerticalBudget {
  headerTopPx: number;
  drawerTopPx: number;
  drawerHeightPx: number;
  readingBodyEstimatePx: number;
  dockFootprintPx: number;
  hasZeroOverlap: boolean;
}

/**
 * Computes conservative mobile (e.g. 390x844) vertical allocation across TopSpecHeader,
 * DNA Learning Explorer drawer, and ControlDock to guarantee comfortable reading height
 * even when the ControlDock is expanded.
 */
export function computeMobileVerticalBudget({
  viewportHeight,
  dockCollapsed,
}: {
  viewportHeight: number;
  dockCollapsed: boolean;
}): MobileVerticalBudget {
  const headerCompactHeightPx = 81;
  const drawerTopPx = 86;
  const dockFootprintPx = dockCollapsed ? 96 : 256;
  const drawerMaxSubtract = dockCollapsed ? 188 : 348;
  const drawerHeightPx = Math.max(0, viewportHeight - drawerMaxSubtract);
  // Compact drawer header + 5-tab bar (~216px)
  const readingBodyEstimatePx = Math.max(0, drawerHeightPx - 216);
  const drawerBottom = drawerTopPx + drawerHeightPx;
  const dockTop = viewportHeight - dockFootprintPx;

  return {
    headerTopPx: headerCompactHeightPx,
    drawerTopPx,
    drawerHeightPx,
    readingBodyEstimatePx,
    dockFootprintPx,
    hasZeroOverlap: drawerTopPx >= headerCompactHeightPx && drawerBottom <= dockTop,
  };
}
