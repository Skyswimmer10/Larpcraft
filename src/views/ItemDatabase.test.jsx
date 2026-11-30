// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import ItemDatabase from './ItemDatabase.jsx';
import { makeEmptyProject, makeLibrarySeed } from '../data/seed.js';
import { CSV_SCHEMAS } from '../data/csvSchemas.js';

const fixture = vi.hoisted(() => ({ game: null, library: null }));
vi.mock('../state/store.jsx', () => ({ useGame: () => fixture.game, useLibrary: () => fixture.library, useDispatch: () => () => {}, useLibraryDispatch: () => () => {} }));
vi.mock('../components/CsvButtons.jsx', () => ({ default: () => null }));
let host, root;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { if (root) act(() => root.unmount()); host?.remove(); });

it('keeps category, location and sort controls in the browser pane and preserves their state when collapsed', () => {
  fixture.game = { ...makeEmptyProject(), locations: { lab: { id: 'lab', name: 'Lab' } }, items: {
    P10: { ...CSV_SCHEMAS.items.blank('P10'), name: 'Prop 10', type: 'prop', interaction_type: 'passive' },
    P2: { ...CSV_SCHEMAS.items.blank('P2'), name: 'Prop 2', type: 'prop', interaction_type: 'passive' },
    E: { ...CSV_SCHEMAS.items.blank('E'), name: 'Device', type: 'electronics', interaction_type: 'active', locationId: 'lab' },
  } };
  fixture.library = makeLibrarySeed();
  const original = JSON.stringify(fixture.game);
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  act(() => root.render(<ItemDatabase selection={null} onSelect={() => {}} />));
  const pane = () => host.querySelector('aside[aria-label="Item filters"]');
  const control = label => host.querySelector(`[aria-label="${label}"]`);
  const additionalFilters = () => pane().querySelector('details.item-advanced-filters');
  const toggleAdditionalFilters = () => act(() => additionalFilters().querySelector('summary').click());
  const cards = () => [...host.querySelectorAll('.gallery figcaption>b')].map(element => element.textContent);
  const select = (label, value) => act(() => { const input = control(label); input.value = value; input.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(pane().contains(control('Search physical items'))).toBe(true);
  expect(additionalFilters().contains(control('Sort items'))).toBe(true);
  expect(pane().querySelectorAll('.prop-category-chips [aria-pressed]')).toHaveLength(9);
  expect(control('Filter by interaction')).toBeNull();
  expect(control('Filter by availability')).toBeNull();
  expect(control('Sort items').querySelector('option[value="availability"]')).toBeNull();
  expect(host.querySelector('.mainpane [aria-label="Search physical items"]')).toBeNull();
  expect(additionalFilters().open).toBe(false);
  expect(additionalFilters().contains(control('Filter by location'))).toBe(true);
  toggleAdditionalFilters();
  expect(additionalFilters().open).toBe(true);
  select('Sort items', 'name');
  expect(cards()).toEqual(['Device', 'Prop 2', 'Prop 10']);
  select('Filter by location', 'lab');
  toggleAdditionalFilters();
  expect(additionalFilters().open).toBe(false);
  expect(additionalFilters().querySelector('summary').textContent).toContain('1 active');
  expect(cards()).toEqual(['Device']);
  toggleAdditionalFilters();
  expect(control('Filter by location').value).toBe('lab');
  select('Filter by location', '');
  expect(cards()).toEqual(['Prop 2', 'Prop 10']);
  select('Filter by location', 'all');
  act(() => [...pane().querySelectorAll('.prop-category-pick')].find(button => button.textContent === 'General Props').click());
  expect(cards()).toEqual(['Prop 2', 'Prop 10']);
  act(() => [...pane().querySelectorAll('.prop-category-pick')].find(button => button.textContent === 'Smart Tech & Electronics').click());
  expect(cards()).toEqual(['Device']);
  select('Filter by location', 'lab');
  act(() => control('Collapse item filters').click());
  expect(pane().classList.contains('collapsed')).toBe(true);
  expect(cards()).toEqual(['Device']);
  act(() => control('Open item filters').click());
  expect(control('Sort items').value).toBe('name');
  expect(control('Filter by location').value).toBe('lab');
  expect(pane().querySelector('[aria-pressed="true"]').textContent).toBe('Smart Tech & Electronics');
  act(() => [...pane().querySelectorAll('button')].find(button => button.textContent === 'Clear filters').click());
  expect(control('Filter by location').value).toBe('all');
  expect(additionalFilters().querySelector('summary').textContent).toBe('Additional filters');
  expect(pane().querySelector('[aria-pressed="true"]').textContent).toBe('All · 3');
  expect(cards()).toEqual(['Device', 'Prop 2', 'Prop 10']);
  act(() => [...host.querySelectorAll('.viewtog button')].find(button => button.textContent === 'Sheet').click());
  expect(host.querySelector('tbody tr td').textContent).toBe('Device');
  expect(JSON.stringify(fixture.game)).toBe(original);
});
