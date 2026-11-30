// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import Inspector from './Inspector.jsx';
import { makeEmptyProject, makeLibrarySeed, MECHANIC_SUBNODE_BLANK } from '../data/seed.js';
import { reducer } from '../state/reducer.js';
const fixture = vi.hoisted(() => ({ game: null, library: null, dispatch: null }));
vi.mock('../state/store.jsx', () => ({ useGame: () => fixture.game, useLibrary: () => fixture.library, useDispatch: () => fixture.dispatch, useLibraryDispatch: () => () => {} }));
vi.mock('./NarrativeWizard.jsx', () => ({ NarrativeWizardButton: () => null }));
let host, root, current;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function render(kind) {
  function Harness() {
    const blank = MECHANIC_SUBNODE_BLANK('N', kind);
    const [game, setGame] = useState({ ...makeEmptyProject(), taskNodes: { N: { ...blank, kind: 'mechanicSubnode', subnodeKind: kind, title: blank.name, body: '', fields: { ...blank.fields, easierAlternativePath: 'Saved easier route', partialCreditRule: 'Keep one point', skipCondition: 'Saved skip consequence' } } } });
    fixture.game = game; current = game.taskNodes.N; fixture.library = makeLibrarySeed(); fixture.dispatch = action => setGame(old => reducer(old, action));
    return <Inspector selection={{ kind: 'graphnode', scope: { coll: 'taskNodes' }, id: 'N' }} onSelect={() => {}} />;
  }
  host = document.createElement('div'); document.body.append(host); root = createRoot(host); act(() => root.render(<Harness />));
}
afterEach(() => { if (root) act(() => root.unmount()); host?.remove(); root = null; });
const check = label => act(() => [...host.querySelectorAll('label')].find(element => element.textContent === label).querySelector('input').click());

it('uses four direct intensity buttons, a compact image widget and actual empty ghost fields', () => {
  render('progressiveFeedback');
  expect([...host.querySelectorAll('summary')].some(element => element.textContent === 'Purpose')).toBe(false);
  const scale = host.querySelector('.mechanic-intensity');
  expect(scale.querySelectorAll('button')).toHaveLength(4);
  act(() => [...scale.querySelectorAll('button')][3].click());
  expect(current.fields.strengthIntensity).toBe('Dramatic');
  expect(host.querySelector('.uploader-compact')).not.toBeNull();
  const trigger = [...host.querySelectorAll('input')].find(input => input.placeholder.includes('triggers this feedback'));
  expect(trigger.value).toBe('');
  act(() => trigger.focus()); act(() => trigger.blur());
  expect(current.fields.triggerCondition).toBe('');
  expect(current.fields.effectDescription).toBe('');
});

it('hides unchecked alternative and skip sections, restoring their saved writing when enabled', () => {
  render('failSafeScaffolding');
  expect(host.textContent).not.toContain('Alternative Path Notes');
  expect(host.textContent).not.toContain('Skip Condition / Consequence');
  expect(host.querySelector('.mechanic-compact-number')).not.toBeNull();
  check('Easier Alternative Path');
  expect(host.textContent).toContain('Alternative Path Notes');
  expect([...host.querySelectorAll('textarea')].some(input => input.value === 'Saved easier route')).toBe(true);
  check('Easier Alternative Path'); check('Easier Alternative Path');
  expect(current.fields.easierAlternativePath).toBe('Saved easier route');
  check('Skip Option');
  expect(host.textContent).toContain('Skip Condition / Consequence');
  expect(host.textContent).toContain('Grace Period');
  check('Skip Option');
  expect(host.textContent).not.toContain('Grace Period');
  expect(current.fields.skipCondition).toBe('Saved skip consequence');
});
