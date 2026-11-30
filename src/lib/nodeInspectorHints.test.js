import { describe, expect, it } from 'vitest';
import { cleanInspectorInstructionDefaults, migrateInspectorInstructionDefaults, MECHANIC_DESCRIPTION_HINTS } from './nodeInspectorHints.js';
import { MECHANIC_SUBNODE_TYPES, makeEmptyProject, makeLibrarySeed, migrateProject } from '../data/seed.js';
import { mechanicsPayloadToNode } from '../mechanics/palette.js';
import { CSV_SCHEMAS } from '../data/csvSchemas.js';

describe('instructional inspector defaults', () => {
  it('creates mechanics with empty authored fields, keeping hints in catalogue and placeholder metadata', () => {
    const library = makeLibrarySeed();
    expect(library.mechPrimitives['LIB-MPRIM-GOAL'].defaultBody).toBe('');
    expect(library.mechPrimitives['LIB-MPRIM-GOAL'].description).toBe(MECHANIC_DESCRIPTION_HINTS.goal);
    expect(mechanicsPayloadToNode('mech:LIB-MPRIM-GOAL', library).body).toBe('');
    const feedback = mechanicsPayloadToNode('msub:LIB-MSUB-progressiveFeedback', library);
    expect(feedback.body).toBe('');
    expect(feedback.fields.triggerCondition).toBe('');
    expect(feedback.fields.effectDescription).toBe('');
    expect(MECHANIC_SUBNODE_TYPES.progressiveFeedback.fields.find(field => field.key === 'triggerCondition').placeholder).toContain('triggers');
    for (const type of Object.values(MECHANIC_SUBNODE_TYPES)) expect(type.fields.some(field => field.key === 'purpose')).toBe(false);
  });

  it('removes exact legacy factory instructions recursively and preserves authored descriptions, titles and hidden answers', () => {
    const authored = 'After the first lock opens, illuminate the next lock.';
    const game = { ...makeEmptyProject(), taskNodes: { G: { id: 'G', kind: 'mechanic', mechKind: 'goal', title: 'My goal', body: MECHANIC_DESCRIPTION_HINTS.goal, sub: { nodes: {
      P: { id: 'P', kind: 'mechanicSubnode', subnodeKind: 'progressiveFeedback', body: MECHANIC_SUBNODE_TYPES.progressiveFeedback.purpose, fields: { triggerCondition: 'First lock opens', effectDescription: authored } },
    } } }, H: { id: 'H', kind: 'mechanicSubnode', subnodeKind: 'failSafeScaffolding', body: authored, fields: { easierAlternativeEnabled: false, easierAlternativePath: 'Use the spare clue', skipEnabled: false, skipCondition: 'Lose a point' } } } };
    const before = JSON.stringify(game), migrated = migrateProject(game);
    expect(migrated.taskNodes.G.body).toBe('');
    expect(migrated.taskNodes.G.title).toBe('My goal');
    expect(migrated.taskNodes.G.sub.nodes.P.body).toBe('');
    expect(migrated.taskNodes.G.sub.nodes.P.fields.effectDescription).toBe(authored);
    expect(migrated.taskNodes.H.body).toBe(authored);
    expect(migrated.taskNodes.H.fields).toEqual(game.taskNodes.H.fields);
    expect(JSON.stringify(game)).toBe(before);
    expect(migrateInspectorInstructionDefaults(migrated)).toEqual(migrated);
  });

  it('never exports known instruction strings as authored mechanic descriptions', () => {
    const game = { ...makeEmptyProject(), taskNodes: { G: { id: 'G', title: 'Goal', kind: 'mechanic', mechKind: 'goal', body: MECHANIC_DESCRIPTION_HINTS.goal } } };
    expect(CSV_SCHEMAS.taskNodes.toRows(game)[0].description).toBe('');
    const custom = { ...game.taskNodes.G, body: 'Find the key and return it.' };
    expect(cleanInspectorInstructionDefaults(custom).body).toBe(custom.body);
  });
});
