// Physical inventory only. Story Items have their own narrative classifications.
export const ITEM_TAXONOMY_VERSION = 1;
export const DEFAULT_ITEM_TYPES = {
  wearable: { id: 'wearable', label: 'Wearables & Costumes', color: '#F08CB4', icon: 'shirt' },
  electronics: { id: 'electronics', label: 'Smart Tech & Electronics', color: '#3EC6D6', icon: 'zap' },
  tool: { id: 'tool', label: 'Tools & Active Gear', color: '#43BF87', icon: 'wrench' },
  key: { id: 'key', label: 'Physical Keys', color: '#E8D25C', icon: 'key' },
  document: { id: 'document', label: 'Documents & Clues', color: '#5CA8F5', icon: 'book' },
  currency: { id: 'currency', label: 'Currency', color: '#E0A23C', icon: 'coin' },
  consumable: { id: 'consumable', label: 'Consumables', color: '#E88F8F', icon: 'heart' },
  prop: { id: 'prop', label: 'General Props', color: '#A5ACC2', icon: 'box' },
};

const LEGACY_TYPES = { artifact: 'prop', gadget: 'electronics', clue: 'document', status: 'prop' };
const SEED_TYPES = {
  'LIB-ITM-001': 'key', 'CHM-A-004': 'key',
  'LIB-ITM-002': 'electronics', 'CHM-A-007': 'electronics',
  'LIB-ITM-003': 'prop', 'CHM-G-012': 'prop',
  'LIB-ITM-004': 'electronics', 'CHM-A-002': 'electronics',
  'LIB-ITM-007': 'tool', 'CHM-G-001': 'tool',
};

export function physicalItemType(item) {
  // Custom IDs pass through unchanged; only legacy built-in IDs are replaced.
  if (LEGACY_TYPES[item.type] && SEED_TYPES[item.id]) return SEED_TYPES[item.id];
  if (['artifact', 'key'].includes(item.type)
      && /\b(nfc|rfid|magstripe|digital key|electronic key)\b/i.test(`${item.name || ''} ${item.propNotes || ''}`)) return 'electronics';
  return LEGACY_TYPES[item.type] || item.type || 'prop';
}

export function migratePhysicalInventory(data, { library = false } = {}) {
  if (data.itemTaxonomyVersion >= ITEM_TAXONOMY_VERSION) return { ...data };
  const items = Object.fromEntries(Object.entries(data.items || {}).map(([id, item]) => [id, { ...item, type: physicalItemType(item) }]));
  const result = { ...data, items, itemTaxonomyVersion: ITEM_TAXONOMY_VERSION };
  if (library) {
    const old = data.itemTypes || {};
    const custom = Object.fromEntries(Object.entries(old).filter(([id]) => !LEGACY_TYPES[id] && !DEFAULT_ITEM_TYPES[id]));
    result.itemTypes = { ...DEFAULT_ITEM_TYPES, ...custom };
  }
  return result;
}

export function copyItemClassification(item) {
  return { interaction_type: item.interaction_type || '', currency: { ...(item.currency || {}) },
    code: item.code || '', physicalDetails: Object.fromEntries(Object.entries(item.physicalDetails || {}).map(([type, fields]) => [type, { ...fields }])) };
}

export const physicalItemCode = item => item.code || item.id?.replace(/-/g, '/') || '';

export function physicalItemTemplate(item, game, id) {
  return { id, name: item.name, type: item.type, ...copyItemClassification(item),
    description: item.description || '', image: item.image ?? null,
    propNotes: item.propNotes || '', origin: item.origin || '', loreNotes: item.loreNotes || '',
    persistsAcrossTasks: !!item.persistsAcrossTasks, mechanicIds: [...(item.mechanicIds || [])],
    sensorReqs: (item.sensorReqs || []).map(req => ({ sensorId: game.sensors?.[req.sensorId]?.templateId || req.sensorId, note: req.note || '' })) };
}

export function physicalGraphRecords(game, collections = ['nodes']) {
  const records = [];
  const visit = (nodes, coll, parentPath = []) => {
    for (const node of Object.values(nodes || {})) {
      records.push({ node, scope: { coll, parentPath }, key: JSON.stringify([coll, ...parentPath, node.id]) });
      if (node.sub?.nodes) visit(node.sub.nodes, coll, [...parentPath, node.id]);
    }
  };
  for (const coll of collections) visit(game[coll], coll);
  return records;
}

export function itemSearchText(item, catalog = DEFAULT_ITEM_TYPES) {
  return [item.name, item.id, item.code, catalog[item.type]?.label, item.description, item.propNotes, item.origin,
    item.interaction_type, ...(Array.isArray(item.tags) ? item.tags : [item.tags]), ...Object.values(item.currency || {}),
    ...Object.values(item.physicalDetails || {}).flatMap(fields => Object.values(fields || {}))].filter(Boolean).join(' ');
}

export function matchesItemFilters(item, { category = 'all', interaction = 'all', availability = 'all', location = 'all', query = '', context = {}, catalog } = {}) {
  if (category !== 'all' && item.type !== category) return false;
  if (interaction !== 'all' && (item.interaction_type || '') !== interaction) return false;
  if (availability !== 'all' && item.availability !== availability) return false;
  if (location !== 'all' && (item.locationId || '') !== location) return false;
  const holder = item.assignedTo || {};
  const text = `${itemSearchText(item, catalog)} ${context.locations?.[item.locationId]?.name || ''} ${context.players?.[holder.playerId]?.name || ''} ${context.teams?.[holder.teamId]?.name || ''}`;
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

export function sortPhysicalItems(items, order = 'added', catalog = DEFAULT_ITEM_TYPES) {
  if (order === 'added') return items;
  const compare = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { numeric: true, sensitivity: 'base' });
  const name = (a, b) => compare(a.name, b.name);
  return [...items].sort((a, b) => {
    if (order === 'name-desc') return name(b, a);
    if (order === 'category') return compare(catalog[a.type]?.label || a.type, catalog[b.type]?.label || b.type) || name(a, b);
    if (order === 'availability') return compare(a.availability, b.availability) || name(a, b);
    return name(a, b);
  });
}
