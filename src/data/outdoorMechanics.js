import catalog from './outdoorCatalog.json';
import { outdoorArtwork } from './outdoorArtwork.js';

// The first supplied PDF was a single-page catalogue capture. Only BG1–BG6 were
// visible; descriptions below are suggested interpretations, not quotations.
export function makeLegacyOutdoorLibrary() {
  const outdoorCategories = Object.fromEntries([
    ['blind-guidance', 'Blind guidance', 'Guide through voice, sound or touch.', 'blind-guidance', 'ear', '#A87BF0'],
    ['balance', 'Balance & footing', 'Control movement and share space.', 'footprints', 'swap', '#73CCB2'],
    ['transport', 'Carry & transport', 'Move objects with physical constraints.', 'box', 'delivery', '#E0A23C'],
    ['accuracy', 'Aim & accuracy', 'Send an object toward a target.', 'target', 'flag', '#5CA8F5'],
    ['coordination', 'Team coordination', 'Synchronize actions with other players.', 'users', 'swap', '#A87BF0'],
    ['search', 'Search & discovery', 'Find objects, clues or places.', 'search', 'pin', '#73CCB2'],
  ].map(([id, name, description, icon, companionIcon, color]) => [id, { id, name, description, icon, companionIcon, color, image: null }]));
  const rows = [
    ['BG1', 'Voice-only guidance', 'voice-guidance', 'A guide describes a route while a partner follows without looking.', 'Guide and mover', 'Route markers', 'Mark a short route on level, unobstructed ground. Agree on direction words and a stop signal.', 'Only the guide gives directions. Walk slowly; the mover may pause or stop at any time.', 'The mover reaches the marked destination.'],
    ['BG2', 'Shouted retrieval', 'shout-guidance', 'A caller directs a partner toward an object and guides the return.', 'Caller and retriever', 'Soft object and boundary markers', 'Place a clearly identifiable object in a clear area. Mark the start and retrieval boundary.', 'The caller stays at the start. The retriever follows the verbal directions at walking pace.', 'The retriever brings the chosen object back to the start.'],
    ['BG3', 'Blind rope polygon', 'rope-polygon', 'Players coordinate without looking to arrange a rope into a shared shape.', 'Small group', 'Loose rope', 'Lay the rope on clear, level ground. Choose a triangle or square before starting.', 'Everyone contributes to the same shape. Keep the rope loose; do not wrap it around people.', 'The group forms the agreed shape and calls for it to be checked.'],
    ['BG4', 'Sound matching', 'sound-match', 'Players listen for matching sounds to identify a partner.', 'Pairs', 'Paired sound makers', 'Give each pair a matching sound. Demonstrate the sounds before starting.', 'Use sound to find the matching partner. Move slowly and allow a stationary version.', 'Every player identifies the person with their matching sound.'],
    ['BG5', 'Split-sense reach', 'split-sense', 'One person sees a target; another reaches for it using their guidance.', 'Observer and reacher', 'Comfortably reachable object', 'Place a soft object within a comfortable, stable reach. Separate seeing and reaching roles.', 'The observer describes the target position. The reacher can stop or ask for clarification.', 'The reacher touches or retrieves the intended object.'],
    ['BG6', 'Touch-code guidance', 'touch-code', 'A pair uses an agreed touch code to communicate movement instructions.', 'Guide and mover', 'Agreed touch signals', 'Agree on consent, contact points, direction signals and a stop signal. Practice while stationary.', 'Use only the agreed signals. Walk slowly on a clear route; either participant can stop.', 'The mover follows the route and reaches the agreed destination.'],
  ];
  const outdoorActions = Object.fromEntries(rows.map(([id, name, icon, description, people, props, setup, rules, success]) => [id, {
    id, name, icon, description, people, props, setup, rules, success,
    categoryId: 'blind-guidance', image: null,
    source: { title: 'Outdoor Game Mechanics Catalog', code: id, note: 'Name and category from the supplied PDF. Setup, rules and description are suggested interpretations.' },
  }]));
  return { outdoorCategories, outdoorActions };
}

export const OUTDOOR_ICONS = ['blind-guidance', 'voice-guidance', 'shout-guidance', 'rope-polygon', 'sound-match', 'split-sense', 'touch-code', 'footprints', 'box', 'target', 'users', 'search', 'flag'];

const FAMILY_ICONS = ['link', 'footprints', 'cog', 'box', 'blind-guidance', 'touch-code', 'swap', 'recover', 'layers', 'water', 'rope-polygon', 'map-zone', 'target', 'search', 'clock', 'footprints', 'escape', 'wrench', 'target', 'book', 'inspection', 'users'];
const FAMILY_COLORS = ['#A87BF0', '#73CCB2', '#E0A23C', '#5CA8F5', '#E8D25C', '#F08CB4'];

export function makeOutdoorLibrary() {
  const outdoorCategories = Object.fromEntries(catalog.categories.map((family, index) => [family.id, {
    id: family.id, name: family.name, icon: FAMILY_ICONS[index], color: FAMILY_COLORS[index % FAMILY_COLORS.length], image: null,
  }]));
  const icons = makeLegacyOutdoorLibrary().outdoorActions;
  const outdoorActions = Object.fromEntries(catalog.actions.map(action => [action.id, {
    ...action, kind: 'outdoor', label: action.name, category: outdoorCategories[action.categoryId].name,
    icon: icons[action.id]?.icon || outdoorCategories[action.categoryId].icon,
    color: outdoorCategories[action.categoryId].color, image: outdoorArtwork(action.id), imageScale: 1,
    playerActions: action.description, gameRules: '', successCondition: '',
    variations: action.difficulty ? [action.difficulty] : [], effects: [],
    source: { title: catalog.title, code: action.id, page: action.page, note: `Catalogue ${catalog.version}. Difficulty levers and safety include the catalogue author's design additions.` },
  }]));
  return { outdoorCategories, outdoorActions };
}

// Upgrade only untouched example fields, retaining user text and pictures.
export function upgradeOutdoorLibrary(library) {
  const fresh = makeOutdoorLibrary(), legacy = makeLegacyOutdoorLibrary();
  const merge = (seed, saved = {}, old = {}) => Object.fromEntries(Object.entries({ ...seed, ...saved }).map(([id, record]) => {
    if (!seed[id]) return [id, record];
    const changed = Object.fromEntries(Object.entries(saved[id] || {}).filter(([key, value]) =>
      !old[id] || JSON.stringify(value) !== JSON.stringify(old[id][key])));
    const merged = { ...seed[id], ...changed };
    if (changed.name && !changed.label) merged.label = changed.name;
    if (changed.description && !changed.playerActions) merged.playerActions = changed.description;
    if (changed.rules !== undefined && changed.gameRules === undefined) merged.gameRules = changed.rules;
    if (changed.success !== undefined && changed.successCondition === undefined) merged.successCondition = changed.success;
    return [id, merged];
  }));
  const outdoorActions = merge(fresh.outdoorActions, library.outdoorActions, legacy.outdoorActions);
  const outdoorCategories = merge(fresh.outdoorCategories, library.outdoorCategories, legacy.outdoorCategories);
  for (const [id, old] of Object.entries(legacy.outdoorCategories)) {
    if (!fresh.outdoorCategories[id] && JSON.stringify(library.outdoorCategories?.[id]) === JSON.stringify(old)
      && !Object.values(outdoorActions).some(action => action.categoryId === id)) delete outdoorCategories[id];
  }
  return { ...library, outdoorCategories, outdoorActions };
}

export const outdoorBrowserFilters = library => Object.values(library.outdoorCategories || {}).map(category => ({ id: category.id, label: category.name, group: 'Outdoor actions' }));
export const outdoorBrowserRecords = library => Object.values(library.outdoorActions || {}).map(action => ({
  ...action, kind: 'outdoor', label: action.label || action.name,
  category: library.outdoorCategories?.[action.categoryId]?.name || action.category || 'Outdoor',
  playerActions: action.playerActions ?? action.description ?? '', gameRules: action.gameRules ?? action.rules ?? '', successCondition: action.successCondition ?? action.success ?? '',
}));
