import { describe, expect, it } from 'vitest';
import { locationCategoryLabel, locationMarkerMeta } from './physicalLocations.js';
import { makeEmptyProject, makeLibrarySeed } from '../data/seed.js';
import { importLocation } from '../state/bridge.js';
import { CSV_SCHEMAS } from '../data/csvSchemas.js';

describe('physical location categories and markers', () => {
  it('keeps custom categories and does not infer indoor/outdoor from the selected map layer', () => {
    expect(locationCategoryLabel({ category: 'indoor', mapKind: 'osm' })).toBe('Indoor');
    expect(locationCategoryLabel({ category: 'outdoor', mapKind: 'schematic' })).toBe('Outdoor');
    expect(locationCategoryLabel({ category: 'Vehicle' })).toBe('Vehicle');
    expect(locationCategoryLabel({})).toBe('Not specified');
  });

  it('distinguishes narrative subtypes with icons while using consistent system-group colors', () => {
    const game = { items: { I: { name: 'Stick' } }, sensors: { S: { id: 'S', kind: 'NFC' } }, nodes: { C: { title: 'Nera', kind: 'character', color: '#orange' }, G: { title: 'Guild', kind: 'group' }, L: { title: 'Chapel', kind: 'storyLocation' }, I: { title: 'Lightsaber', kind: 'item' } } };
    const meta = (kind, refId) => locationMarkerMeta({ kind, refId }, game);
    expect(meta('node', 'C').icon).toBe('user');
    expect(meta('node', 'G').icon).toBe('users');
    expect(meta('node', 'I').icon).toBe('box');
    expect(meta('sensor', 'S').icon).toBe('radar');
    expect(meta('node', 'C').color).toBe(meta('node', 'L').color);
    expect(new Set([meta('node', 'C').color, meta('node', 'G').color, meta('sensor', 'S').color]).size).toBe(3);
    expect(meta('item', 'I').name).toBe('Stick');
    expect(meta('node', 'missing')).toBeNull();
  });

  it('copies category and schematic from a location template while starting game placement independently', () => {
    const library = makeLibrarySeed(), game = makeEmptyProject();
    library.locations.L = { id: 'L', name: 'Hall', category: 'indoor', notes: 'A large hall', schematic: { dataUrl: 'drawing', name: 'plan.png' } };
    const result = importLocation(library, game, 'L');
    const copy = result.locations[result.createdId];
    expect(copy).toMatchObject({ category: 'indoor', notes: 'A large hall', schematic: { name: 'plan.png' }, markers: [], sensorIds: [] });
    expect(copy.schematic).not.toBe(library.locations.L.schematic);
  });

  it('round-trips category and Description through CSV and accepts legacy Notes without clearing category', () => {
    const game = { ...makeEmptyProject(), locations: { L: { id: 'L', name: 'Forest', category: 'outdoor', notes: 'A clearing', sensorIds: [] } } };
    const schema = CSV_SCHEMAS.locations;
    const row = schema.toRows(game)[0];
    expect(row.description).toBe('A clearing');
    expect(schema.fromRow(row, game, () => {})).toMatchObject({ category: 'outdoor', notes: 'A clearing' });
    expect(schema.fromRow({ name: 'Forest', notes: 'Older description' }, game, () => {})).not.toHaveProperty('category');
  });
});
