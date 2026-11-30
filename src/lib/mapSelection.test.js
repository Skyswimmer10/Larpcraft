import { describe, expect, it } from 'vitest';
import { anchorMapOverlays, mapPointToGeo, projectMapAnnotation } from './locationAnnotations.js';
import { panStreetMap } from './streetMapNavigation.js';
import { copyMapSelection, deleteMapSelection, parseMapClipboard, pasteMapSelection, selectMapBox, toggleMapSelectionPins } from './mapSelection.js';
const osm = { lat: 56.9496, lon: 24.1052, zoom: 16 }, size = { w: 800, h: 450 };
const location = { mapKind: 'osm', osm, markers: [{ id: 'M', kind: 'item', refId: 'I', x: 20, y: 20 }], mapZones: [{ id: 'Z', x: 30, y: 25, w: 20, h: 15, name: 'Zone' }], mapLabels: [{ id: 'L', text: 'Label', x: 40, y: 55 }], arrows: [{ id: 'A', x1: 60, y1: 20, x2: 70, y2: 30 }] };
describe('geographic map selection and clipboard', () => {
  it('anchors legacy markers and both ends of arrows before the camera moves', () => {
    const anchored = anchorMapOverlays(location, osm, size), panned = panStreetMap(osm, 128, 0);
    const marker = projectMapAnnotation(anchored.markers[0], panned, size);
    expect(marker.x).toBeCloseTo(20 - 128 / 800 * 160, 8);
    expect(mapPointToGeo(marker, panned, size).lon).toBeCloseTo(anchored.markers[0].osmAnchor.start.lon, 10);
    const arrow = projectMapAnnotation(anchored.arrows[0], panned, size);
    expect(arrow.x1).toBeCloseTo(60 - 128 / 800 * 160, 8);
    expect(arrow.x2).toBeCloseTo(70 - 128 / 800 * 160, 8);
    expect(location.markers[0]).not.toHaveProperty('osmAnchor');
  });

  it('selects every kind of visible overlay and deletes only the selected map elements', () => {
    const refs = selectMapBox(location, { x: 0, y: 0, w: 100, h: 70 });
    expect(refs).toHaveLength(4);
    const patch = deleteMapSelection(location, refs);
    expect(Object.values(patch).every(rows => rows.length === 0)).toBe(true);
    expect(location.markers).toHaveLength(1);
  });

  it('unpins and repins in the current viewport without a visual jump', () => {
    const anchored = anchorMapOverlays(location, osm, size), refs = [{ collection: 'markers', id: 'M' }];
    const free = toggleMapSelectionPins(anchored, refs, osm, size);
    expect(free.pinned).toBe(false);
    expect(projectMapAnnotation(free.patch.markers[0], panStreetMap(osm, 128, 0), size).x).toBe(20);
    const pinned = toggleMapSelectionPins({ ...anchored, ...free.patch }, refs, osm, size);
    expect(pinned.pinned).toBe(true);
    expect(projectMapAnnotation(pinned.patch.markers[0], osm, size).x).toBeCloseTo(20, 8);
  });

  it('copies a mixed selection with fresh paste IDs and retains layout and entity links', () => {
    const refs = selectMapBox(location, { x: 0, y: 0, w: 100, h: 70 });
    const records = parseMapClipboard(copyMapSelection(location, refs));
    let id = 0;
    const result = pasteMapSelection(location, records, { osm, size, makeId: () => `P${++id}` });
    expect(result.selection).toHaveLength(4);
    expect(result.patch.markers[1]).toMatchObject({ id: 'P3', refId: 'I', mapPinned: true });
    expect(result.patch.arrows[1].x2 - result.patch.arrows[1].x1).toBe(10);
    expect(result.patch.mapZones[1].w).toBe(20);
    expect(new Set(result.selection.map(ref => ref.id)).size).toBe(4);
    expect(parseMapClipboard('ordinary clipboard text')).toEqual([]);
    expect(parseMapClipboard(JSON.stringify({ format: 'larpcraft-map-selection', version: 1, items: [{ collection: 'mapLabels', row: { x: 1, y: 2, text: {} } }] }))).toEqual([]);
  });
});
