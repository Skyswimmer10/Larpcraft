// @vitest-environment jsdom
import React, { act, useReducer, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WojakWorkshop } from './WojakWizard.jsx';
import { makeEmptyProject, makeLibrarySeed } from '../data/seed.js';
import { reducer } from '../state/reducer.js';
import { WOJAK_CHARACTER_ID, WOJAK_GROUP_ID } from '../data/wojak.js';
import { wojakRecord } from '../lib/wojakWizard.js';
let root, host, current, closed, initial;
const library = makeLibrarySeed();
function Harness({ sourceId, targetId }) {
  const [game, dispatch] = useReducer(reducer, initial), [lib, libraryDispatch] = useReducer(reducer, library), [open, setOpen] = useState(true);
  current = game;
  return open && <WojakWorkshop sourceId={sourceId} targetId={targetId} environment={{ game, dispatch, library: lib, libraryDispatch }} onClose={() => { closed = true; setOpen(false); }} />;
}
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  initial = makeEmptyProject('Wojak UI test'); closed = false;
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks(); });
const mount = (sourceId = WOJAK_CHARACTER_ID, targetId) => act(() => root.render(<Harness sourceId={sourceId} targetId={targetId} />));
const dialog = () => [...document.querySelectorAll('dialog')].at(-1);
const click = (name, parent = dialog()) => act(() => { const button = [...parent.querySelectorAll('button')].find(row => row.textContent.trim().replace(/^[◇◈✦]/, '') === name); if (!button) throw new Error('Missing button ' + name); button.click(); });
const lens = name => act(() => [...dialog().querySelectorAll('.wj-lens')].find(row => row.querySelector('b')?.textContent === name).click());
function fill(element, value) {
  act(() => { Object.getOwnPropertyDescriptor(element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(element, value); element.dispatchEvent(new Event('input', { bubbles: true })); });
}
const field = label => [...dialog().querySelectorAll('.wj-field')].find(row => row.querySelector('span')?.textContent === label).querySelector('input,textarea');

it('keeps character creation independent and opens a prelinked relationship side workshop only on request', () => {
  mount(); fill(field('Character name'), 'Mira'); lens('Doomer'); click('notices risks that optimists miss');
  expect(dialog().querySelector('.wj-selected .wj-artwork img').getAttribute('src')).toBe('/images/wojak/doomer.png');
  expect(Object.keys(current.nodes)).toHaveLength(0);
  expect(dialog().querySelector('[aria-label="Live story preview"]').textContent).toContain('Mira notices risks');
  click('Save & explore relationships ↗');
  const character = Object.values(current.nodes).find(node => node.kind === 'character');
  expect(character.title).toBe('Mira'); expect(Object.values(current.nodes).filter(node => node.kind === 'group')).toHaveLength(0);
  expect(document.querySelectorAll('dialog')).toHaveLength(2);
  expect(dialog().getAttribute('aria-label')).toContain('Group Relationship');
  expect(dialog().querySelector('[role="combobox"]').value).toBe('Mira');
  fill(field('Group name'), 'The bridge keepers');
  fill(dialog().querySelectorAll('[role="combobox"]')[1], 'Pax');
  click('Save group + relationships');
  expect(document.querySelectorAll('dialog')).toHaveLength(1);
  expect(Object.values(current.nodes).filter(node => node.kind === 'character')).toHaveLength(2);
  expect(Object.values(current.relationships)).toHaveLength(1);
  expect(wojakRecord(character, WOJAK_CHARACTER_ID).answers.gift).toContain('notices risks');
  click('Close'); expect(closed).toBe(true);
});

it('lets a keyboard user choose an existing character from a partial name', () => {
  initial.nodes = { T: { id: 'T', kind: 'character', title: 'Tomas' } };
  mount(WOJAK_GROUP_ID); lens('Doomer & Bloomer');
  const input = dialog().querySelector('[role="combobox"]'); fill(input, 'Tom');
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })));
  act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  expect(input.value).toBe('Tomas');
  expect(dialog().querySelector('.wj-person-meta').textContent).toContain('Linked character');
});

it('preserves separate archetype answers when changing lenses and supports a custom character', () => {
  mount(); fill(field('Character name'), 'Iva'); lens('Doomer'); click('wants proof that effort can matter');
  lens('Bloomer'); click('wants to make one useful improvement'); lens('Doomer');
  expect(dialog().querySelector('button[aria-pressed="true"]').textContent).toBe('All');
  expect([...dialog().querySelectorAll('.wj-choices button')].find(row => row.textContent.includes('wants proof')).getAttribute('aria-pressed')).toBe('true');
  click('＋ Custom archetype'); fill(field('Your archetype’s outlook'), 'An archivist who collects promises instead of objects'); click('Save character');
  expect(closed).toBe(true);
  const person = Object.values(current.nodes).find(node => node.kind === 'character');
  expect(person.body).toContain('collects promises'); expect(person.body).not.toContain('wants proof');
});

it('develops a new character from a group slot and returns it to the same draft', () => {
  mount(WOJAK_GROUP_ID); lens('Doomer & Bloomer'); fill(field('Group name'), 'The station crew');
  const inputs = dialog().querySelectorAll('[role="combobox"]'); fill(inputs[0], 'Mira');
  act(() => dialog().querySelector('.wj-role-card .wj-person-meta button').click());
  expect(dialog().getAttribute('aria-label')).toBe('Wojak Character Archetypes');
  expect(dialog().querySelector('.wj-selected h3').textContent).toBe('Doomer');
  click('Save character');
  expect(dialog().getAttribute('aria-label')).toContain('Group Relationship');
  expect(dialog().querySelector('[role="combobox"]').value).toBe('Mira');
  expect(dialog().querySelector('.wj-person-meta').textContent).toContain('Linked character');
  fill(dialog().querySelectorAll('[role="combobox"]')[1], 'Pax');
  click('Friction & change'); click('Encouragement feels like dismissal'); click('A small attempt produces a real result');
  expect(dialog().querySelector('[aria-label="Live story preview"]').textContent).toContain('A possible test');
  click('Save group + relationships'); expect(closed).toBe(true);
  expect(Object.values(current.nodes).filter(node => node.kind === 'group')).toHaveLength(1);
  expect(Object.values(current.nodes).filter(node => node.kind === 'character')).toHaveLength(2);
});
