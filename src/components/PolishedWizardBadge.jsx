import React from 'react';
import { isDragonConcept } from '../lib/dragonWorkshop.js';
import './PolishedWizardBadge.css';

// Personal iteration marker, independent of recommendation fit or wizard output.
const polishedFrameworks = new Set([
  'fate', 'mmpi2CharacterProfile', 'nlpMetaPrograms',
  'wojakCharacterArchetypes', 'wojakGroupRelationships',
]);

export function isPolishedStoryWizard(source, type) {
  if (!source) return false;
  if (type === 'framework') return polishedFrameworks.has(source.frameworkId || source.id);
  if (type === 'concept') return isDragonConcept(source);
  return false;
}

export default function PolishedWizardBadge({ source, type }) {
  if (!isPolishedStoryWizard(source, type)) return null;
  return <span className="polished-wizard-badge" role="img" aria-label="Polished story wizard · iterated by you" title="Polished — a story wizard you have worked on and refined.">
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 2 12.4 7.6 18 10 12.4 12.4 10 18 7.6 12.4 2 10 7.6 7.6Z" fill="currentColor"/></svg>
  </span>;
}
