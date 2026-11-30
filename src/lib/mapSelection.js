import { STAGE_W, STAGE_H } from '../data/seed.js';
import { MAP_OVERLAY_COLLECTIONS, anchorMapAnnotation, mapAudienceVisible, mapRows } from './locationAnnotations.js';

export const mapSelectionKey = ref => `${ref.collection}:${ref.id}`;
export const uniqueMapSelection = refs => [...new Map(refs.map(ref => [mapSelectionKey(ref), ref])).values()];
export const mapRecordBounds = row => row.x1 !== undefined
  ? { x: Math.min(row.x1, row.x2), y: Math.min(row.y1, row.y2), w: Math.abs(row.x2 - row.x1), h: Math.abs(row.y2 - row.y1) }
  : { x: row.x, y: row.y, w: row.w || 0, h: row.h || 0 };

export function selectMapBox(location, rect, audience = 'facilitator') {
  return MAP_OVERLAY_COLLECTIONS.flatMap(collection => mapRows(location, collection).filter(row => {
    if (!mapAudienceVisible(row, audience)) return false;
    const b = mapRecordBounds(row);
    return b.x >= rect.x && b.y >= rect.y && b.x + b.w <= rect.x + rect.w && b.y + b.h <= rect.y + rect.h;
  }).map(row => ({ collection, id: row.id })));
}

export function mapSelectionRecords(location, refs) {
  const keys = new Set(refs.map(mapSelectionKey));
  return MAP_OVERLAY_COLLECTIONS.flatMap(collection => mapRows(location, collection).filter(row => keys.has(mapSelectionKey({ collection, id: row.id }))).map(row => ({ collection, row })));
}

export function deleteMapSelection(location, refs) {
  const keys = new Set(refs.map(mapSelectionKey)), patch = {};
  for (const collection of MAP_OVERLAY_COLLECTIONS) {
    if (refs.some(ref => ref.collection === collection)) patch[collection] = mapRows(location, collection).filter(row => !keys.has(mapSelectionKey({ collection, id: row.id })));
  }
  return patch;
}

export function toggleMapSelectionPins(location, refs, osm, size) {
  const records = mapSelectionRecords(location, refs), pin = records.every(({ row }) => row.mapPinned === false);
  const patch = {};
  for (const { collection, row } of records) {
    patch[collection] ||= [...mapRows(location, collection)];
    const index = patch[collection].findIndex(value => value.id === row.id);
    patch[collection][index] = pin ? anchorMapAnnotation({ ...row, mapPinned: true }, osm, size) : { ...row, mapPinned: false, osmAnchor: undefined };
  }
  return { patch, pinned: pin };
}

export function copyMapSelection(location, refs) {
  return JSON.stringify({ format: 'larpcraft-map-selection', version: 1, items: mapSelectionRecords(location, refs) });
}

export function parseMapClipboard(text) {
  try {
    const value = JSON.parse(text);
    if (value?.format !== 'larpcraft-map-selection' || value.version !== 1 || !Array.isArray(value.items) || value.items.length > 2000) return [];
    return value.items.filter(item => {
      if (!MAP_OVERLAY_COLLECTIONS.includes(item.collection) || !item.row || typeof item.row !== 'object') return false;
      const row = item.row, arrow = item.collection === 'arrows';
      if (['name', 'text', 'color'].some(key => row[key] !== undefined && typeof row[key] !== 'string')) return false;
      if (!(arrow ? ['x1', 'y1', 'x2', 'y2'] : ['x', 'y']).every(key => Number.isFinite(row[key]))) return false;
      if (item.collection === 'mapZones' && !['w', 'h'].every(key => Number.isFinite(row[key]) && row[key] >= 0)) return false;
      return item.collection !== 'markers' || (['node', 'item', 'sensor'].includes(row.kind) && typeof row.refId === 'string');
    });
  } catch { return []; }
}

export function pasteMapSelection(location, records, { osm, size, sequence = 1, makeId = () => crypto.randomUUID() }) {
  if (!records.length) return { patch: {}, selection: [] };
  const bounds = records.map(({ row }) => mapRecordBounds(row));
  const minX = Math.min(...bounds.map(b => b.x)), minY = Math.min(...bounds.map(b => b.y));
  const maxX = Math.max(...bounds.map(b => b.x + b.w)), maxY = Math.max(...bounds.map(b => b.y + b.h));
  const shift = (value, min, max, edge) => Math.max(-min, Math.min(value, edge - max));
  const dx = shift(24 / (size.w || 800) * STAGE_W * sequence, minX, maxX, STAGE_W);
  const dy = shift(24 / (size.h || 450) * STAGE_H * sequence, minY, maxY, STAGE_H);
  const patch = {}, selection = [];
  for (const { collection, row } of records) {
    const id = makeId();
    const moved = row.x1 !== undefined ? { ...row, id, x1: row.x1 + dx, y1: row.y1 + dy, x2: row.x2 + dx, y2: row.y2 + dy } : { ...row, id, x: row.x + dx, y: row.y + dy };
    const next = location.mapKind === 'osm' ? anchorMapAnnotation(moved, osm, size) : { ...moved, osmAnchor: undefined };
    patch[collection] ||= [...mapRows(location, collection)]; patch[collection].push(next);
    selection.push({ collection, id });
  }
  return { patch, selection };
}
