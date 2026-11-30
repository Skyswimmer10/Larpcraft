import { describe, expect, it } from 'vitest';
import { FRAMEWORK_TYPES } from '../data/seed.js';
import { defaultNarrativeFocus } from '../data/narrativeGuidance.js';
import { frameworkQuestions, createWizardNode, reviseWizardResult } from './narrativeWizard.js';
import { savedWizardSession } from './narrativeMemory.js';
import { frameworkWorkshop, workshopQuestions } from './frameworkWorkshop.js';

describe('framework workshops', () => {
  const ids = ['descentAndRecovery', 'homeVoyageReturn', 'storyBuildingSystem', 'haidtMoralConflicts', 'nlpMetaModel', 'jungianFeminineArchetypes'];

  it.each(ids)('provides unique editable questions for the default %s workshop', id => {
    const source = FRAMEWORK_TYPES[id];
    const focus = defaultNarrativeFocus(source, 'framework');
    const existing = frameworkQuestions(source, {}, focus);
    const model = frameworkWorkshop(source, 'framework', focus);
    const questions = workshopQuestions(model, existing);
    expect(model.sections.length).toBeLessThan(7);
    expect(new Set(questions.map(row => row.key)).size).toBe(questions.length);
    expect(questions).toEqual(expect.arrayContaining(existing.map(row => expect.objectContaining({ key: row.key }))));
  });

  it('reopens older arc answers and preserves the placement and unrelated writing of saved nodes', () => {
    const source = FRAMEWORK_TYPES.descentAndRecovery;
    const options = { source, type: 'framework', title: 'The crossing', focus: 'story', id: 'ARC' };
    const existing = frameworkQuestions(source, {}, options.focus);
    const past = createWizardNode({ ...options, questions: existing, answers: { 'phase:1': 'Only one keeper knows the crossing.', 'focus:subject': 'The hamlet' } });
    const note = Object.values(past.sub.nodes).find(item => item.wizardQuestionKey === 'phase:1');
    note.x = 31;
    past.sub.nodes.extra = { id: 'extra', kind: 'conceptQuestion', body: 'Private preparation' };
    const session = savedWizardSession(past, {});
    const model = frameworkWorkshop(source, 'framework', options.focus);
    const questions = workshopQuestions(model, existing);
    const edited = createWizardNode({ ...options, questions, answers: { ...session.answers, 'workshop:1:consequence': 'The ferry stops when the keeper is away.' } });
    const reopened = reviseWizardResult(past, edited, source);
    expect(reopened.sub.nodes[note.id].x).toBe(31);
    expect(reopened.sub.nodes.extra.body).toBe('Private preparation');
    expect(reopened.body).toContain('Comfort Zone\nStarting situation: Only one keeper knows the crossing.');
    expect(reopened.body).toContain('The hamlet');
    expect(savedWizardSession(reopened, {}).answers['workshop:1:consequence']).toBe('The ferry stops when the keeper is away.');
  });

  it('includes an archetype choice once and retains earlier notes associated with it', () => {
    const source = FRAMEWORK_TYPES.jungianFeminineArchetypes;
    const focus = 'character';
    const answers = { archetype: 'Mother', 'archetype:notes': 'Their apprentice needs room to grow.' };
    const questions = workshopQuestions(frameworkWorkshop(source, 'framework', focus), frameworkQuestions(source, answers, focus));
    const node = createWizardNode({ source, type: 'framework', title: 'Healer', focus, id: 'HEALER', questions, answers });
    expect(node.body.match(/\bMother\b/g)).toHaveLength(1);
    expect(node.body).toContain(answers['archetype:notes']);
    expect(savedWizardSession(node, {}).answers.archetype).toBe('Mother');
  });
});
