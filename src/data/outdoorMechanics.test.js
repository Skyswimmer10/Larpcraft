import { describe, expect, it } from 'vitest';
import catalog from './outdoorCatalog.json';
import { makeOutdoorLibrary, makeLegacyOutdoorLibrary, outdoorBrowserRecords } from './outdoorMechanics.js';
import { makeLibrarySeed, migrateLibrary } from './seed.js';
import { mechanicsPayloadToNode } from '../mechanics/palette.js';
import { collectionPayload, saveCatalogueMechanic, savedMechanicsForSource } from '../mechanics/collections.js';
import { reducer } from '../state/reducer.js';
import { existsSync } from 'node:fs';
import { OUTDOOR_ARTWORK, OUTDOOR_ARTWORK_BATCH_2, OUTDOOR_ARTWORK_BATCH_3, OUTDOOR_ARTWORK_BATCH_4, OUTDOOR_ARTWORK_BATCH_5, OUTDOOR_ARTWORK_BATCH_6, OUTDOOR_ARTWORK_BATCH_7 } from './outdoorArtwork.js';

describe('complete Outdoor catalogue', () => {
  it('attaches a bundled illustration to every catalogue mechanic', () => {
    const library = makeOutdoorLibrary();
    expect(Object.keys(OUTDOOR_ARTWORK)).toHaveLength(575);
    expect(Object.values(library.outdoorActions).filter(action => action.image?.dataUrl)).toHaveLength(575);
    for (const [id, filename] of Object.entries(OUTDOOR_ARTWORK)) {
      expect(library.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${filename}.webp`);
      expect(existsSync(new URL(`../../public/images/outdoor/${filename}.webp`, import.meta.url))).toBe(true);
    }
  });

  it('backfills old libraries without replacing uploads or restoring deleted entries and removed images', () => {
    const old = { ...makeLibrarySeed(), rev: 41 };
    for (const id of Object.keys(OUTDOOR_ARTWORK)) old.outdoorActions[id].image = null;
    const upload = { kind: 'upload', name: 'My rope setup', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.RT1.image = upload;
    old.outdoorActions.RT2.playerActions = 'My pouring rules';
    delete old.outdoorActions.BG3;
    const updated = migrateLibrary(old);
    expect(updated.outdoorActions.RT1.image).toEqual(upload);
    expect(updated.outdoorActions.RT2.image.dataUrl).toContain('rt2-rope-tilt-pour.webp');
    expect(updated.outdoorActions.RT2.playerActions).toBe('My pouring rules');
    expect(updated.outdoorActions.BG3).toBeUndefined();
    updated.outdoorActions.RT2.image = null;
    expect(migrateLibrary(updated).outdoorActions.RT2.image).toBeNull();
  });

  it('adds only the second batch to revision 42 libraries and preserves earlier image removals', () => {
    const old = { ...makeLibrarySeed(), rev: 42 };
    expect(OUTDOOR_ARTWORK_BATCH_2).toHaveLength(20);
    for (const id of OUTDOOR_ARTWORK_BATCH_2) old.outdoorActions[id].image = null;
    old.outdoorActions.RT1.image = null;
    const upload = { kind: 'upload', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.CP1.image = upload;
    delete old.outdoorActions.PL2;
    const updated = migrateLibrary(old);
    expect(updated.outdoorActions.RT1.image).toBeNull();
    expect(updated.outdoorActions.CP1.image).toEqual(upload);
    expect(updated.outdoorActions.PL2).toBeUndefined();
    for (const id of OUTDOOR_ARTWORK_BATCH_2.filter(id => !['CP1', 'PL2'].includes(id))) {
      expect(updated.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${OUTDOOR_ARTWORK[id]}.webp`);
    }
    updated.outdoorActions.PR2.image = null;
    expect(migrateLibrary(updated).outdoorActions.PR2.image).toBeNull();
    expect(old.outdoorActions.PR2.image).toBeNull();
  });

  it('adds only the third batch to revision 43 libraries, preserving all earlier image removals', () => {
    const old = { ...makeLibrarySeed(), rev: 43 };
    expect(OUTDOOR_ARTWORK_BATCH_3).toHaveLength(20);
    for (const id of OUTDOOR_ARTWORK_BATCH_3) old.outdoorActions[id].image = null;
    old.outdoorActions.RT1.image = null;
    old.outdoorActions.CP1.image = null;
    const upload = { kind: 'upload', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.RT4.image = upload;
    delete old.outdoorActions.PL7;
    const updated = migrateLibrary(old);
    expect(updated.outdoorActions.RT1.image).toBeNull();
    expect(updated.outdoorActions.CP1.image).toBeNull();
    expect(updated.outdoorActions.RT4.image).toEqual(upload);
    expect(updated.outdoorActions.PL7).toBeUndefined();
    for (const id of OUTDOOR_ARTWORK_BATCH_3.filter(id => !['RT4', 'PL7'].includes(id))) {
      expect(updated.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${OUTDOOR_ARTWORK[id]}.webp`);
    }
    updated.outdoorActions.WL4.image = null;
    expect(migrateLibrary(updated).outdoorActions.WL4.image).toBeNull();
    expect(old.outdoorActions.WL4.image).toBeNull();
  });

  it('adds only the fourth batch to revision 44 libraries and preserves previous removals and uploads', () => {
    const old = { ...makeLibrarySeed(), rev: 44 };
    expect(OUTDOOR_ARTWORK_BATCH_4).toHaveLength(50);
    expect(new Set(OUTDOOR_ARTWORK_BATCH_4).size).toBe(50);
    for (const id of OUTDOOR_ARTWORK_BATCH_4) old.outdoorActions[id].image = null;
    for (const id of ['RT1', 'CP1', 'RT4']) old.outdoorActions[id].image = null;
    const upload = { kind: 'upload', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.RT7.image = upload;
    delete old.outdoorActions.CX4;
    const updated = migrateLibrary(old);
    for (const id of ['RT1', 'CP1', 'RT4']) expect(updated.outdoorActions[id].image).toBeNull();
    expect(updated.outdoorActions.RT7.image).toEqual(upload);
    expect(updated.outdoorActions.CX4).toBeUndefined();
    for (const id of OUTDOOR_ARTWORK_BATCH_4.filter(id => !['RT7', 'CX4'].includes(id))) {
      expect(updated.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${OUTDOOR_ARTWORK[id]}.webp`);
    }
    updated.outdoorActions.WL9.image = null;
    expect(migrateLibrary(updated).outdoorActions.WL9.image).toBeNull();
    expect(old.outdoorActions.WL9.image).toBeNull();
  });

  it('adds only the fifth batch to revision 45 libraries, preserving removals, uploads and deleted activities', () => {
    const old = { ...makeLibrarySeed(), rev: 45 };
    expect(OUTDOOR_ARTWORK_BATCH_5).toHaveLength(100);
    expect(new Set(OUTDOOR_ARTWORK_BATCH_5).size).toBe(100);
    for (const id of OUTDOOR_ARTWORK_BATCH_5) old.outdoorActions[id].image = null;
    for (const id of ['RT1', 'CP1', 'RT4', 'RT7']) old.outdoorActions[id].image = null;
    const upload = { kind: 'upload', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.RT10.image = upload;
    delete old.outdoorActions.BS18;
    const updated = migrateLibrary(old);
    for (const id of ['RT1', 'CP1', 'RT4', 'RT7']) expect(updated.outdoorActions[id].image).toBeNull();
    expect(updated.outdoorActions.RT10.image).toEqual(upload);
    expect(updated.outdoorActions.BS18).toBeUndefined();
    for (const id of OUTDOOR_ARTWORK_BATCH_5.filter(id => !['RT10', 'BS18'].includes(id))) {
      expect(updated.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${OUTDOOR_ARTWORK[id]}.webp`);
    }
    updated.outdoorActions.WL11.image = null;
    expect(migrateLibrary(updated).outdoorActions.WL11.image).toBeNull();
    expect(old.outdoorActions.WL11.image).toBeNull();
  });

  it('adds only the sixth batch to revision 46 libraries without replacing uploads or restoring removed images or activities', () => {
    const old = { ...makeLibrarySeed(), rev: 46 };
    expect(OUTDOOR_ARTWORK_BATCH_6).toHaveLength(200);
    expect(new Set(OUTDOOR_ARTWORK_BATCH_6).size).toBe(200);
    for (const id of OUTDOOR_ARTWORK_BATCH_6) old.outdoorActions[id].image = null;
    const earlier = ['RT1', 'CP1', 'RT4', 'RT7', 'RT10'];
    for (const id of earlier) old.outdoorActions[id].image = null;
    const upload = { kind: 'upload', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.RT3.image = upload;
    old.outdoorActions.PL3.playerActions = 'My puzzle instructions';
    delete old.outdoorActions.CX14;
    const updated = migrateLibrary(old);
    for (const id of earlier) expect(updated.outdoorActions[id].image).toBeNull();
    expect(updated.outdoorActions.RT3.image).toEqual(upload);
    expect(updated.outdoorActions.CX14).toBeUndefined();
    expect(updated.outdoorActions.PL3.playerActions).toBe('My puzzle instructions');
    for (const id of OUTDOOR_ARTWORK_BATCH_6.filter(id => !['RT3', 'CX14'].includes(id))) {
      expect(updated.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${OUTDOOR_ARTWORK[id]}.webp`);
    }
    updated.outdoorActions.RT6.image = null;
    expect(migrateLibrary(updated).outdoorActions.RT6.image).toBeNull();
    expect(old.outdoorActions.RT6.image).toBeNull();
  });

  it('completes revision 47 catalogues with the final batch while preserving user artwork, edits, removals and deleted activities', () => {
    const old = { ...makeLibrarySeed(), rev: 47 };
    expect(OUTDOOR_ARTWORK_BATCH_7).toHaveLength(175);
    expect(new Set(OUTDOOR_ARTWORK_BATCH_7).size).toBe(175);
    for (const id of OUTDOOR_ARTWORK_BATCH_7) old.outdoorActions[id].image = null;
    const earlier = ['RT1', 'CP1', 'RT4', 'RT7', 'RT10', 'RT3'];
    for (const id of earlier) old.outdoorActions[id].image = null;
    const upload = { kind: 'upload', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorActions.TB21.image = upload;
    old.outdoorActions.CX15.playerActions = 'My team introduction';
    delete old.outdoorActions.CX34;
    const updated = migrateLibrary(old);
    for (const id of earlier) expect(updated.outdoorActions[id].image).toBeNull();
    expect(updated.outdoorActions.TB21.image).toEqual(upload);
    expect(updated.outdoorActions.CX34).toBeUndefined();
    expect(updated.outdoorActions.CX15.playerActions).toBe('My team introduction');
    for (const id of OUTDOOR_ARTWORK_BATCH_7.filter(id => !['TB21', 'CX34'].includes(id))) {
      expect(updated.outdoorActions[id].image.dataUrl).toBe(`/images/outdoor/${OUTDOOR_ARTWORK[id]}.webp`);
    }
    updated.outdoorActions.KU24.image = null;
    expect(migrateLibrary(updated).outdoorActions.KU24.image).toBeNull();
    expect(old.outdoorActions.KU24.image).toBeNull();
  });

  it('imports all 575 unique mechanics in exactly the 22 PDF families', () => {
    const library = makeOutdoorLibrary();
    expect(Object.keys(library.outdoorActions)).toHaveLength(575);
    expect(Object.keys(library.outdoorCategories)).toHaveLength(22);
    for (const family of catalog.categories) expect(Object.values(library.outdoorActions).filter(action => action.categoryId === family.id)).toHaveLength(family.expected);
    expect(catalog.actions.filter(action => action.sourceLinks.length)).toHaveLength(524);
    for (const action of outdoorBrowserRecords(library)) {
      expect(action.label).toBeTruthy(); expect(action.playerActions).toBeTruthy(); expect(action.safety).toBeTruthy();
      for (const url of action.sourceLinks) expect(url).toMatch(/^https?:\/\//);
    }
  });

  it('upgrades the first six examples and preserves user text, images and custom categories', () => {
    const old = { ...makeLibrarySeed(), ...makeLegacyOutdoorLibrary(), rev: 40 };
    old.outdoorActions.BG1.name = 'My route'; old.outdoorActions.BG1.description = 'My instructions'; old.outdoorActions.BG1.rules = 'My rule';
    old.outdoorActions.BG1.image = { kind: 'photo', dataUrl: 'data:image/png;base64,eA==' };
    old.outdoorCategories.mine = { id: 'mine', name: 'My activities' };
    old.outdoorActions.MINE = { id: 'MINE', name: 'My action', categoryId: 'mine' };
    const upgraded = migrateLibrary(old);
    expect(Object.keys(upgraded.outdoorActions)).toHaveLength(576);
    expect(upgraded.outdoorActions.BG1).toMatchObject({ name: 'My route', label: 'My route', playerActions: 'My instructions', gameRules: 'My rule', image: old.outdoorActions.BG1.image });
    expect(upgraded.outdoorActions.RT1.props).toContain('Bucket');
    expect(upgraded.outdoorCategories.mine.name).toBe('My activities');
    expect(upgraded.outdoorCategories.balance).toBeUndefined();
    expect(migrateLibrary({ ...upgraded, outdoorActions: {} }).outdoorActions).toEqual({});
  });

  it('creates independent canvas copies retaining the props, safety, variations and sources', () => {
    const library = makeLibrarySeed();
    const action = library.outdoorActions.RT1;
    const node = mechanicsPayloadToNode(collectionPayload('outdoor', action.id), library);
    expect(node).toMatchObject({ mechKind: 'actionMechanism', mechanismKind: 'outdoor', title: action.label, props: action.props, safety: action.safety });
    expect(node.sourceLinks).toEqual(action.sourceLinks);
    expect(node.image).toEqual(action.image);
    node.image.dataUrl = '/my-game-image.webp';
    expect(action.image.dataUrl).toContain('rt1-multi-rope-bucket-suspension.webp');
    node.sourceLinks.push('https://example.com/game-copy'); node.variations.push('Own variation');
    expect(action.sourceLinks).not.toContain('https://example.com/game-copy');
    expect(action.variations).not.toContain('Own variation');
  });

  it('only places explicitly saved copies in My Saved and retains their original source', () => {
    const library = makeLibrarySeed();
    const source = library.outdoorActions.RT1;
    expect(savedMechanicsForSource(library, 'saved')).toHaveLength(0);
    const copy = saveCatalogueMechanic(library, { ...source, label: 'My bucket variation' });
    const saved = reducer(library, { type: 'ADD_ENTITY', coll: 'mechStructures', entity: copy });
    expect(savedMechanicsForSource(saved, 'saved')).toHaveLength(1);
    expect(copy.nodes.S1.image).toEqual(source.image);
    expect(copy).toMatchObject({ savedByUser: true, sourceId: 'outdoor' });
    expect(source.label).not.toBe('My bucket variation');
    const gameCopy = mechanicsPayloadToNode(`template:${copy.id}`, saved);
    expect(gameCopy.sub.nodes.S1.safety).toBe(source.safety);
    gameCopy.sub.nodes.S1.sourceLinks.push('https://example.com/changed');
    expect(copy.nodes.S1.sourceLinks).not.toContain('https://example.com/changed');
    expect(saveCatalogueMechanic(saved, source).id).not.toBe(copy.id);
    const board = Object.values(library.actionPatternMechanisms)[0];
    const boardCopy = saveCatalogueMechanic(saved, board);
    const mixed = reducer(saved, { type: 'ADD_ENTITY', coll: 'mechStructures', entity: boardCopy });
    expect(savedMechanicsForSource(mixed, 'saved').map(record => record.sourceId)).toEqual(['outdoor', 'board']);
  });
});
