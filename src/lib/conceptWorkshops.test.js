import { describe, expect, it } from 'vitest';
import bundled from '../data/deployedLibrary.json';
import { FRAMEWORK_TYPES } from '../data/seed.js';
import { AVAILABLE_NARRATIVE_FOCUSES } from '../data/narrativeGuidance.js';
import { conceptCardCopy, conceptWorkshop, isBlankStoryConcept } from '../data/conceptWorkshops.js';
import { frameworkWorkshop, workshopQuestions } from './frameworkWorkshop.js';
import { conceptQuestions, conceptRoles, createWizardNode, reviseWizardResult } from './narrativeWizard.js';
import { savedWizardSession } from './narrativeMemory.js';
import { storyWizardSources } from './storyTools.js';

const idFor = index => 'LIB-CPT-N' + String(index).padStart(3, '0');
const ids = ['LIB-CPT-HERO', ...Array.from({ length: 24 }, (_, index) => idFor(index + 3)), ...Array.from({ length: 7 }, (_, index) => idFor(index + 39))];

describe('focused concept workshops', () => {
  it('covers all 32 catalogue entries outside the dedicated archetype and Dragon workshops', () => {
    const sources = ids.map(id => bundled.concepts[id]);
    for (const source of sources) {
      const model = conceptWorkshop(source);
      expect(model.sections.length).toBeGreaterThan(0);
      expect(model.sections.length).toBeLessThanOrEqual(6);
      const rows = workshopQuestions(model, conceptQuestions(source));
      expect(new Set(rows.map(row => row.key)).size).toBe(rows.length);
    }
    expect(conceptWorkshop(bundled.concepts['LIB-CPT-DRAGON'])).toBeNull();
    expect(conceptWorkshop(bundled.concepts[idFor(33)])).toBeNull();
  });

  it('separates the duplicate-looking catalogue cards without changing their references', () => {
    const rows = storyWizardSources(bundled);
    const lookup = id => rows.find(row => row.source.id === id);
    expect(lookup(idFor(4)).label).toBe('Curious tales · Discovery hook');
    expect(lookup(idFor(12)).label).toBe('Curious tales · Motive reveal');
    expect(lookup('LIB-CPT-HERO').label).not.toBe(lookup(idFor(44)).label);
    expect(lookup(idFor(4)).source.name).toBe('Curious tales');
    expect(conceptCardCopy(bundled.concepts[idFor(43)]).label).toBe('What changed and why it matters');
    const blank = bundled.concepts[idFor(45)];
    expect(isBlankStoryConcept(blank)).toBe(true);
    expect(isBlankStoryConcept({ ...blank, nodes: { n: {} } })).toBe(false);
  });

  it('revises old concept answers and keeps the source graph and existing role identity', () => {
    const source = bundled.concepts['LIB-CPT-HERO'];
    const roles = conceptRoles(source).map(role => role.label === 'The Hero' ? { ...role, replacement: 'Mira' } : role);
    const focus = 'relationship';
    const options = { source, type: 'concept', title: 'The lighthouse', roles, focus, id: 'C1' };
    const oldQuestions = conceptQuestions(source, focus);
    const oldQuestion = oldQuestions.find(row => row.nodePath?.length);
    const before = createWizardNode({ ...options, questions: oldQuestions, answers: { [oldQuestion.key]: 'Old help' } });
    const session = savedWizardSession(before, bundled);
    const newQuestions = workshopQuestions(conceptWorkshop(source), oldQuestions);
    const gift = newQuestions.find(row => row.workshopLabel === 'Gift, lesson or tool');
    const next = createWizardNode({ ...options, questions: newQuestions, answers: { ...session.answers, [gift.key]: 'A local chart' } });
    const revised = reviseWizardResult(before, next, source);
    expect(revised.sub.edges).toEqual(before.sub.edges);
    expect(Object.values(revised.sub.nodes).some(node => node.title === 'Mira')).toBe(true);
    expect(savedWizardSession(revised, bundled).answers[oldQuestion.key]).toBe('Old help');
    expect(savedWizardSession(revised, bundled).answers[gift.key]).toBe('A local chart');
    expect(revised.body).toContain('The gift');
  });

  it('opens the revised framework layouts through all currently offered purposes', () => {
    for (const id of ['descentAndRecovery', 'homeVoyageReturn', 'storyBuildingSystem', 'haidtMoralConflicts', 'nlpMetaModel', 'jungianFeminineArchetypes', 'jungianMasculineArchetypes']) {
      for (const focus of Object.keys(AVAILABLE_NARRATIVE_FOCUSES)) {
        const model = frameworkWorkshop(FRAMEWORK_TYPES[id], 'framework', focus);
        if (id === 'jungianMasculineArchetypes' && focus === 'character') expect(model).toBeNull();
        else expect(model.sections.length).toBeGreaterThan(0);
      }
    }
  });
});
