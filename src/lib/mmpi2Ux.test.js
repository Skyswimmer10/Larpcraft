import {describe,it,expect} from 'vitest';
import {MMPI2_INPUTS,MMPI2_ARCHETYPES} from '../data/mmpi2Framework.js';
import {createMmpi2Draft,deriveMmpi2,prefillMmpi2} from './mmpi2Wizard.js';
import {MMPI2_STEPS,MMPI2_CONTROLS,prepareMmpi2UxDraft,mmpi2AnswerState,mmpi2Progress,chooseMmpi2Values,suggestMmpi2Preset,randomiseMmpi2Unset,regenerateMmpi2Section} from './mmpi2Ux.js';
describe('MMPI character UX without scoring changes',()=>{
  it('starts unanswered, with neutral scoring and one fixed seven-step flow',()=>{
    const draft=prepareMmpi2UxDraft();expect(draft.inputs).toEqual({});expect(draft.step).toBe('frame');expect(mmpi2Progress(draft)).toEqual({chosen:0,suggested:0,unset:29,total:29});
    expect(deriveMmpi2(draft)).toEqual(deriveMmpi2(createMmpi2Draft()));expect(MMPI2_STEPS).toHaveLength(7);
    expect(MMPI2_INPUTS.every(r=>MMPI2_CONTROLS[r.key])).toBe(true);
  });
  it('retains every original input exactly when migrating prior saved drafts and maps the resume point',()=>{
    const original=prefillMmpi2(createMmpi2Draft(),'49');original.step='group:4';original.sections={summary:'Protected writing.'};
    const draft=prepareMmpi2UxDraft(original);expect(draft.step).toBe('people');expect(draft.inputs).toEqual(original.inputs);expect(deriveMmpi2(draft)).toEqual(deriveMmpi2(original));expect(draft.sectionLocks.summary).toBe(true);
  });
  it('distinguishes a chosen typical answer from an unset answer, including zero and paired axes',()=>{
    const draft=chooseMmpi2Values(prepareMmpi2UxDraft(),{B01:0,B02:50});expect(mmpi2AnswerState(draft,['B01','B02'])).toBe('chosen');expect(mmpi2Progress(draft).chosen).toBe(2);
    const cleared=chooseMmpi2Values(draft,{B01:null});expect(cleared.inputs.B01).toBeUndefined();expect(mmpi2AnswerState(cleared,['B01','B02'])).toBe('partial');expect(deriveMmpi2(cleared)).toEqual(deriveMmpi2({...draft,inputs:{B02:50}}));
  });
  it('shows all preset values as suggestions while returning the same exact profiles',()=>{
    for(const card of MMPI2_ARCHETYPES){const draft=suggestMmpi2Preset(prepareMmpi2UxDraft(),card.key);expect(deriveMmpi2(draft).code.key,card.name).toBe(card.key);expect(mmpi2Progress(draft).suggested).toBe(28);expect(mmpi2Progress(draft).chosen).toBe(0);}
  });
  it('keeps protected values and randomises only unset, unlocked values',()=>{
    const draft=chooseMmpi2Values(prepareMmpi2UxDraft(),{B01:95,B03:15});draft.locks={B02:true,B03:true};
    const random=randomiseMmpi2Unset(draft,[0],()=>.9);expect(random.inputs.B01).toBe(95);expect(random.inputs.B02).toBeUndefined();expect(random.inputs.B03).toBe(15);expect(random.inputs.B04).toBe(60);expect(random.inputs.B08).toBeUndefined();
    const preset=suggestMmpi2Preset(draft,'49');expect(preset.inputs.B03).toBe(15);expect(preset.inputs.B02).toBeUndefined();
  });
  it('never overwrites kept sections during regeneration',()=>{
    const draft={...prepareMmpi2UxDraft(),sections:{summary:'My description.',stress:'My stress.'},sectionLocks:{summary:true,stress:false}};
    expect(regenerateMmpi2Section(draft,'summary')).toBe(draft);expect(regenerateMmpi2Section(draft,'stress').sections).toEqual({summary:'My description.'});expect(draft.sections.stress).toBe('My stress.');
  });
});
