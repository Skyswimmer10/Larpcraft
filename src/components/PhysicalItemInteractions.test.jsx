// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PhysicalItemDetails from './PhysicalItemDetails.jsx';
import PhysicalItemRelations from './PhysicalItemRelations.jsx';
import SavePhysicalItemButton from './SavePhysicalItemButton.jsx';
import { DEFAULT_ITEM_TYPES } from '../lib/itemTaxonomy.js';
import { makeEmptyProject, makeLibrarySeed } from '../data/seed.js';
import { reducer } from '../state/reducer.js';

const fixture = vi.hoisted(() => ({ game: null, library: null, dispatch: vi.fn() }));
vi.mock('../state/store.jsx', () => ({ useGame: () => fixture.game, useLibrary: () => fixture.library, useLibraryDispatch: () => fixture.dispatch }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let host, root;
function render(element) { host = document.createElement('div'); document.body.append(host); root = createRoot(host); act(() => root.render(element)); }
afterEach(() => { if (root) act(() => root.unmount()); host?.remove(); root = null; vi.clearAllMocks(); });

describe('physical prop editing and reuse', () => {
  it('retains type-specific details when switching between physical categories', () => {
    let current;
    function Harness() {
      const [item, setItem] = useState({ type: 'key', physicalDetails: { key: { copies: 3, targetLock: 'Door A' }, electronics: { payload: 'NFC-123' } } });
      current = item;
      return <><button onClick={() => setItem(old => ({ ...old, type: old.type === 'key' ? 'electronics' : 'key' }))}>Switch category</button><PhysicalItemDetails item={item} types={DEFAULT_ITEM_TYPES} onChange={patch => setItem(old => ({ ...old, ...patch }))} /></>;
    }
    render(<Harness />);
    expect(host.textContent).toContain('Key copy count');
    act(() => host.querySelector('button').click());
    expect(host.textContent).toContain('Firmware / payload ID');
    expect(host.textContent).not.toContain('Key copy count');
    expect([...host.querySelectorAll('input')].some(input => input.value === 'NFC-123')).toBe(true);
    act(() => host.querySelector('button').click());
    expect(current.physicalDetails.key).toEqual({ copies: 3, targetLock: 'Door A' });
  });

  it('saves the card to the master library with independent metadata without selecting the card or copying game state', () => {
    fixture.game = makeEmptyProject(); fixture.library = makeLibrarySeed();
    fixture.game.sensors.S = { id: 'S', templateId: 'LIB-SEN-NFC' };
    const item = { id: 'I', name: 'Crown coin', type: 'currency', currency: { kind: 'in-game' }, physicalDetails: { currency: { quantity: 8 } }, sensorReqs: [{ sensorId: 'S', note: 'scan' }], assignedTo: { playerId: 'P' }, locationId: 'L', mechanicIds: ['M'] };
    const selectCard = vi.fn();
    render(<div onClick={selectCard}><SavePhysicalItemButton item={item} iconOnly /></div>);
    act(() => host.querySelector('button').click());
    expect(selectCard).not.toHaveBeenCalled();
    const action = fixture.dispatch.mock.calls[0][0];
    expect(action).toMatchObject({ type: 'ADD_ENTITY', coll: 'items', entity: { name: 'Crown coin', currency: { kind: 'in-game' }, physicalDetails: { currency: { quantity: 8 } }, sensorReqs: [{ sensorId: 'LIB-SEN-NFC', note: 'scan' }] } });
    expect(action.entity).not.toHaveProperty('assignedTo');
    expect(action.entity).not.toHaveProperty('locationId');
    expect(action.entity.physicalDetails.currency).not.toBe(item.physicalDetails.currency);
    expect(host.querySelector('button').disabled).toBe(true);
    expect(host.textContent).toContain('saved to Physical library');
  });

  it('links a nested narrative Story Item through its existing physical reference and removes the same reference', () => {
    let current;
    function Harness() {
      const [game, setGame] = useState({ ...makeEmptyProject(), items: { I: { id: 'I', name: 'Red stick', mechanicIds: [] } }, nodes: { C: { id: 'C', kind: 'concept', sub: { nodes: { S: { id: 'S', kind: 'item', title: 'Lightsaber' } }, edges: [] } } } });
      current = game;
      return <PhysicalItemRelations item={game.items.I} game={game} library={{ mechanics: {} }} onChange={() => {}} dispatch={action => setGame(old => reducer(old, action))} />;
    }
    render(<Harness />);
    const summary = [...host.querySelectorAll('summary')].find(el => el.textContent === '+ Link story item');
    act(() => summary.click());
    act(() => [...host.querySelectorAll('button')].find(button => button.textContent === 'Lightsaber').click());
    expect(current.nodes.C.sub.nodes.S.itemId).toBe('I');
    expect(host.querySelector('.chips').textContent).toContain('Lightsaber');
    act(() => host.querySelector('.chips button[aria-label="Remove"]').click());
    expect(current.nodes.C.sub.nodes.S.itemId).toBeNull();
  });
});
