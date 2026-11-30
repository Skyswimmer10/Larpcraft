import { WOJAK_ARCHETYPES, WOJAK_CHARACTER_ID, WOJAK_GROUP_ID, wojakPattern } from '../data/wojak.js';
import { KWML_ENERGIES, kwmlKey } from '../data/kwml.js';
import { groupFacts, GROUP_FOUNDATIONS_ID } from './groupFoundations.js';
import { initialWojakGroup } from './wojakWizard.js';
import { createFateDraft } from './fateWizard.js';
import { createKolbDraft } from './kolbWizard.js';
import { createValuesDraft } from './humanValuesWizard.js';
import { prepareMmpi2UxDraft, suggestMmpi2Preset } from './mmpi2Ux.js';

const storm = 'A storm damages the village ferry. The harbour watch must keep the crossing open without relying on one person.';
const character = 'Mara, the harbour keeper';

export function createFrameworkExample(sourceId, focus) {
  switch (sourceId) {
    case 'fate': {
      const draft = createFateDraft({ purpose: focus, title: focus === 'character' ? character : 'The storm briefing', context: storm });
      draft.focus.anchor = 'Mara stops mid-sentence when the ferry bell rings from the wrong bank.';
      draft.authority.anchor = 'She trusts the crew who have worked this crossing in winters past.';
      draft.tribe.anchor = 'Both riverbanks rely on the same crossing and share responsibility for it.';
      draft.emotion.anchor = 'Relief turns to resolve when the last crew member reaches the steps.';
      draft.lastStep = 'F';
      return { draft };
    }
    case 'kolbLearningCycle': {
      const draft = createKolbDraft({ purpose: focus, title: 'Reading the tide', context: storm });
      const [turn] = draft.turns;
      turn.ce.anchor = 'A trainee tries the usual crossing and has to turn back when the current shifts.';
      turn.ro.anchor = 'The bank markers were visible, but the floating marker had drifted overnight.';
      turn.ac.anchor = 'A fixed landmark and a floating marker need to agree before the crew launches.';
      turn.ae.anchor = 'The crew checks both markers on the next crossing and records when they disagree.';
      draft.lastStep = { turn: 0, step: 'RO' };
      return { draft };
    }
    case 'humanValues': {
      const draft = createValuesDraft({ purpose: focus, title: 'Who can cross?', context: storm });
      draft.setup.event = 'The watch must decide whether the last ferry should wait for people on the far bank.';
      Object.assign(draft.values.find(value => value.id === 'safety'), {
        column: 'inPlay', from: 'Threatened', to: 'Safe', who: 'The waiting families',
        why: 'The crossing is their only route to higher ground.', triggered: 'A second crew volunteers to guide them.',
      });
      Object.assign(draft.values.find(value => value.id === 'belonging'), {
        column: 'inPlay', from: 'Unsure of belonging', to: 'Together', who: 'The new ferry crew',
        why: 'They want their judgement to count when the watch makes the decision.',
      });
      draft.lastStep = 'shifts';
      return { draft };
    }
    case GROUP_FOUNDATIONS_ID:
      return { draft: {
        title: 'The Lantern Guild', step: 'identity',
        facts: { ...groupFacts({}), kind: 'Guild', size: '12', purpose: 'Keep the crossing open through winter.' },
        answers: {
          'origin:choice': 'A shared task', origin: 'The first crew rebuilt the landing together after a flood.',
          'bonds:choice': 'Trust | Shared history', bonds: 'Each crew teaches the next how to read the winter tide.',
          'decisions:choice': 'Shared decisions', 'tensions:choice': 'Newcomers and veterans',
        },
      } };
    case 'mmpi2CharacterProfile': {
      const draft = suggestMmpi2Preset(prepareMmpi2UxDraft(), 'WNL');
      return { draft: { ...draft, title: character, role: 'Keeps the ferry working when plans change.', step: 'body' } };
    }
    case WOJAK_CHARACTER_ID: {
      const lens = WOJAK_ARCHETYPES.find(row => row.id === 'bloomer');
      return { draft: { title: 'Ivo, the apprentice', banks: {}, answers: {
        archetype: lens.name, want: lens.want[0], defense: lens.defense[0], gift: lens.gift[2], contradiction: lens.contradiction[0],
        voice: 'We could fix the first step before the tide turns.', context: 'After a storm, Ivo asks the watch to rebuild the ladder one rung at a time.',
      } } };
    }
    case WOJAK_GROUP_ID: {
      const pattern = wojakPattern('hope');
      return { draft: {
        ...initialWojakGroup(pattern.id), title: 'The landing crew',
        participants: Object.fromEntries(pattern.roles.map((role, index) => [role.id, { name: ['Ivo', 'Mara'][index], need: role.need }])),
        answers: {
          pattern: pattern.id, shared: 'A place they both want to protect', friction: pattern.tensions[0],
          trigger: pattern.turns[0], possibility: pattern.possibilities[0], detail: 'They agree to repair one landing together before arguing about the rest.',
        },
      } };
    }
    case 'jungianMasculineArchetypes':
      return { title: character, context: storm, step: 'primary', answers: {
        'kwml:revision': '1', archetype: 'King', 'kwml:secondary': 'Warrior',
        'kwml:concept': 'A harbour keeper learning when to share responsibility.',
        [kwmlKey('King', 'strengths')]: KWML_ENERGIES.King.strengths.slice(0, 2).join(' | '),
        [kwmlKey('Warrior', 'strengths')]: KWML_ENERGIES.Warrior.strengths[0],
        'kwml:scene': 'Mara asks a trainee to lead the second crossing and stays close enough to help.',
      } };
    case 'nlpMetaPrograms':
      return { title: character, context: storm, answers: {
        'focus:subject': 'Mara wants to teach a second crew to run the ferry.',
        'phase:1:choice': 'Mostly toward', 'phase:3:choice': 'Proactive', 'phase:4:choice': 'Mostly detail',
        'mp:interests:choice': 'People | Information', 'phase:2:choice': 'External', 'phase:5:choice': 'Difference',
        'phase:6:choice': 'Options | Procedures', 'mp:explanations:choice': 'Clear steps',
        'mp:dialogue': 'Tell me what the marker showed, then we can choose a route.',
        'mp:challenge': 'The usual crossing is closed after a storm.', 'mp:goal': 'Get the night crew home safely.',
        'mp:response': 'She compares two routes and asks the crew to test the stronger plan.',
      } };
    default:
      return {};
  }
}
