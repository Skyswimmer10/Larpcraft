import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AVAILABLE_NARRATIVE_FOCUSES, narrativeGuidance, narrativePurposeOptions, defaultNarrativeFocus } from '../data/narrativeGuidance.js';
import { FRAMEWORK_TYPES, makeLibrarySeed } from '../data/seed.js';
import NarrativeSourceCard from './NarrativeSourceCard.jsx';
import NarrativeSetup from './NarrativeSetup.jsx';
import { FateTypePicker } from './FatePurposeControls.jsx';
import { createFateDraft } from '../lib/fateWizard.js';
import { createKolbDraft } from '../lib/kolbWizard.js';
import { createValuesDraft } from '../lib/humanValuesWizard.js';

const retired=['communication','learning','style'];
const labels=['Communication &amp; dialogue','Learning &amp; discovery','Voice &amp; presentation'];
describe('available story wizard categories',()=>{
  it('offers only the five remaining categories in setup and purpose options',()=>{
    expect(Object.keys(AVAILABLE_NARRATIVE_FOCUSES)).toEqual(['character','relationship','values','scene','story']);
    const source=FRAMEWORK_TYPES.fate;
    const html=renderToStaticMarkup(<NarrativeSetup source={source} title="" focus="scene" purposeStyles={Object.fromEntries(Object.keys(AVAILABLE_NARRATIVE_FOCUSES).map(key=>[key,{color:'#aaa',icon:'book'}]))} guidance={narrativeGuidance(source,'framework')} context=""/>);
    labels.forEach(label=>expect(html).not.toContain(label));
    for(const key of retired)expect(narrativePurposeOptions().some(o=>o.value===key)).toBe(false);
    expect(renderToStaticMarkup(<FateTypePicker purpose="character"/>)).not.toContain('Communication / dialogue');
  });
  it('never recommends removed categories or starts new work in them',()=>{
    const library=makeLibrarySeed();
    for(const [type,sources] of [['framework',Object.values(FRAMEWORK_TYPES)],['concept',Object.values(library.concepts)]])for(const source of sources){
      const guidance=narrativeGuidance(source,type);
      expect([...guidance.best,...guidance.useful].every(key=>AVAILABLE_NARRATIVE_FOCUSES[key])).toBe(true);
      expect(AVAILABLE_NARRATIVE_FOCUSES[defaultNarrativeFocus(source,type)]).toBeTruthy();
      const html=renderToStaticMarkup(<NarrativeSourceCard item={{source,type,label:source.label||source.name,guidance}}/>);
      labels.forEach(label=>expect(html).not.toContain(label));
    }
  });
  it('retains earlier saved purposes and answers without reintroducing them as new choices',()=>{
    const record={focus:'communication',title:'Saved conversation',answers:{'phase:F':'A retained answer.'}};
    expect(createFateDraft({record}).meta.purpose).toBe('communication');
    expect(createFateDraft({record}).focus.anchor).toBe('A retained answer.');
    expect(createKolbDraft({record:{...record,focus:'learning'}}).meta.purpose).toBe('learning');
    expect(createValuesDraft({record:{...record,focus:'style'}}).meta.purpose).toBe('style');
    expect(narrativePurposeOptions('communication').find(o=>o.value==='communication')).toEqual({value:'communication',label:'Existing saved purpose',disabled:true});
    expect(narrativePurposeOptions('scene').some(o=>retired.includes(o.value))).toBe(false);
  });
});
