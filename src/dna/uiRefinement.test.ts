import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeMobileVerticalBudget,
  EXPLORER_DISCOVERABILITY_MODULES,
  EXPLORER_INTRO_TEXT,
  formatInspectBasePairLabel,
  getInspectToggleLabel,
} from './uiRefinement';

test('Stage 9B-1B-1: Discoverability intro and all 5 modules exist without MBBS branding', () => {
  assert.equal(EXPLORER_DISCOVERABILITY_MODULES.length, 5);
  assert.ok(!/MBBS/i.test(EXPLORER_INTRO_TEXT));
  for (const mod of EXPLORER_DISCOVERABILITY_MODULES) {
    assert.ok(!/MBBS/i.test(mod.label));
    assert.ok(mod.label.trim().length > 0);
  }
});

test('Stage 9B-1B-2: Base-pair inspection labels follow standardized Inspect Base Pair / Close Explorer format', () => {
  assert.equal(formatInspectBasePairLabel(), 'Inspect Base Pair');
  assert.equal(formatInspectBasePairLabel(7), 'Inspect Base Pair 07');
  assert.equal(formatInspectBasePairLabel(22), 'Inspect Base Pair 22');

  assert.equal(
    getInspectToggleLabel({ inspectorOpen: false }),
    'Inspect Base Pair',
  );
  assert.equal(
    getInspectToggleLabel({ inspectorOpen: false, bpNumber: 9 }),
    'Inspect Base Pair 09',
  );
  assert.equal(
    getInspectToggleLabel({ inspectorOpen: true, bpNumber: 9 }),
    'Close Explorer',
  );
});

test('Stage 9B-1B-3: Mobile 390x844 layout maintains zero panel overlap and comfortable reading height when ControlDock is expanded', () => {
  const collapsedBudget = computeMobileVerticalBudget({
    viewportHeight: 844,
    dockCollapsed: true,
  });
  const expandedBudget = computeMobileVerticalBudget({
    viewportHeight: 844,
    dockCollapsed: false,
  });

  assert.equal(collapsedBudget.hasZeroOverlap, true);
  assert.equal(expandedBudget.hasZeroOverlap, true);
  assert.ok(
    expandedBudget.readingBodyEstimatePx >= 260,
    `Expected >= 260px reading body with dock expanded, got ${expandedBudget.readingBodyEstimatePx}`,
  );
  assert.ok(collapsedBudget.readingBodyEstimatePx > expandedBudget.readingBodyEstimatePx);
});

test('Stage 9B-1B-4: Educational panels enable select-text while keeping buttons and SVG controls non-text-selecting', () => {
  const root = process.cwd();
  const drawerSrc = fs.readFileSync(
    path.join(root, 'src/components/MbbsInspectorDrawer.tsx'),
    'utf8',
  );
  const phosphoSrc = fs.readFileSync(
    path.join(root, 'src/components/PhosphodiesterPanel.tsx'),
    'utf8',
  );
  const quizSrc = fs.readFileSync(
    path.join(root, 'src/components/QuizAssessmentPanel.tsx'),
    'utf8',
  );
  const deoxySrc = fs.readFileSync(
    path.join(root, 'src/components/DeoxyriboseDiagram.tsx'),
    'utf8',
  );

  assert.match(drawerSrc, /select-text/);
  assert.match(phosphoSrc, /select-text/);
  assert.match(quizSrc, /select-text/);
  assert.match(deoxySrc, /select-text/);
  assert.match(deoxySrc, /select-none/);
});

test('Stage 9B-1B-5: Standardized inspection labels are wired across TopSpecHeader, ControlDock, and ComponentTooltip without legacy Inspect Selected BP copy', () => {
  const root = process.cwd();
  for (const rel of [
    'src/components/TopSpecHeader.tsx',
    'src/components/ControlDock.tsx',
    'src/components/ComponentTooltip.tsx',
  ]) {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(
      !/Inspect Selected BP/i.test(src),
      `Legacy label found in ${rel}`,
    );
    assert.ok(!/MBBS/i.test(src), `MBBS string found in ${rel}`);
  }
});
