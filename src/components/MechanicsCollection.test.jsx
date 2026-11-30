// @vitest-environment jsdom
import React, { act, useReducer } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import MechanicsCollection from './MechanicsCollection.jsx';
import { makeLibrarySeed } from '../data/seed.js';
import { reducer } from '../state/reducer.js';

const fixture = vi.hoisted(() => ({ library: null, dispatch: null }));
vi.mock('../state/store.jsx', () => ({ useLibrary: () => fixture.library, useLibraryDispatch: () => fixture.dispatch }));
let root, host, initial;
const add = vi.fn(), close = vi.fn();
function Harness() {
  const [library, dispatch] = useReducer(reducer, initial); fixture.library = library; fixture.dispatch = dispatch;
  return <MechanicsCollection onAdd={add} onClose={close} />;
}
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
  initial = makeLibrarySeed();
  const source = initial.outdoorActions;
  initial.outdoorActions = { RT1: source.RT1, BG1: source.BG1 };
  initial.outdoorCategories = Object.fromEntries(Object.entries(initial.outdoorCategories).filter(([id]) => ['rope-transfer', 'blind-guidance'].includes(id)));
  initial.mechStructures = {};
  add.mockReset(); close.mockReset(); vi.spyOn(window, 'confirm').mockReturnValue(true);
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); });
const mount = () => act(() => root.render(<Harness />));
const click = label => act(() => {
  const button = [...document.querySelectorAll('button')].filter(el => !el.closest('[hidden]')).find(el => el.getAttribute('aria-label') === label || el.textContent.trim() === label);
  if (!button) throw new Error(`Missing button: ${label}`); button.click();
});
const field = label => [...document.querySelectorAll('.mechanism-editor-field')].filter(el => !el.closest('[hidden]')).find(el => el.querySelector('span')?.textContent === label)?.querySelector('input,textarea,select');
function fill(element, value) { act(() => { Object.getOwnPropertyDescriptor(element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(element, value); element.dispatchEvent(new Event('input', { bubbles: true })); }); }
const activeHost = () => [...document.querySelectorAll('.collection-board-host')].find(el => !el.hidden);

it('replaces the source dropdown with buttons and uses the same cards, columns and category filters for Outdoor', () => {
  mount();
  expect(document.querySelector('select[aria-label="Mechanics source"]')).toBeNull();
  expect([...document.querySelector('[aria-label="Mechanics sources"]').querySelectorAll('button')].map(el => el.textContent.trim())).toEqual(['My Saved', 'Board Games', 'Outdoor', '+ Add Source']);
  click('Outdoor');
  expect(activeHost().querySelectorAll('.mechanism-tile')).toHaveLength(2);
  expect(activeHost().querySelectorAll('.mechanism-browser-filters input[type=checkbox]')).toHaveLength(2);
  expect(document.querySelector('[aria-label="Mechanism columns"]')).not.toBeNull();
  click('Inspect Multi-rope bucket suspension');
  expect(field('Props').value).toContain('Bucket');
  expect(field('Safety').value).toContain('Rope');
  expect(activeHost().querySelector('.collection-contents a').getAttribute('href')).toMatch(/^https:/);
  act(() => activeHost().querySelectorAll('.mechanism-browser-filters input')[0].click());
  expect(activeHost().querySelectorAll('.mechanism-tile')).toHaveLength(1);
  click('Board Games'); click('Outdoor');
  expect(activeHost().querySelectorAll('.mechanism-tile')).toHaveLength(1);
});

it('saves an edited outdoor mechanism without inserting it, then finds the independent copy in My Saved', () => {
  mount(); click('Outdoor'); click('Inspect Multi-rope bucket suspension');
  fill(field('Name'), 'My bucket route'); fill(field('Safety'), 'My own setup check');
  click('Save to My Saved');
  expect(add).not.toHaveBeenCalled(); expect(close).not.toHaveBeenCalled();
  expect(fixture.library.outdoorActions.RT1.label).toBe('Multi-rope bucket suspension');
  const saved = Object.values(fixture.library.mechStructures)[0];
  expect(saved.nodes.S1.safety).toBe('My own setup check'); expect(saved.sourceId).toBe('outdoor');
  click('My Saved'); expect(document.querySelector(`button[aria-label="Inspect My bucket route"]`)).not.toBeNull();
  expect(document.querySelector('.collection-source-buttons [aria-pressed=true]').textContent).toContain('My Saved');
  click('Add to canvas'); expect(add).toHaveBeenCalledWith(`template:${saved.id}`);
});

it('combines saved trees from every source while excluding built-in action templates', () => {
  initial.mechanicsSources.mine = { id: 'mine', label: 'My playground', categories: {} };
  initial.mechStructures = {
    A: { id: 'A', name: 'From outdoor', sourceId: 'outdoor', nodes: {}, edges: [] },
    B: { id: 'B', name: 'From custom', sourceId: 'mine', nodes: {}, edges: [] },
    C: { id: 'C', name: 'Built-in action', templateKind: 'action', nodes: {}, edges: [] },
  };
  mount(); click('My Saved');
  expect(document.querySelectorAll('.mechanism-tile')).toHaveLength(2 + document.querySelector('[hidden]').querySelectorAll('.mechanism-tile').length);
  expect(document.querySelector('[aria-label="Inspect From outdoor"]')).not.toBeNull();
  expect(document.querySelector('[aria-label="Inspect From custom"]')).not.toBeNull();
  expect(document.querySelector('[aria-label="Inspect Built-in action"]')).toBeNull();
  click('My playground'); expect(document.querySelector('[aria-label="Inspect From custom"]')).not.toBeNull();
  expect([...document.querySelectorAll('.mechanism-tile')].filter(el => !el.closest('[hidden]'))).toHaveLength(1);
});

it('guards unsaved edits before changing source and keeps custom sources as buttons', () => {
  mount(); fill(field('Name'), 'Unsaved name'); window.confirm.mockReturnValue(false);
  click('Outdoor'); expect(document.querySelector('.collection-source-buttons [aria-pressed=true]').textContent).toContain('Board Games');
  window.confirm.mockReturnValue(true); click('Outdoor');
  click('+ Add Source'); const input = document.querySelector('[aria-label="New mechanics source"]'); fill(input, 'Festival');
  act(() => input.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(document.querySelector('.collection-source-buttons [aria-pressed=true]').textContent).toContain('Festival');
});
