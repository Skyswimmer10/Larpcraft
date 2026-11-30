import { MECHANISM_COLLECTIONS } from '../data/mechanismCatalog.js';
import { actionMechanismNodePatch } from '../data/actionMechanics.js';
import { genId } from '../data/csvSchemas.js';

export const collectionPayload = (kind, id) => `catalogue:${kind}|${encodeURIComponent(id)}`;
export const collectionSources = lib => [{ id: 'saved', label: 'My Saved' }, { id: 'board', label: 'Board Games' }, { id: 'outdoor', label: 'Outdoor' }, ...Object.values(lib.mechanicsSources || {}).filter(s => !['board', 'saved', 'outdoor'].includes(s.id))];
export const savedMechanicSource = (record, lib) => collectionSources(lib).some(s => s.id === record.sourceId) ? record.sourceId : 'saved';
export const savedMechanicCategory = record => record.collectionCategoryId || 'unsorted';
export const savedMechanicsForSource = (lib, source) => Object.values(lib.mechStructures || {}).filter(record => record.templateKind !== 'action' && (!record.builtIn || record.savedByUser) && (source === 'saved' || savedMechanicSource(record, lib) === source));
export const catalogueRecords = lib => Object.entries(MECHANISM_COLLECTIONS).filter(([kind]) => kind !== 'outdoor').flatMap(([kind, coll]) => Object.values(lib[coll] || {}).map(record => ({ ...record, kind })));
export const favoritesFirst = (a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite));
export const libraryWithMechanismDraft = (lib, record) => {
  const coll = record && MECHANISM_COLLECTIONS[record.kind];
  return coll ? { ...lib, [coll]: { ...lib[coll], [record.id]: record } } : lib;
};
export const readableColumnCount = (width, preferred = 4) => Math.max(1, Math.min(preferred === 5 ? 5 : 4, Math.floor((width + 10) / 182)));

export const sourceCategories = (lib, source) => Object.values({
  ...(lib.mechanicsSources?.[source]?.categories || {}),
  ...(source === 'outdoor' ? Object.fromEntries(Object.values(lib.outdoorCategories || {}).map(category => [category.id, { id: category.id, label: category.name }])) : {}),
});

export function saveCatalogueMechanic(lib, record) {
  const patch = actionMechanismNodePatch(record);
  if (!patch || !record.label?.trim()) return null;
  const id = genId(lib.mechStructures || {}, 'LIB-SAVED-MECH-');
  return {
    id, name: record.label.trim(), description: record.description || '', templateKind: 'savedMechanism',
    sourceId: record.kind === 'outdoor' ? 'outdoor' : 'board', collectionCategoryId: record.kind === 'outdoor' ? record.categoryId : record.category || record.system || 'unsorted',
    savedByUser: true, catalogueId: record.id, catalogueKind: record.kind,
    image: record.image ? { ...record.image } : null, icon: record.icon, color: record.color,
    nodes: { S1: { id: 'S1', kind: 'mechanic', ...patch, x: 80, y: 80, refs: {} } },
    edges: [], subnodes: {}, frameworks: {}, frames: {}, numberMarkers: {}, titleMarkers: {},
  };
}

export function saveMechanismToLibrary(lib, record) {
  const copy = saveCatalogueMechanic(lib, record);
  return { type: 'BATCH', actions: [
    { type: 'UPDATE_ENTITY', coll: MECHANISM_COLLECTIONS[record.kind], id: record.id, patch: record },
    ...(copy ? [{ type: 'ADD_ENTITY', coll: 'mechStructures', entity: copy }] : []),
  ] };
}
