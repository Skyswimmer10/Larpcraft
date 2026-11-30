// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocationStageEditor } from './LocationStage.jsx';
import { makeEmptyProject } from '../data/seed.js';
import { reducer } from '../state/reducer.js';
import { panStreetMap } from '../lib/streetMapNavigation.js';

let host, root, current;
const click = name => act(() => [...host.querySelectorAll('button')].find(button => button.textContent === name).click());
const key = (target, value) => { const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }); act(() => target.dispatchEvent(event)); return event; };
const wheel = deltaY => { const event = new WheelEvent('wheel', { deltaY, clientX: 610, clientY: 120, bubbles: true, cancelable: true }); act(() => host.querySelector('.stage').dispatchEvent(event)); return event; };
const pointer = (type, x, y, button = 1) => {
  const event = new MouseEvent(type, { clientX: x, clientY: y, button, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'pointerId', { value: 7 });
  act(() => host.querySelector('.stage').dispatchEvent(event));
  return event;
};
const typeCoordinates = value => act(() => {
  const input = host.querySelector('dialog input');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = () => act(() => host.querySelector('dialog form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

function Harness() {
  const [game, setGame] = useState({ ...makeEmptyProject(), locations: { L: { id: 'L', name: 'Site', mapKind: 'osm', osm: { lat: 56.9496, lon: 24.1052, zoom: 16 }, markers: [], arrows: [], sensorIds: [] } } });
  current = game.locations.L;
  return <><input aria-label="Inspector text" /><LocationStageEditor game={game} location={current} dispatch={action => setGame(old => reducer(old, action))} onSelect={() => {}} /></>;
}
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 10, y: 20, left: 10, top: 20, width: 800, height: 400, right: 810, bottom: 420 });
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.hasPointerCapture = () => true;
  HTMLElement.prototype.releasePointerCapture = vi.fn();
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  act(() => root.render(<Harness />));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('street map keyboard, wheel and coordinates', () => {
  it('replaces button navigation, scopes arrow keys to the map and zooms at the pointer', () => {
    expect(host.querySelectorAll('.osmctl button')).toHaveLength(1);
    const stage = host.querySelector('.stage');
    expect(stage.tabIndex).toBe(0);
    expect(key(stage, 'ArrowRight').defaultPrevented).toBe(true);
    expect(current.osm.lon).toBeGreaterThan(24.1052);
    const prior = { ...current.osm };
    expect(key(host.querySelector('input'), 'ArrowLeft').defaultPrevented).toBe(false);
    expect(current.osm).toEqual(prior);
    expect(wheel(-100).defaultPrevented).toBe(true);
    expect(current.osm.zoom).toBe(17);
    expect(current.osm.lon).toBeGreaterThan(prior.lon);
    wheel(100);
    expect(current.osm.zoom).toBe(16);
    expect(current.osm.lon).toBeCloseTo(prior.lon, 10);
  });

  it('centers only valid submitted coordinates and supports cancelling without writing', () => {
    click('Set coordinates…');
    expect(host.querySelector('dialog').open).toBe(true);
    const before = { ...current.osm };
    typeCoordinates('90, 24'); submit();
    expect(host.querySelector('[role="alert"]').textContent).toContain('Latitude');
    expect(current.osm).toEqual(before);
    key(host.querySelector('dialog input'), 'ArrowUp');
    expect(current.osm).toEqual(before);
    typeCoordinates('57.25, 25.5'); submit();
    expect(current.osm).toEqual({ lat: 57.25, lon: 25.5, zoom: 16 });
    expect(host.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('.stage'));
    click('Set coordinates…'); typeCoordinates('58, 26'); click('Cancel');
    expect(current.osm).toEqual({ lat: 57.25, lon: 25.5, zoom: 16 });
  });

  it('grabs the map with the middle mouse button, previews movement and saves the final camera on release', () => {
    const before = { ...current.osm };
    expect(pointer('pointerdown', 410, 220).defaultPrevented).toBe(true);
    pointer('pointermove', 510, 260);
    expect(host.querySelector('.stage').classList.contains('map-panning')).toBe(true);
    expect(current.osm).toEqual(before);
    pointer('pointerup', 510, 260);
    const expected = panStreetMap(before, -100, -40);
    expect(current.osm.lat).toBeCloseTo(expected.lat, 10);
    expect(current.osm.lon).toBeCloseTo(expected.lon, 10);
    expect(host.querySelector('.stage').classList.contains('map-panning')).toBe(false);
    expect(HTMLElement.prototype.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(key(host.querySelector('.stage'), 'ArrowRight').defaultPrevented).toBe(true);
  });

  it('cancels an interrupted middle drag without saving and leaves schematic dragging unchanged', () => {
    const before = { ...current.osm };
    pointer('pointerdown', 410, 220); pointer('pointermove', 530, 290); pointer('pointercancel', 530, 290);
    expect(current.osm).toEqual(before);
    expect(host.querySelector('.stage').classList.contains('map-panning')).toBe(false);
    click('Room schematic');
    pointer('pointerdown', 410, 220); pointer('pointermove', 530, 290); pointer('pointerup', 530, 290);
    expect(current.osm).toEqual(before);
  });

  it('leaves schematic and player-preview interaction unchanged', () => {
    click('Room schematic');
    const before = { ...current.osm };
    expect(wheel(-100).defaultPrevented).toBe(false);
    expect(key(host.querySelector('.stage'), 'ArrowRight').defaultPrevented).toBe(false);
    expect(current.osm).toEqual(before);
    click('Street map'); click('Player preview');
    expect(wheel(-100).defaultPrevented).toBe(false);
    expect(current.osm).toEqual(before);
  });
});
