import { WOJAK_CHARACTER, WOJAK_GROUP, WOJAK_CHARACTER_ID, WOJAK_GROUP_ID, wojakLens, wojakPattern, wojakCharacterQuestions, WOJAK_GROUP_QUESTIONS, wojakGroupSummary } from '../data/wojak.js';
import { createWizardNode, appendWizardResult, reviseWizardResult } from './narrativeWizard.js';
import { characterWizardRecords, enableCharacterProfile, syncCharacterProfile } from './characterProfile.js';
import { groupEntities, resolveGroupRef } from './groupFoundations.js';
import { createRelationship, applyRelationshipWizardResult, relationshipEntity, relationshipRefKey } from './relationships.js';
import { locateGraph } from '../state/reducer.js';
import { cloneCharacterCardTemplate } from '../data/seed.js';
import { questionAnswer } from './narrativeMemory.js';

const clone = value => JSON.parse(JSON.stringify(value));
export const wojakRef = (scope, id) => ({ coll: scope.coll || 'nodes', parentPath: scope.parentPath || (scope.parentId ? [scope.parentId] : []), nodeId: id });
export const wojakRecord = (node, sourceId) => characterWizardRecords(node).findLast(record => record.sourceId === sourceId);
export function wojakCharacters(game) {
  return groupEntities(game).filter(row => row.type === 'character').map(row => {
    const node = resolveGroupRef(game, row.ref), ref = { coll: row.ref.coll, parentPath: row.ref.path.slice(0, -1), nodeId: row.ref.path.at(-1) };
    return { ...row, ref, key: relationshipRefKey(ref), node, archetype: wojakRecord(node, WOJAK_CHARACTER_ID)?.answers?.archetype || '' };
  });
}
export function wojakGroupRoles(draft) {
  return [...(wojakPattern(draft.answers?.pattern)?.roles || []), ...(draft.extraRoles || [])];
}
export function wojakRolePairs(draft) {
  const roles = wojakGroupRoles(draft);
  return roles.flatMap((a, index) => roles.slice(index + 1).map(b => ({ a, b, key: [a.id, b.id].sort().join('|') })));
}
export function wojakParticipant(game, assignment = {}) {
  const node = assignment.ref && relationshipEntity(game, assignment.ref);
  return { ...assignment, name: node?.title || node?.name || assignment.name || '', missing: !!assignment.ref && node?.kind !== 'character' };
}
export function wojakGroupAnswers(game, draft) {
  return { ...draft.answers, cast: wojakGroupRoles(draft).map(role => {
    const person = wojakParticipant(game, draft.participants?.[role.id]);
    return person.name.trim() ? `${person.name}: ${role.name}${person.need ? ` — ${person.need}` : ''}` : '';
  }).filter(Boolean).join('\n') };
}
export function initialWojakGroup(patternId = 'hope', anchor) {
  const selected = wojakPattern(patternId), participants = {};
  if (anchor && selected) {
    const slot = selected.roles.find(role => role.archetype === wojakLens(anchor.archetype)?.id) || selected.roles[0];
    participants[slot.id] = { name: anchor.name, ref: anchor.ref, need: slot.need };
  }
  return { title: '', answers: { pattern: patternId }, participants, extraRoles: [] };
}
function mergeResult(target, addition, source, record, graph) {
  const renamed = target && { ...target, title: addition.title, name: addition.title };
  const node = target ? record ? reviseWizardResult({ ...renamed, narrativeWizard: record }, addition, source) : appendWizardResult(renamed, addition) : addition;
  return syncCharacterProfile(node, graph);
}
export function buildWojakCharacter(game, { scope = { coll: 'nodes' }, targetId, id, title, answers, record }) {
  if (!title?.trim() || (!wojakLens(answers.archetype) && !answers.customCore?.trim())) throw new Error('Give the character a name and choose a lens or describe a custom one.');
  const graph = locateGraph(game, scope), target = targetId && graph.nodes[targetId];
  if (targetId && target?.kind !== 'character') throw new Error('The selected character is unavailable.');
  record = record?.sourceId === WOJAK_CHARACTER_ID ? record : wojakRecord(target, WOJAK_CHARACTER_ID);
  const addition = createWizardNode({ source: WOJAK_CHARACTER, type: 'framework', focus: 'character', id: target?.id || id,
    title: title.trim(), questions: wojakCharacterQuestions(answers.archetype), answers, characterTemplate: game.meta?.characterCardTemplate,
    position: target || { x: 100, y: 100 } });
  const node = mergeResult(target, addition, WOJAK_CHARACTER, record, graph);
  return { node, ref: wojakRef(scope, node.id), action: { type: target ? 'GRAPH_UPDATE_NODE' : 'GRAPH_ADD_NODE', scope, ...(target ? { id: node.id, patch: node } : { node }) } };
}
const pairKey = (from, to) => [relationshipRefKey(from), relationshipRefKey(to)].sort().join('|');
export function buildWojakGroup(game, { scope = { coll: 'nodes' }, targetId, id, draft, record, makeId = prefix => `${prefix}-${crypto.randomUUID()}` }) {
  const graph = locateGraph(game, scope), target = targetId && graph.nodes[targetId], selected = wojakPattern(draft.answers?.pattern);
  if (!draft.title?.trim() || !selected) throw new Error('Give the group a name and choose a relationship pattern.');
  if (targetId && target?.kind !== 'group') throw new Error('The selected group is unavailable.');
  record = record?.sourceId === WOJAK_GROUP_ID ? record : wojakRecord(target, WOJAK_GROUP_ID);
  const actions = [], seen = new Set(), participants = {}, groupId = target?.id || id;
  const roles = wojakGroupRoles(draft);
  for (const [index, role] of roles.entries()) {
    const person = wojakParticipant(game, draft.participants?.[role.id]);
    if (!person.name.trim()) throw new Error(`Choose or name a character for ${role.name}.`);
    if (person.missing) throw new Error(`The profile for ${person.name} is unavailable. Choose another profile or create a new character.`);
    const key = person.ref ? relationshipRefKey(person.ref) : `new:${person.name.trim().toLowerCase()}`;
    if (seen.has(key)) throw new Error('Use a different character for each role.');
    seen.add(key);
    if (!person.ref) {
      const characterId = makeId('WOJAK-CHAR');
      const node = { ...cloneCharacterCardTemplate(game.meta?.characterCardTemplate), id: characterId, kind: 'character', title: person.name.trim(), name: person.name.trim(), body: '', x: 100 + index % 3 * 320, y: 380 + Math.floor(index / 3) * 230, w: 260, h: 180 };
      actions.push({ type: 'GRAPH_ADD_NODE', scope, node });
      person.ref = wojakRef(scope, characterId);
    }
    participants[role.id] = { name: person.name.trim(), ref: person.ref, need: person.need || '' };
  }
  const normalized = { ...clone(draft), participants }, answers = wojakGroupAnswers(game, normalized);
  const addition = createWizardNode({ source: WOJAK_GROUP, type: 'framework', focus: 'relationship', id: groupId, title: draft.title.trim(), answers, questions: WOJAK_GROUP_QUESTIONS, position: target || { x: 100, y: 100 } });
  addition.kind = 'group'; addition.color = WOJAK_GROUP.color; addition.characterCanvas = { version: 1 }; delete addition.sub;
  addition.narrativeWizard.wojakDraft = normalized;
  addition.questions = WOJAK_GROUP_QUESTIONS.filter(q => questionAnswer(q, answers)).map(q => {
    const questionId = `${groupId}-wojak-${q.key}`;
    (addition.narrativeWizard.questionIds ||= {})[q.key] = questionId;
    return { id: questionId, prompt: q.prompt, answer: questionAnswer(q, answers) };
  });
  const sessionId = record?.sessionId || addition.narrativeWizard.sessionId;
  const members = [...(target?.groupFacts?.members || [])];
  for (const role of roles) {
    const person = participants[role.id], ref = { coll: person.ref.coll, path: [...person.ref.parentPath, person.ref.nodeId] };
    if (!members.some(row => JSON.stringify(row.ref) === JSON.stringify(ref))) members.push({ id: makeId('MEMBER'), ref, name: person.name, role: role.name, loyalty: '', wojakSessionId: sessionId });
  }
  addition.groupFacts = { kind: selected.size === 'Dyad' ? 'Pair' : 'Group', ...(target?.groupFacts || {}), members };
  const node = mergeResult(target, enableCharacterProfile(addition), WOJAK_GROUP, record, graph);
  node.groupFacts = addition.groupFacts;
  actions.push({ type: target ? 'GRAPH_UPDATE_NODE' : 'GRAPH_ADD_NODE', scope, ...(target ? { id: node.id, patch: node } : { node }) });
  if (draft.linkRelationships !== false) {
    const pairs = wojakRolePairs(draft).filter(pair => !(draft.excludedPairs || []).includes(pair.key));
    for (const { a, b } of pairs) {
      const first = participants[a.id], second = participants[b.id], key = pairKey(first.ref, second.ref);
      const existing = Object.values(game.relationships || {}).find(row => row.fromRef && row.toRef && pairKey(row.fromRef, row.toRef) === key && (row.wizardInputs || []).some(input => input.groupSessionId === sessionId));
      const connection = existing || createRelationship({ id: makeId('REL'), fromRef: first.ref, fromName: first.name, toRef: second.ref, toName: second.name, forwardLabel: 'Contrasts with', reverseLabel: 'Contrasts with' });
      const summary = [`Within ${draft.title.trim()}, ${first.name} occupies the role of ${a.name.toLowerCase()}${first.need ? ` and needs ${first.need}` : ''}. ${second.name} occupies the role of ${b.name.toLowerCase()}${second.need ? ` and needs ${second.need}` : ''}.`,
        ...[['shared', 'Their shared concern'], ['friction', 'Their current friction'], ['trigger', 'A possible test'], ['possibility', 'A possible development'], ['detail', 'Specific context']].filter(([key]) => answers[key]?.trim()).map(([key, lead]) => `${lead}: ${answers[key]}.`)].join('\n\n');
      const updated = applyRelationshipWizardResult(connection, { sessionId: `${sessionId}:${key}`, groupSessionId: sessionId, groupId, groupRef: wojakRef(scope, groupId), sourceId: WOJAK_GROUP_ID, sourceLabel: WOJAK_GROUP.label, pattern: selected.id, questions: WOJAK_GROUP_QUESTIONS, answers, summary });
      actions.push({ type: existing ? 'UPDATE_ENTITY' : 'ADD_ENTITY', coll: 'relationships', ...(existing ? { id: existing.id, patch: updated } : { entity: updated }) });
    }
  }
  return { node, draft: normalized, action: { type: 'BATCH', actions } };
}
export const wojakGroupPreview = (game, draft) => wojakGroupSummary({ title: draft.title, answers: wojakGroupAnswers(game, draft) });
