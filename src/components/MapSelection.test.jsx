// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LocationStageEditor } from './LocationStage.jsx';
import { makeEmptyProject } from '../data/seed.js';
import { reducer } from '../state/reducer.js';

let host, root, current, buffer;
function Harness() {
  const [game, setGame] = useState({ ...makeEmptyProject(), items: { I: { id: 'I', name: 'Prop' } }, locations: { L: {
    id: 'L', name: 'Map', mapKind: 'osm', osm: { lat: 56.9496, lon: 24.1052, zoom: 16 }, sensorIds: [],
    markers: [{ id: 'M', kind: 'item', refId: 'I', x: 20, y: 20 }], mapZones: [{ id: 'Z', name: 'Zone', x: 30, y: 25, w: 20, h: 15 }],
    mapLabels: [{ id: 'L1', text: 'Label', x: 40, y: 55 }], arrows: [{ id: 'A', x1: 60, y1: 20, x2: 70, y2: 30 }],
  } } });
  current = game;
  return <LocationStageEditor location={game.locations.L} game={game} dispatch={action => setGame(old => reducer(old, action))} onSelect={() => {}} />;
}
const stage = () => host.querySelector('.stage');
const click = name => act(() => [...host.querySelectorAll('button')].find(button => button.textContent === name).click());
function pointer(type, x, y, target = stage()) {
  const event = new MouseEvent(type, { clientX: 10 + x * 5, clientY: 20 + y * 5, button: 0, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  act(() => target.dispatchEvent(event));
}
const key = async (value, ctrlKey = false) => act(async () => { stage().dispatchEvent(new KeyboardEvent('keydown', { key: value, ctrlKey, bubbles: true, cancelable: true })); await Promise.resolve(); });
const selectAll = () => { click('Box select'); pointer('pointerdown', 0, 0); pointer('pointermove', 100, 70); pointer('pointerup', 100, 70); };
const count = () => ['markers', 'mapZones', 'mapLabels', 'arrows'].map(name => current.locations.L[name].length);
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 20, width: 800, height: 450, right: 810, bottom: 470 });
  HTMLElement.prototype.setPointerCapture = vi.fn(); HTMLElement.prototype.hasPointerCapture = () => true; HTMLElement.prototype.releasePointerCapture = vi.fn();
  buffer = '';
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async text => { buffer = text; }), readText: vi.fn(async () => buffer) } });
  host = document.createElement('div'); document.body.append(host); root = createRoot(host); act(() => root.render(<Harness />));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('box-selects mixed overlays and uses standard Ctrl C/X/V and Delete without deleting entity records', async () => {
  selectAll(); expect(host.textContent).toContain('4 selected');
  expect(host.querySelector('.map-zone').classList.contains('selected')).toBe(true);
  expect(host.querySelector('.map-text-label').classList.contains('selected')).toBe(true);
  await key('c', true); await key('v', true);
  expect(count()).toEqual([2, 2, 2, 2]);
  await key('Delete'); expect(count()).toEqual([1, 1, 1, 1]);
  selectAll(); await key('x', true); expect(count()).toEqual([0, 0, 0, 0]);
  await key('v', true); expect(count()).toEqual([1, 1, 1, 1]);
  expect(current.items.I.name).toBe('Prop');
});

it('focuses the schematic canvas for selection shortcuts without enabling street-map panning', async () => {
  click('Room schematic'); selectAll();
  expect(document.activeElement).toBe(stage());
  const camera = current.locations.L.osm;
  await key('ArrowRight'); expect(current.locations.L.osm).toBe(camera);
  await key('Delete'); expect(count()).toEqual([0, 0, 0, 0]);
});

it('anchors baseline markers during pan, supports Space unpin/repin, and retains direct icon dragging', async () => {
  const first = parseFloat(host.querySelector('.marker').style.left);
  await key('ArrowLeft'); expect(parseFloat(host.querySelector('.marker').style.left)).toBeGreaterThan(first);
  selectAll(); await key(' ');
  expect(current.locations.L.markers[0].mapPinned).toBe(false);
  const fixed = host.querySelector('.marker').style.left;
  await key('ArrowRight'); expect(host.querySelector('.marker').style.left).toBe(fixed);
  await key(' '); expect(current.locations.L.markers[0].mapPinned).toBe(true);
  const beforeGeo = current.locations.L.markers[0].osmAnchor.start.lon;
  const marker = host.querySelector('.marker');
  const x = parseFloat(marker.style.left) / 100 * 160, y = parseFloat(marker.style.top) / 100 * 90;
  pointer('pointerdown', x, y, marker); pointer('pointermove', x + 10, y); pointer('pointerup', x + 10, y);
  expect(current.locations.L.markers[0].osmAnchor.start.lon).toBeGreaterThan(beforeGeo);
});

it('shows all controls on help-icon hover and hides them when the mouse leaves', () => {
  const button = host.querySelector('[aria-label="Map controls and shortcuts"]');
  act(() => button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
  expect(host.querySelector('[role="tooltip"]').textContent).toContain('Ctrl C');
  expect(host.querySelector('[role="tooltip"]').textContent).toContain('Space');
  act(() => button.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body })));
  expect(host.querySelector('[role="tooltip"]')).toBeNull();
});
