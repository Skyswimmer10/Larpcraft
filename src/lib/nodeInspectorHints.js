import { MECHANIC_SUBNODE_TYPES } from '../data/mechanicSubnodes.js';

export const MECHANIC_DESCRIPTION_HINTS = {
  gameType: 'Who plays, how they work together, and what happens between tries.',
  goal: 'Describe what the player is going to achieve.',
  taskTemplate: 'Reusable collapsed container for a complete task graph. Expand to edit the internal mechanics.',
  cooperation: 'Define how players coordinate, divide roles, or act together.',
  physicalRestriction: 'Applies a body, movement, communication, or carrying limitation with explicit safety and stop rules.',
  propInteraction: 'Defines how players manipulate existing physical item/artifact records: carry, balance, sort, throw, assemble, unlock, or trade.',
  sensorNode: 'Gameplay sensor: what it detects, what input activates it, and when it should trigger in the game.',
  actuatorNode: 'Gameplay output: what happens in the world when this actuator fires.',
  action: 'One atomic physical, cognitive, or social step performed by a player or team.',
  characterState: 'Pre-programmed character/NPC state for dialogue trees and AI agent behavior.',
  progressState: 'Visual task completion tracker: shows how many of 10 steps are complete.',
};
const FIELD_HINTS = {
  triggerCondition: 'What must happen before this takes effect?', effectDescription: 'What changes when this takes effect?',
  discussionPrompt: 'What question should the team discuss?', facilitatorGuidance: 'What should the facilitator know or do?',
  easierAlternativePath: 'How can players complete an easier alternative?', partialCreditRule: 'What progress still earns partial credit?',
  skipCondition: 'When may players skip this, and what happens if they do?', roleSuggestions: 'Which roles help the players work together?',
  toleranceDescription: 'What variation or margin of error is acceptable?', variationDescription: 'How does this variation change the task?',
};
export function inspectorPlaceholder(label = '', textarea = false) {
  const text = label.replace(/\s*\*$/, '').trim();
  if (/^(?:node |framework |template |item |location |character )?(?:title|name)$/i.test(text)) return 'Enter a name or title…';
  if (/description|detail|notes|body|summary/i.test(text)) return 'Add your description or details…';
  if (/trigger|condition/i.test(text)) return 'When should this happen?';
  if (/effect|consequence|outcome/i.test(text)) return 'What changes as a result?';
  return textarea ? `Describe ${text.toLowerCase()}…` : `Enter ${text.toLowerCase()}…`;
}
export function mechanicFieldPlaceholder(field) {
  return field.placeholder || FIELD_HINTS[field.key] || inspectorPlaceholder(field.label, field.type === 'textarea');
}
export function nodeDescriptionPlaceholder(node) {
  const meta = MECHANIC_SUBNODE_TYPES[node.subnodeKind || node.kind];
  return meta?.purpose || meta?.description || MECHANIC_DESCRIPTION_HINTS[node.mechKind] || 'Describe this part of the game…';
}
const equivalent = (a, b) => typeof a === 'string' && typeof b === 'string' && a.trim().replace(/\s+/g, ' ') === b.trim().replace(/\s+/g, ' ');

// Only exact known factory prompts are removed. Examples, authored descriptions,
// user titles and configured mechanic values remain game data.
export function cleanInspectorInstructionDefaults(node, { catalogue = false } = {}) {
  const sub = MECHANIC_SUBNODE_TYPES[node?.subnodeKind || node?.kind];
  if (!sub && !node?.mechKind) return node;
  let next = node;
  const hints = [sub?.purpose, sub?.description, MECHANIC_DESCRIPTION_HINTS[node.mechKind], node.bodyPlaceholder];
  if (node.mechKind === 'taskTemplate' || node.mechKind === 'actionSequence') hints.push('Collapsible container for a custom sequence of actions.');
  for (const field of ['body', 'defaultBody', ...(!catalogue || sub ? ['description'] : [])]) {
    if (node[field] && hints.some(hint => hint && equivalent(node[field], hint))) next = { ...next, [field]: '' };
  }
  if (sub && node.fields) {
    const fields = { ...node.fields };
    let changed = false;
    if (Object.hasOwn(fields, 'purpose') && equivalent(fields.purpose, sub.purpose)) { delete fields.purpose; changed = true; }
    for (const field of sub.fields || []) {
      if (field.key === 'purpose' || (typeof fields[field.key] === 'string' && equivalent(fields[field.key], mechanicFieldPlaceholder(field)))) {
        if (field.key === 'purpose') delete fields[field.key]; else fields[field.key] = '';
        changed = true;
      }
    }
    if (changed) next = { ...next, fields };
  }
  return next;
}

export function migrateInspectorInstructionDefaults(data) {
  const walk = (value, catalogue = false) => {
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) { const rows = value.map(item => walk(item)); return rows.some((row, index) => row !== value[index]) ? rows : value; }
    let result = cleanInspectorInstructionDefaults(value, { catalogue });
    for (const [key, child] of Object.entries(result)) {
      if (['image', 'schematic', 'fields'].includes(key) || !child || typeof child !== 'object') continue;
      const next = walk(child, key === 'mechPrimitives' || catalogue);
      if (next !== child) result = { ...result, [key]: next };
    }
    return result;
  };
  return walk(data);
}
