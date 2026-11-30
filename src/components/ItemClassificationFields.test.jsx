// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ItemClassificationFields from './ItemClassificationFields.jsx';
import { DEFAULT_ITEM_TYPES } from '../lib/itemTaxonomy.js';
import { CSV_SCHEMAS } from '../data/csvSchemas.js';
import { makeEmptyProject, makeLibrarySeed } from '../data/seed.js';
import Inspector from './Inspector.jsx';

const fixture = vi.hoisted(() => ({ game: null, library: null }));
vi.mock('../state/store.jsx', () => ({ useGame: () => fixture.game, useLibrary: () => fixture.library, useDispatch: () => () => {}, useLibraryDispatch: () => () => {} }));
vi.mock('./NarrativeWizard.jsx', () => ({ NarrativeWizardButton: () => null }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root, host;
afterEach(() => { if (root) act(() => root.unmount()); host?.remove(); root = null; });

describe('physical item classification controls', () => {
  it('lets creators change interaction and currency details, hiding and restoring them without losing data', () => {
    let current;
    function Harness() {
      const [item, setItem] = useState({ type: 'currency', currency: { kind: 'in-game', origin: 'local', name: 'Crowns' } });
      current = item;
      return <ItemClassificationFields item={item} types={DEFAULT_ITEM_TYPES} onChange={patch => setItem(old => ({ ...old, ...patch }))} />;
    }
    host = document.createElement('div'); document.body.append(host); root = createRoot(host);
    act(() => root.render(<Harness />));
    const click = text => act(() => [...host.querySelectorAll('button')].find(button => button.textContent === text).click());
    click('↗ Active'); click('Real money'); click('Foreign');
    expect(current).toMatchObject({ interaction_type: 'active', currency: { kind: 'real', origin: 'foreign', name: 'Crowns' } });
    const category = host.querySelector('select');
    act(() => { category.value = 'prop'; category.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(host.textContent).not.toContain('Currency origin');
    act(() => { category.value = 'currency'; category.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(host.querySelector('input').value).toBe('Crowns');
    expect(current.currency.kind).toBe('real');
    click('Unspecified');
    expect(current.interaction_type).toBe('');
  });

  it.each(['item', 'lib-items'])('exposes the same currency controls in the %s inspector', kind => {
    const item = { ...CSV_SCHEMAS.items.blank('C'), type: 'currency', currency: { kind: 'real', name: 'Euros' } };
    fixture.game = { ...makeEmptyProject(), items: { C: item } };
    fixture.library = { ...makeLibrarySeed(), items: { C: item } };
    const html = renderToStaticMarkup(<Inspector selection={{ kind, id: 'C' }} onSelect={() => {}} />);
    expect(html).toContain('Physical prop classification');
    expect(html).toContain('Smart Tech &amp; Electronics');
    expect(html).toContain('Currency origin');
    expect(html).toContain('value="Euros"');
    expect(html).toContain('Interaction · optional');
    expect(html).not.toContain('Real-world prop');
    expect(html).not.toContain('Base construction');
    expect(html).not.toContain('Lore notes');
    expect(html).not.toContain('Game instance');
    expect(html).not.toContain('Placement');
    expect(html).not.toContain('Sensor hardware');
    expect(html).toContain('uploader-compact');
    expect(html.indexOf('Item name')).toBeGreaterThan(0);
    expect(html.indexOf('Item name')).toBeLessThan(html.indexOf('Primary category'));
    if (kind === 'item') expect(html.indexOf('Save item to Library')).toBeGreaterThan(html.indexOf('Linked Mechanical Actions'));
  });

  it('keeps location identity first, compacts both images and retains the bottom relation lists', () => {
    const location = { id: 'L', name: 'The hall', category: 'indoor', notes: 'A long room', sensorIds: [], image: { dataUrl: 'cover', name: 'cover.png' }, schematic: { dataUrl: 'plan', name: 'plan.png' } };
    fixture.game = { ...makeEmptyProject(), locations: { L: location } };
    fixture.library = makeLibrarySeed();
    const html = renderToStaticMarkup(<Inspector selection={{ kind: 'location', id: 'L' }} onSelect={() => {}} />);
    expect(html.indexOf('Location name')).toBeGreaterThan(0);
    expect(html.indexOf('Location name')).toBeLessThan(html.indexOf('Location type'));
    expect(html.indexOf('Location type')).toBeLessThan(html.toLowerCase().indexOf('cover image'));
    for (const label of ['Description', 'Sensors on site', 'Items placed here', 'cover.png', 'plan.png']) expect(html).toContain(label);
    for (const label of ['Game instance', 'Zone / act', 'Safety · crew only']) expect(html).not.toContain(label);
    expect(html.match(/uploader-compact/g)).toHaveLength(2);
  });
});
