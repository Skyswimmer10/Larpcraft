import { describe, expect, it } from 'vitest';
import { WOJAK_ARCHETYPES, WOJAK_CHARACTER_FIELDS, WOJAK_CHARACTER, WOJAK_CHARACTER_ID, WOJAK_GROUP_ID, WOJAK_PATTERNS, wojakCharacterSummary } from '../data/wojak.js';
import { makeEmptyProject, makeLibrarySeed } from '../data/seed.js';
import { reducer } from '../state/reducer.js';
import { undoableReducer } from '../state/store.jsx';
import { buildWojakCharacter, buildWojakGroup, initialWojakGroup, wojakCharacters, wojakRecord, wojakGroupPreview } from './wojakWizard.js';
import { savedWizardSession } from './narrativeMemory.js';
import { wizardLibraryRecord, narrativeSources } from './narrativeWizard.js';
import { relationshipCanvasEdges, relationshipsFor } from './relationships.js';
import { WOJAK_ARTWORK } from '../data/wojak.js';
import { existsSync } from 'node:fs';
const scope = { coll: 'nodes' }, ref = nodeId => ({ coll: 'nodes', parentPath: [], nodeId });
const game = () => ({ ...makeEmptyProject(), nodes: { C: { id: 'C', kind: 'character', title: 'Mira', body: 'Independent earlier writing.', x: 100, y: 100 }, D: { id: 'D', kind: 'concept', title: 'Nested scene', sub: { nodes: { C: { id: 'C', kind: 'character', title: 'Nested person' } }, edges: [] } }, Q: { id: 'Q', kind: 'character', title: 'Question', characterInput: {} } } });
const draft = () => ({ title: 'The bridge keepers', answers: { pattern: 'hope', friction: 'Encouragement feels like dismissal', trigger: 'A small attempt produces a real result' }, participants: { skeptic: { name: 'Mira', ref: ref('C'), need: 'honesty' }, hopeful: { name: 'Pax', need: 'one useful action' } } });

describe('Wojak authoring framework integration', () => {
  it('registers two independent frameworks and supplies distinct guidance across the catalogue', () => {
    const sources = narrativeSources(makeLibrarySeed()).filter(row => [WOJAK_CHARACTER_ID, WOJAK_GROUP_ID].includes(row.source.id));
    expect(sources).toHaveLength(2);
    expect(sources.find(row => row.source.id === WOJAK_CHARACTER_ID).guidance.best).toEqual(['character']);
    expect(WOJAK_ARCHETYPES).toHaveLength(21);
    for (const lens of WOJAK_ARCHETYPES) for (const field of WOJAK_CHARACTER_FIELDS) expect(new Set(lens[field.key]).size).toBeGreaterThanOrEqual(3);
    expect(new Set(WOJAK_PATTERNS.map(row => row.size))).toEqual(new Set(['Dyad', 'Triad', 'Group']));
    expect(wojakCharacterSummary({ title: 'Mira', answers: {} })).toBe('');
    expect(Object.values(WOJAK_ARTWORK)).toHaveLength(17);
    for (const art of Object.values(WOJAK_ARTWORK)) {
      expect(existsSync('public' + art.file), art.file).toBe(true);
      expect(art.sourceUrl).toMatch(/^https:\/\/drive.google.com\//);
    }
  });
  it('adds and revises a character lens without duplicating the character or erasing earlier writing', () => {
    let state = game();
    const first = buildWojakCharacter(state, { targetId: 'C', title: 'Mira', answers: { archetype: 'Doomer', want: WOJAK_ARCHETYPES.find(row => row.id === 'doomer').want[0] } });
    state = reducer(state, first.action);
    expect(state.nodes.C.body).toContain('Independent earlier writing.');
    expect(state.nodes.C.body).toContain('Mira expects disappointment');
    expect(state.nodes.C.narrativeWizard.answers.archetype).toBe('Doomer');
    const edited = buildWojakCharacter(state, { targetId: 'C', title: 'Mira', answers: { archetype: 'Doomer', gift: 'maintains the bridge in secret' } });
    state = reducer(state, edited.action);
    expect(state.nodes.C.body).toContain('maintains the bridge in secret');
    expect(wojakRecord(state.nodes.C, WOJAK_CHARACTER_ID).sessionId).toBe(first.node.narrativeWizard.sessionId);
    expect(state.nodes.C.narrativeWizardHistory.filter(row => row.sourceId === WOJAK_CHARACTER_ID)).toHaveLength(1);
    expect(savedWizardSession(state.nodes.C, {}, state.nodes.C.narrativeWizard).answers.gift).toBe('maintains the bridge in secret');
  });
  it('seeds a relationship branch from a single character without creating a group prematurely', () => {
    const state = game(), anchor = { name: 'Mira', ref: ref('C'), archetype: 'Doomer' };
    const branch = initialWojakGroup('hope', anchor);
    expect(branch.participants.skeptic.ref).toEqual(ref('C'));
    expect(branch.participants.hopeful).toBeUndefined();
    expect(Object.values(state.nodes).some(row => row.kind === 'group')).toBe(false);
    expect(wojakGroupPreview(state, branch)).toContain('Mira: The skeptic');
  });
  it('saves an existing/new dyad and a shared relationship in one undoable operation', () => {
    const before = game(), result = buildWojakGroup(before, { id: 'G', draft: draft(), makeId: prefix => prefix + '-TEST' });
    let history = undoableReducer({ present: before, past: [], undoGroup: null }, result.action), state = history.present;
    expect(state.nodes.C.title).toBe('Mira');
    expect(state.nodes['WOJAK-CHAR-TEST'].title).toBe('Pax');
    expect(state.nodes.G.kind).toBe('group');
    expect(state.nodes.G.groupFacts.members).toHaveLength(2);
    const relations = Object.values(state.relationships);
    expect(relations).toHaveLength(1);
    expect(relationshipsFor(state, ref('C'))[0].description).toContain('Pax');
    expect(relationshipsFor(state, ref('WOJAK-CHAR-TEST'))[0].description).toContain('Mira');
    expect(relationshipCanvasEdges(state, scope, state.nodes)).toHaveLength(1);
    expect(state.nodes.C.body).toBe(before.nodes.C.body);
    state = undoableReducer(history, { type: 'UNDO' }).present;
    expect(state.nodes.G).toBeUndefined(); expect(state.nodes['WOJAK-CHAR-TEST']).toBeUndefined();
    expect(state.relationships).toEqual(before.relationships);
  });
  it('reopens assignments, updates the same connection and protects hand-written relationship prose', () => {
    let state = game(), result = buildWojakGroup(state, { id: 'G', draft: draft() }); state = reducer(state, result.action);
    const relation = Object.values(state.relationships)[0];
    state = reducer(state, { type: 'UPDATE_ENTITY', coll: 'relationships', id: relation.id, patch: { description: 'My own relationship prose.' } });
    const record = wojakRecord(state.nodes.G, WOJAK_GROUP_ID), next = { ...record.wojakDraft, answers: { ...record.answers, possibility: 'They cooperate without sharing the same outlook' } };
    result = buildWojakGroup(state, { targetId: 'G', draft: next }); state = reducer(state, result.action);
    expect(Object.values(state.relationships)).toHaveLength(1);
    expect(state.relationships[relation.id].description).toBe('My own relationship prose.');
    expect(state.relationships[relation.id].pendingDescription).toContain('cooperate');
    expect(state.nodes.G.groupFacts.members).toHaveLength(2);
    expect(wojakRecord(state.nodes.G, WOJAK_GROUP_ID).wojakDraft.participants.hopeful.ref).toBeTruthy();
    expect(savedWizardSession(state.nodes.G, {}).answers.possibility).toContain('cooperate');
  });
  it('keeps nested profiles distinct and rejects missing or duplicate cast assignments', () => {
    const state = game(), people = wojakCharacters(state);
    expect(people.map(person => person.name)).toEqual(['Mira', 'Nested person']);
    const d = draft(); d.participants.hopeful = { name: 'Nested person', ref: { coll: 'nodes', parentPath: ['D'], nodeId: 'C' } };
    const next = reducer(state, buildWojakGroup(state, { id: 'G', draft: d }).action);
    expect(next.nodes.G.groupFacts.members[1].ref.path).toEqual(['D', 'C']);
    expect(next.nodes.D.sub.nodes.C.title).toBe('Nested person');
    d.participants.hopeful.ref = ref('C'); expect(() => buildWojakGroup(state, { id: 'G', draft: d })).toThrow('different character');
    d.participants.hopeful.ref = ref('missing'); expect(() => buildWojakGroup(state, { id: 'G', draft: d })).toThrow('unavailable');
  });
  it('detaches live cast references in a reusable library template', () => {
    const state = game(), result = buildWojakGroup(state, { id: 'G', draft: draft() });
    const template = wizardLibraryRecord(result.node, 'LIB-G').entity.template;
    expect(template.groupFacts.members.every(row => row.ref === null)).toBe(true);
    expect(Object.values(template.narrativeWizard.wojakDraft.participants).every(row => row.ref === null)).toBe(true);
    expect(template.narrativeWizard.wojakDraft.participants.skeptic.name).toBe('Mira');
    expect(template.narrativeWizard.sourceId).toBe(WOJAK_GROUP_ID);
  });
});
