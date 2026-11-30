import { questionAnswer } from './narrativeMemory.js';
import { AVAILABLE_NARRATIVE_FOCUSES } from '../data/narrativeGuidance.js';

const text = value => typeof value === 'string' ? value.trim() : '';
const field = (key, label, placeholder, extra = {}) => ({ key, label, placeholder, ...extra });
const phase = (key, label, placeholder) => field(`phase:${key}`, label, placeholder);
const detail = (key, label, placeholder) => field(`workshop:${key}`, label, placeholder);

const journey = [
  { id: 'home', title: 'Home', prompt: 'Why can’t the traveller stay as they are?', fields: [
    phase('1', 'What is familiar?', 'A cartographer knows the coast but has never been trusted with a ship.'),
    phase('2', 'What do they need or want?', 'A new tidal route would let their town trade through winter.'),
  ] },
  { id: 'away', title: 'Away', prompt: 'What must they learn, and what does it cost?', fields: [
    phase('3', 'What unfamiliar place or situation do they enter?', 'A chain of shifting islands appears between tides.'),
    phase('4', 'How do they learn to navigate it?', 'Islanders teach them to follow the seabirds.'),
    phase('5', 'What do they gain?', 'They find a safe route for small ships.'),
    phase('6', 'What price comes with that gain?', 'They promise the islanders control over who uses the route.'),
  ] },
  { id: 'return', title: 'Return', prompt: 'How does the journey change home?', fields: [
    phase('7', 'How do they come back?', 'They return with the first island pilot.'),
    phase('8', 'What changes at home?', 'The town shares route decisions with the islanders.'),
  ] },
];

const storyPlan = [
  { id: 'brief', title: 'Story brief', prompt: 'Why does this story need to happen?', fields: [
    phase('1', 'Central idea', 'Two rivals discover their safety depends on each other.'),
    phase('3', 'Whose perspective carries it?', 'A new guard is torn between duty and a promise.'),
    phase('4', 'What should players understand, feel or do?', 'Players decide what kind of trust their town is willing to offer.'),
  ] },
  { id: 'material', title: 'Material', prompt: 'What gives the story something to work with?', fields: [
    phase('2', 'Experiences, places or unanswered questions', 'An empty watchtower, missing orders and a witness who owes both sides.'),
  ] },
  { id: 'sequence', title: 'Structure', prompt: 'Which events will carry the change?', fields: [
    phase('5', 'Sequence of events', 'The watch goes missing, a truce is offered, and the players choose how to respond.'),
  ] },
  { id: 'delivery', title: 'Delivery', prompt: 'How will this reach the people playing?', fields: [
    phase('6', 'Voice, tone and imagery', 'Use terse orders and repeated sounds from the watch bell.'),
    phase('7', 'Where, when and through whom?', 'The quartermaster briefs both teams at dusk before the watch changes.'),
  ] },
  { id: 'recipe', title: 'Working plan', prompt: 'What will you prepare first?', fields: [
    phase('8', 'Working plan', 'Write the missing orders and prepare two ways for players to test the witness’s story.'),
  ] },
];

function moralConflict(source) {
  const options = source.phases.map(item => ({ label: `${item.key} / ${item.name}`, description: item.short }));
  const panels = ['a', 'b'].map((side, index) => ({ title: `Side ${index + 1}`, fields: [
    detail(`party:${side}`, 'Who is on this side?', index ? 'The watch captain' : 'The harbour medics'),
    field(`workshop:principle:${side}`, 'Moral concern', '', { choices: options, picker: 'select' }),
    detail(`action:${side}`, 'What action do they defend?', index ? 'Keep the gate closed until the danger passes.' : 'Open the gate to bring the wounded inside.'),
    detail(`cost:${side}`, 'Who gains, and who pays the cost?', index ? 'The town stays secure, but people outside lose time.' : 'The wounded get care, but the night watch carries more risk.'),
  ] }));
  return [
    { id: 'situation', title: 'Contested action', prompt: 'What decision divides the two sides?', fields: [
      field('focus:subject', 'Decision at stake', 'Should the harbour gate open during the storm?'),
      detail('shared', 'What do both sides want?', 'Keep as many people safe as possible.'),
    ] },
    { id: 'positions', title: 'Two positions', prompt: 'How would each side defend its choice?', fields: panels.flatMap(panel => panel.fields), panels },
    { id: 'consequences', title: 'Consequences', prompt: 'What will make this choice matter in play?', fields: [
      detail('pressure', 'What forces someone to decide now?', 'The tide will cover the lower steps in minutes.'),
      detail('resolution', 'What would a compromise demand?', 'Both sides commit people to a controlled rescue.'),
    ] },
  ];
}

function dialogue(source) {
  return [
    { id: 'situation', title: 'Situation', prompt: 'Who is speaking, and what is at stake?', fields: [
      field('focus:subject', 'People and situation', 'A guard asks why the party crossed the bridge.'),
      detail('stakes', 'What does the listener need to learn?', 'Whether the travellers saw who closed the route.'),
    ] },
    { id: 'exchange', title: 'Exchange', prompt: 'Turn a vague statement into a usable exchange', fields: [],
      variants: source.phases.map(pattern => ({
        id: pattern.key, title: pattern.name, group: pattern.group, hint: pattern.short,
        fields: [
          detail(`exchange:${pattern.key}:line`, 'Original line', pattern.example),
          detail(`exchange:${pattern.key}:question`, 'Clarifying question', pattern.question),
          detail(`exchange:${pattern.key}:reply`, 'More specific reply', pattern.clarified),
        ].map(item => ({ ...item, summaryLabel: `${pattern.name} · ${item.label}` })),
      })),
    },
    { id: 'change', title: 'What changes', prompt: 'What can the characters do with the reply?', fields: [
      detail('meaning', 'What becomes clear?', 'The guard now knows which patrol to question.'),
      detail('next', 'What action does it make possible?', 'The party can negotiate a route through the gate.'),
    ] },
  ];
}

function archetypeRoles(source, focus) {
  const choices = source.phases.map(item => ({ label: item.key, description: item.short }));
  const relationship = focus === 'relationship';
  return [
    { id: 'role', title: 'Starting role', prompt: 'Which strength do you want to explore?', fields: [
      field('archetype', relationship ? 'First person’s archetype' : 'Archetype', '', { choices }),
      field('focus:subject', relationship ? 'Who is in this relationship?' : 'Who are they, and what do they need?', 'A healer has to decide when an apprentice is ready to leave.'),
      ...(relationship ? [field('otherRole', 'Other person’s archetype · optional', '', { choices, picker: 'select', optional: true })] : []),
    ] },
    { id: 'gift', title: 'Gift', prompt: 'What can they offer when this strength is in balance?', fields: [
      field('strength', 'Strength in action', 'The healer gives the apprentice an independent patient list.'),
      detail('recipient', 'Who benefits, and how?', 'The apprentice earns trust by making decisions on their own.'),
    ] },
    { id: 'pressure', title: 'Under pressure', prompt: 'What happens when that strength becomes strained?', fields: [
      field('activeShadow', 'Pushed too far', 'The healer insists the apprentice report every decision.'),
      field('passiveShadow', 'Withdrawing', 'The healer stops offering advice, even when asked.'),
    ] },
    { id: 'scene', title: 'Scene & recovery', prompt: 'What scene shows the risk and a way through?', fields: [
      field('shadowScene', 'A scene that tests the role', 'The apprentice asks to take the night shift alone.'),
      detail('recovery', 'What restores balance?', 'They agree when to ask for help and what decisions belong to the apprentice.'),
    ] },
  ];
}

const descent = [
  ['1', 'What is stable but unfinished?', 'Starting situation', 'The village relies on one ferrymaster to cross the river.', 'What is missing?', 'Nobody else knows how to keep the route open.'],
  ['2', 'What breaks the old routine?', 'Disrupting event', 'A flood sweeps the ferry downstream just before market day.', 'What can no longer go on as before?', 'The village cannot bring supplies back from market.'],
  ['3', 'What becomes clear at the lowest point?', 'Crisis event', 'The ferrymaster tries to rebuild alone and the new landing collapses.', 'Insight gained', 'The opposite bank has the local knowledge and labour the village needs.'],
  ['4', 'How do they put the insight to work?', 'Recovery action', 'The ferrymaster asks both banks to design a safer crossing together.', 'What changes because of it?', 'They choose a sheltered landing and teach four people to run it.'],
  ['5', 'What can they do now that they could not do before?', 'New normal', 'Both banks run the ferry and practise what to do in a flood.', 'What makes it more resilient?', 'When the river rises, the route can reopen without relying on one person.'],
];

const workshopTypes = {
  descentAndRecovery: {
    timeline: 'descent',
    exampleTitle: 'The broken crossing',
    exampleStep: '3',
    unit: 'beat',
    sections: source => descent.map(([id, prompt, action, example, consequence, effectExample], index) => ({
      id, title: source.phases[index].name, prompt,
      fields: [phase(id, action, example), detail(`${id}:consequence`, consequence, effectExample)],
      optional: [detail(`${id}:scene`, 'How can players see it?', 'Describe one moment that shows this beat in play.')],
    })),
  },
  homeVoyageReturn: { unit: 'step', reviewTitle: 'Review the journey', sections: () => journey, exampleTitle: 'The winter passage', exampleStep: 'away' },
  storyBuildingSystem: { unit: 'step', reviewTitle: 'Review your story plan', sections: () => storyPlan, exampleTitle: 'The missing watch' },
  haidtMoralConflicts: {
    unit: 'step', reviewTitle: 'Review the dilemma', sections: moralConflict, exampleTitle: 'The storm at the gate', exampleStep: 'positions',
    exampleChoices: { 'workshop:principle:a': 'Care / Harm', 'workshop:principle:b': 'Authority / Subversion' },
  },
  nlpMetaModel: { unit: 'step', reviewTitle: 'Review the conversation', sections: dialogue, exampleTitle: 'The missing courier', exampleStep: 'exchange', examplePattern: '1' },
  jungianFeminineArchetypes: { unit: 'step', reviewTitle: 'Review the portrayal', sections: archetypeRoles, archetypes: true, exampleTitle: 'The healer and the apprentice', exampleChoices: { archetype: 'Mother', otherRole: 'Amazon' } },
  jungianMasculineArchetypes: { unit: 'step', reviewTitle: 'Review the portrayal', sections: archetypeRoles, archetypes: true, exampleTitle: 'The harbour watch', exampleChoices: { archetype: 'King', otherRole: 'Warrior' } },
};

export function frameworkWorkshop(source, type, focus) {
  if (type !== 'framework' || !AVAILABLE_NARRATIVE_FOCUSES[focus] || (source?.id === 'jungianMasculineArchetypes' && focus === 'character')) return null;
  const config = workshopTypes[source?.id];
  return config ? { ...config, sections: config.sections(source, focus) } : null;
}

export const workshopFields = section => [...section.fields, ...(section.variants || []).flatMap(variant => variant.fields), ...(section.optional || [])];

export function workshopExample(model) {
  const pattern = model.examplePattern;
  const fields = model.sections.flatMap(section => [
    ...section.fields,
    ...(section.variants?.find(variant => variant.id === pattern)?.fields || []),
  ]);
  const answers = Object.fromEntries(fields.filter(field => field.placeholder).map(field => [field.key, field.placeholder]));
  return {
    title: model.exampleTitle, context: '', roles: [], step: model.exampleStep || model.sections[0].id, pattern,
    returnToReview: false, answers: { ...answers, ...model.exampleChoices },
  };
}

export function workshopQuestions(model, existing = []) {
  const byKey = new Map(existing.map(row => [row.key, row]));
  const rows = model.sections.flatMap(section => workshopFields(section).map(item => ({
    ...byKey.get(item.key), key: item.key,
    prompt: byKey.get(item.key)?.prompt || item.label,
    ...(item.choices ? { choices: item.choices.map(option => option.label), choiceAnswerKey: item.key, textAnswerKey: byKey.get(item.key)?.textAnswerKey || item.key + ':notes' } : {}),
    workshopSection: section.id,
    workshopTitle: section.title,
    workshopLabel: item.summaryLabel || item.label,
  })));
  const included = new Set(rows.map(row => row.key));
  const additional = existing.filter(row => !included.has(row.key)).map(row => ({
    ...row,
    prompt: text(row.prompt || row.label).replaceAll('â€”', '—').replaceAll('â†‘', '↑').replaceAll('â†©', '↩'),
  }));
  return [...rows, ...additional];
}

export function frameworkWorkshopOutline({ title, context, questions, answers = {}, roles = [] }) {
  const sections = new Map();
  for (const question of questions) {
    const answer = questionAnswer(question, answers);
    if (!answer) continue;
    const label = question.workshopTitle || 'Background';
    if (!sections.has(label)) sections.set(label, []);
    sections.get(label).push(`${question.workshopLabel || question.prompt}: ${answer}`);
  }
  const roleLines = roles.filter(role => text(role.replacement) && !Object.values(answers).includes(role.replacement)).map(role => `${role.label || role.original}: ${text(role.replacement)}`);
  return [text(title), text(context), roleLines.length && ['Story roles', ...roleLines].join('\n'), ...Array.from(sections, ([heading, lines]) => `${heading}\n${lines.join('\n')}`)].filter(Boolean).join('\n\n');
}
