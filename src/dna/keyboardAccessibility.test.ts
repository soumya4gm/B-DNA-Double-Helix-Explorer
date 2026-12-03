import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextFocusableIndex,
  getNextTabIndex,
  isInteractiveKeyboardTarget,
  isTextOrSliderTarget,
  resolveExplorerViewOnOpen,
  shouldHandleGlobalSpaceShortcut,
  type KeyboardTargetLike,
} from './keyboardAccessibility';

function makeTarget(
  tagName: string,
  opts: {
    role?: string;
    isContentEditable?: boolean;
    closestMatch?: boolean;
    scrollHeight?: number;
    clientHeight?: number;
  } = {},
): KeyboardTargetLike {
  return {
    tagName,
    isContentEditable: opts.isContentEditable ?? false,
    scrollHeight: opts.scrollHeight,
    clientHeight: opts.clientHeight,
    getAttribute: (name: string) => (name === 'role' ? (opts.role ?? null) : null),
    closest: () => (opts.closestMatch ? {} : null),
  };
}

test('Stage 9B-1A-1: Space shortcut is suppressed on buttons, quiz options, tabs, inputs, and SVG role=button controls', () => {
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('BUTTON')), false);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('A', { closestMatch: true })), false);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('INPUT')), false);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('TEXTAREA')), false);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('SELECT')), false);
  assert.equal(
    shouldHandleGlobalSpaceShortcut(makeTarget('DIV', { isContentEditable: true })),
    false,
  );
  assert.equal(
    shouldHandleGlobalSpaceShortcut(makeTarget('BUTTON', { role: 'tab' })),
    false,
  );
  assert.equal(
    shouldHandleGlobalSpaceShortcut(makeTarget('g', { role: 'button' })),
    false,
  );
  assert.equal(
    shouldHandleGlobalSpaceShortcut(makeTarget('tspan', { closestMatch: true })),
    false,
  );
  assert.equal(
    shouldHandleGlobalSpaceShortcut(makeTarget('P', { closestMatch: true })),
    false,
  );
  assert.equal(
    shouldHandleGlobalSpaceShortcut(
      makeTarget('DIV', { scrollHeight: 500, clientHeight: 240 }),
    ),
    false,
  );

  assert.equal(isInteractiveKeyboardTarget(makeTarget('g', { role: 'button' })), true);
  assert.equal(isInteractiveKeyboardTarget(makeTarget('DIV')), false);
  assert.equal(isTextOrSliderTarget(makeTarget('INPUT', { role: 'slider' })), true);
  assert.equal(isTextOrSliderTarget(makeTarget('BUTTON')), false);
});

test('Stage 9B-1A-2: Space shortcut stays enabled on non-interactive body, main, and 3D canvas targets', () => {
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('BODY')), true);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('MAIN')), true);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('CANVAS')), true);
  assert.equal(shouldHandleGlobalSpaceShortcut(makeTarget('DIV')), true);
  assert.equal(shouldHandleGlobalSpaceShortcut(null), true);
});

test('Stage 9B-1A-3: Horizontal tablist keyboard helper handles ArrowLeft, ArrowRight, Home, and End with wrap-around', () => {
  // 5 Explorer tabs
  assert.equal(getNextTabIndex(0, 'ArrowRight', 5), 1);
  assert.equal(getNextTabIndex(4, 'ArrowRight', 5), 0);
  assert.equal(getNextTabIndex(0, 'ArrowLeft', 5), 4);
  assert.equal(getNextTabIndex(3, 'ArrowLeft', 5), 2);
  assert.equal(getNextTabIndex(3, 'Home', 5), 0);
  assert.equal(getNextTabIndex(1, 'End', 5), 4);
  assert.equal(getNextTabIndex(2, 'Enter', 5), null);

  // 4 ControlDock tabs
  assert.equal(getNextTabIndex(0, 'ArrowLeft', 4), 3);
  assert.equal(getNextTabIndex(3, 'ArrowRight', 4), 0);
  assert.equal(getNextTabIndex(2, 'Home', 4), 0);
  assert.equal(getNextTabIndex(0, 'End', 4), 3);
});

test('Stage 9B-1A-4: Base-pair inspection triggers always activate Base Pair view while generic open preserves active view', () => {
  // Sequence Inspect BP or ComponentTooltip Inspect Base Pair when user was previously on Quiz
  assert.equal(
    resolveExplorerViewOnOpen({
      currentView: 'quizAssessment',
      openedForBasePair: true,
    }),
    'basePair',
  );

  // When user was previously on Sugar & Backbone
  assert.equal(
    resolveExplorerViewOnOpen({
      currentView: 'sugarBackbone',
      openedForBasePair: true,
    }),
    'basePair',
  );

  // Generic toggle/open preserves current view without resetting unnecessarily
  assert.equal(
    resolveExplorerViewOnOpen({
      currentView: 'quizAssessment',
      openedForBasePair: false,
    }),
    'quizAssessment',
  );

  // Explicit view request takes priority
  assert.equal(
    resolveExplorerViewOnOpen({
      currentView: 'quizAssessment',
      requestedView: 'groovesForms',
      openedForBasePair: true,
    }),
    'groovesForms',
  );
});

test('Stage 9B-1A-5: Modal dialog Tab and Shift+Tab focus containment wraps strictly at boundaries', () => {
  assert.equal(getNextFocusableIndex(0, 6, true), 5);
  assert.equal(getNextFocusableIndex(5, 6, false), 0);
  assert.equal(getNextFocusableIndex(2, 6, false), null);
  assert.equal(getNextFocusableIndex(2, 6, true), null);
  assert.equal(getNextFocusableIndex(-1, 6, false), 0);
  assert.equal(getNextFocusableIndex(-1, 6, true), 5);
  assert.equal(getNextFocusableIndex(0, 0, false), null);
});
