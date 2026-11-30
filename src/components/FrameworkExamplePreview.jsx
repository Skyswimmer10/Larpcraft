import React, { useState } from 'react';
import { FRAMEWORK_TYPES, makeEmptyProject } from '../data/seed.js';
import { availableNarrativeFocus, defaultNarrativeFocus } from '../data/narrativeGuidance.js';
import { WizardPreviewStore } from '../state/store.jsx';
import { createFrameworkExample } from '../lib/frameworkExamples.js';
import { FrameworkExampleContext } from './FrameworkExampleButton.jsx';
import NarrativeWizard from './NarrativeWizard.jsx';

export default function FrameworkExamplePreview({ sourceId, focus, onClose }) {
  const source = FRAMEWORK_TYPES[sourceId];
  const purpose = availableNarrativeFocus(focus, sourceId === 'fate' ? 'character' : defaultNarrativeFocus(source, 'framework'));
  const [project] = useState(() => makeEmptyProject('Framework example'));
  const [sample] = useState(() => createFrameworkExample(sourceId, purpose));
  return <WizardPreviewStore project={project}>
    <FrameworkExampleContext.Provider value={{ ...sample, focus: purpose, clear: onClose }}>
      <div onKeyDown={event => event.stopPropagation()}>
        <NarrativeWizard initialSource={source} initialType="framework" onClose={onClose} />
      </div>
    </FrameworkExampleContext.Provider>
  </WizardPreviewStore>;
}
