export type ExplorerViewId =
  | 'basePair'
  | 'sugarBackbone'
  | 'polarityReplication'
  | 'groovesForms'
  | 'quizAssessment';

export type DockTabId = 'layers' | 'sequence' | 'camera' | 'motion';

export interface KeyboardTargetLike {
  tagName?: string | null;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
  scrollHeight?: number;
  clientHeight?: number;
}

const TEXT_INPUT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'textarea',
  'select',
  'summary',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[role="button"]',
  '[role="tab"]',
  '[role="slider"]',
  '[role="menuitem"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="link"]',
].join(', ');

const INTERACTIVE_ROLES = new Set([
  'button',
  'tab',
  'slider',
  'menuitem',
  'checkbox',
  'radio',
  'switch',
  'combobox',
  'listbox',
  'link',
]);

/**
 * Returns true when keyboard focus resides on or inside a native or ARIA interactive control,
 * including SVG elements with role="button" or role="tab".
 */
export function isInteractiveKeyboardTarget(target: KeyboardTargetLike | null | undefined): boolean {
  if (!target) return false;

  const tag = (target.tagName ?? '').toUpperCase();
  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'BUTTON' ||
    tag === 'OPTION'
  ) {
    return true;
  }

  if (target.isContentEditable) {
    return true;
  }

  const role = target.getAttribute?.('role')?.toLowerCase();
  if (role && INTERACTIVE_ROLES.has(role)) {
    return true;
  }

  if (typeof target.closest === 'function' && target.closest(INTERACTIVE_SELECTOR)) {
    return true;
  }

  return false;
}

/**
 * Returns true when typing shortcuts (H, R, ArrowUp/ArrowDown) should be suppressed
 * because focus is inside text-entry, range slider, or selection controls.
 */
export function isTextOrSliderTarget(target: KeyboardTargetLike | null | undefined): boolean {
  if (!target) return false;
  const tag = (target.tagName ?? '').toUpperCase();
  if (TEXT_INPUT_TAGS.has(tag)) return true;
  if (target.isContentEditable) return true;
  const role = target.getAttribute?.('role')?.toLowerCase();
  if (role === 'slider' || role === 'textbox' || role === 'combobox') return true;
  if (typeof target.closest === 'function') {
    if (target.closest('input, textarea, select, [contenteditable="true"], [role="slider"]')) {
      return true;
    }
  }
  return false;
}

/**
 * Determines whether the global Space shortcut should toggle helix playback.
 * Never intercepts Space inside interactive controls or scrollable reading surfaces/dialogs
 * so native button/tab/SVG activation and ordinary text scrolling remain intact.
 */
export function shouldHandleGlobalSpaceShortcut(
  target: KeyboardTargetLike | null | undefined,
): boolean {
  if (!target) return true;

  if (isInteractiveKeyboardTarget(target)) {
    return false;
  }

  if (typeof target.closest === 'function') {
    if (target.closest('[role="dialog"], [data-scrollable-content="true"]')) {
      return false;
    }
  }

  const tag = (target.tagName ?? '').toUpperCase();
  if (
    tag !== 'BODY' &&
    tag !== 'HTML' &&
    tag !== 'MAIN' &&
    tag !== 'CANVAS' &&
    typeof target.scrollHeight === 'number' &&
    typeof target.clientHeight === 'number' &&
    target.scrollHeight > target.clientHeight + 2
  ) {
    return false;
  }

  return true;
}

/**
 * Computes the next tab index for WAI-ARIA horizontal tablist keyboard navigation.
 */
export function getNextTabIndex(
  currentIndex: number,
  key: string,
  totalTabs: number,
): number | null {
  if (totalTabs <= 0) return null;
  const safeCurrent = Math.max(0, Math.min(totalTabs - 1, currentIndex));

  switch (key) {
    case 'ArrowRight':
      return (safeCurrent + 1) % totalTabs;
    case 'ArrowLeft':
      return (safeCurrent - 1 + totalTabs) % totalTabs;
    case 'Home':
      return 0;
    case 'End':
      return totalTabs - 1;
    default:
      return null;
  }
}

/**
 * Resolves which explorer tab should become active when opening the DNA Learning Explorer.
 * Explicit view requests and specific base-pair inspection triggers always open Base Pair view;
 * generic toggle/open preserves the learner's previously selected view.
 */
export function resolveExplorerViewOnOpen({
  currentView,
  requestedView,
  openedForBasePair,
}: {
  currentView: ExplorerViewId;
  requestedView?: ExplorerViewId;
  openedForBasePair?: boolean;
}): ExplorerViewId {
  if (requestedView) {
    return requestedView;
  }
  if (openedForBasePair) {
    return 'basePair';
  }
  return currentView;
}

/**
 * Computes next index for modal dialog Tab / Shift+Tab focus containment.
 * Returns null if focusables array is empty.
 */
export function getNextFocusableIndex(
  currentIndex: number,
  totalFocusables: number,
  shiftKey: boolean,
): number | null {
  if (totalFocusables <= 0) return null;
  if (currentIndex < 0 || currentIndex >= totalFocusables) {
    return shiftKey ? totalFocusables - 1 : 0;
  }
  if (shiftKey) {
    return currentIndex === 0 ? totalFocusables - 1 : null;
  }
  return currentIndex === totalFocusables - 1 ? 0 : null;
}

