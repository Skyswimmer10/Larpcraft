import { describe, expect, it } from 'vitest';
import { DEFAULT_ITEM_TYPES, migratePhysicalInventory, matchesItemFilters } from './itemTaxonomy.js';
import { makeLibrarySeed, makeProjectSeed, migrateLibrary, migrateProject } from '../data/seed.js';
import { CSV_SCHEMAS } from '../data/csvSchemas.js';
import { parseCsv, toCsv } from './csv.js';
import { importItem } from '../state/bridge.js';

describe('physical prop taxonomy migration', () => {
  it('reclassifies old props without losing identities, links, state, media or custom categories', () => {
    const item = { id: 'I', type: 'artifact', name: 'Red stick', templateId: 'T', description: 'Lightsaber prop', image: { dataUrl: 'photo' }, locationId: 'L', assignedTo: { playerId: 'P' }, sensorReqs: [{ sensorId: 'S' }], mechanicIds: ['M'], availability: 'missing', buildStatus: 'tested', interaction_type: 'active' };
    const old = { items: { I: item, G: { id: 'G', type: 'gadget' }, C: { id: 'C', type: 'clue' }, S: { id: 'S', type: 'status' }, X: { id: 'X', type: 'custom' } }, itemTypes: { artifact: { id: 'artifact', label: 'Artifact' }, custom: { id: 'custom', label: 'My props', color: '#123456' } } };
    const before = JSON.stringify(old);
    const migrated = migratePhysicalInventory(old, { library: true });
    expect(migrated.items.I).toEqual({ ...item, type: 'prop' });
    expect(Object.values(migrated.items).map(i => i.type)).toEqual(['prop', 'electronics', 'document', 'prop', 'custom']);
    expect(migrated.itemTypes.custom).toEqual(old.itemTypes.custom);
    expect(migrated.itemTypes.artifact).toBeUndefined();
    expect(Object.keys(migrated.itemTypes)).toHaveLength(9);
    expect(JSON.stringify(old)).toBe(before);
  });

  it('separates electronic access from physical keys without using a pickup sensor as the category', () => {
    const migrated = migratePhysicalInventory({ items: {
      N: { id: 'N', name: 'NFC key tag', type: 'key' },
      K: { id: 'K', name: 'Brass door key', type: 'key', sensorReqs: [{ sensorId: 'RFID' }] },
      'CHM-A-007': { id: 'CHM-A-007', type: 'artifact' },
      'CHM-G-001': { id: 'CHM-G-001', type: 'gadget' },
      'CHM-G-012': { id: 'CHM-G-012', type: 'gadget' },
    } });
    expect(Object.values(migrated.items).map(i => i.type)).toEqual(['electronics', 'key', 'electronics', 'tool', 'prop']);
  });

  it('migrates actual library/game saves once and does not resurrect deleted categories or overwrite later edits', () => {
    const lib = makeLibrarySeed(), game = makeProjectSeed();
    delete lib.itemTaxonomyVersion; delete game.itemTaxonomyVersion;
    lib.items['LIB-ITM-003'].type = 'gadget'; game.items['CHM-G-012'].type = 'gadget';
    const migratedLib = migrateLibrary(lib), migratedGame = migrateProject(game);
    expect(migratedLib.items['LIB-ITM-003'].type).toBe('prop');
    expect(migratedGame.items['CHM-G-012'].type).toBe('prop');
    delete migratedLib.itemTypes.currency;
    migratedLib.items['LIB-ITM-003'].type = 'tool';
    expect(migrateLibrary(migratedLib).itemTypes.currency).toBeUndefined();
    expect(migrateLibrary(migratedLib).items['LIB-ITM-003'].type).toBe('tool');
    expect(migrateProject(migratedGame)).toEqual(migratedGame);
    expect(Object.keys(makeLibrarySeed().itemTypes)).toEqual(Object.keys(DEFAULT_ITEM_TYPES));
  });
});

describe('physical inventory export and reuse', () => {
  const currency = { kind: 'in-game', origin: 'foreign', name: 'Crown credits', denomination: '5, 10' };
  it('round-trips currency and optional interaction through real CSV serialization', () => {
    const item = { ...CSV_SCHEMAS.items.blank('C'), type: 'currency', interaction_type: 'passive', currency };
    const state = { ...makeProjectSeed(), itemTypes: DEFAULT_ITEM_TYPES, items: { C: item } };
    const schema = CSV_SCHEMAS.items;
    const row = parseCsv(toCsv(schema.headers, schema.toRows(state))).rows[0];
    const result = schema.fromRow(row, state, () => {});
    expect(result.currency).toEqual(currency);
    expect(result.interaction_type).toBe('passive');
    expect(result.type).toBe('currency');
  });

  it('imports legacy CSV categories and preserves new details when older CSV columns are absent', () => {
    const state = { ...makeProjectSeed(), itemTypes: DEFAULT_ITEM_TYPES };
    const row = { id: 'C', name: 'Key card', type: 'artifact', propNotes: 'Magstripe access card' };
    const patch = CSV_SCHEMAS.items.fromRow(row, state, () => {});
    expect(patch.type).toBe('electronics');
    expect(patch).not.toHaveProperty('currency');
    expect(patch).not.toHaveProperty('interaction_type');
    expect({ currency, interaction_type: 'active', ...patch }).toMatchObject({ currency, interaction_type: 'active' });
  });

  it('makes independent game copies of currency metadata when importing a template', () => {
    const lib = makeLibrarySeed(), game = makeProjectSeed();
    lib.items.C = { ...CSV_SCHEMAS.items.blank('C'), name: 'Coins', type: 'currency', currency, interaction_type: 'passive' };
    const imported = importItem(lib, game, 'C');
    const copy = imported.items[imported.createdId];
    expect(copy).toMatchObject({ type: 'currency', currency, interaction_type: 'passive' });
    expect(copy.currency).not.toBe(currency);
    copy.currency.kind = 'real';
    expect(lib.items.C.currency.kind).toBe('in-game');
  });

  it('round-trips physical construction details and a display SKU through CSV without clearing them for older files', () => {
    const item = { ...CSV_SCHEMAS.items.blank('I'), type: 'electronics', code: 'PROP/004', physicalDetails: { electronics: { hardware: 'NFC', payload: 'TAG-123' }, key: { copies: 2 } } };
    const state = { ...makeProjectSeed(), items: { I: item } };
    const schema = CSV_SCHEMAS.items;
    const row = parseCsv(toCsv(schema.headers, schema.toRows(state))).rows[0];
    expect(schema.fromRow(row, state, () => {})).toMatchObject({ code: 'PROP/004', physicalDetails: item.physicalDetails });
    expect(schema.fromRow({ id: 'I', type: 'electronics' }, state, () => {})).not.toHaveProperty('physicalDetails');
  });
});

describe('live prop filters', () => {
  it('combines category, interaction, availability, placement and holder search', () => {
    const item = { id: 'I', name: 'Watch', type: 'electronics', interaction_type: 'active', availability: 'in-use', locationId: 'L', assignedTo: { playerId: 'P' } };
    const filters = { category: 'electronics', interaction: 'active', availability: 'in-use', location: 'L', query: 'Pinky', context: { players: { P: { name: 'Pinky' } } } };
    expect(matchesItemFilters(item, filters)).toBe(true);
    for (const [key, value] of Object.entries({ category: 'wearable', interaction: 'passive', availability: 'missing', location: 'X', query: 'other' })) expect(matchesItemFilters(item, { ...filters, [key]: value })).toBe(false);
    expect(matchesItemFilters({ ...item, interaction_type: '' }, { interaction: '' })).toBe(true);
    expect(matchesItemFilters({ ...item, currency: { name: 'Crown credits' } }, { query: 'crown' })).toBe(true);
  });
});
