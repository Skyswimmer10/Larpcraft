// @vitest-environment jsdom
import React,{act,useReducer,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {Mmpi2Workshop} from './Mmpi2Wizard.jsx';
import {makeEmptyProject,makeLibrarySeed} from '../data/seed.js';
import {reducer} from '../state/reducer.js';
import {createMmpi2Draft} from '../lib/mmpi2Wizard.js';
let root,host,current,initial,closed,libraryCurrent;
function Harness({targetId,record,scope}) {
  const [game,dispatch]=useReducer(reducer,initial),[library,libraryDispatch]=useReducer(reducer,makeLibrarySeed()),[open,setOpen]=useState(true);
  current=game;libraryCurrent=library;
  return open&&<Mmpi2Workshop environment={{game,dispatch,library,libraryDispatch}} targetId={targetId} record={record} scope={scope} onClose={()=>{closed=true;setOpen(false);}}/>;
}
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;HTMLDialogElement.prototype.showModal=function(){this.open=true;};HTMLDialogElement.prototype.close=function(){this.open=false;};initial=makeEmptyProject('MMPI UI test');closed=false;host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(()=>{act(()=>root.unmount());host.remove();vi.restoreAllMocks();});
const mount=props=>act(()=>root.render(<Harness {...props}/>));
const dialog=()=>document.querySelector('dialog');
const button=text=>[...dialog().querySelectorAll('button')].find(b=>b.textContent.trim()===text);
const click=text=>act(()=>{const el=button(text);if(!el)throw Error('Missing '+text);el.click();});
const go=step=>act(()=>[...dialog().querySelectorAll('.mm-steps button')].find(b=>b.getAttribute('aria-label').endsWith(': '+step)).click());
const choice=name=>act(()=>[...dialog().querySelectorAll('.mm-choice')].find(b=>b.querySelector('b')?.textContent===name).click());
const field=label=>[...dialog().querySelectorAll('.mm-field')].find(el=>el.querySelector('span')?.textContent===label).querySelector('input,textarea,select');
function fill(el,value){act(()=>{Object.getOwnPropertyDescriptor(el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});}
const choose=name=>act(()=>[...dialog().querySelectorAll('.mm-card')].find(b=>b.querySelector('b').textContent===name).click());
it('opens the replacement, tunes an archetype, and saves a resumable character and library copy',()=>{
  mount();fill(field('Character name'),'Mira');choice('Archetype preset');expect(dialog().querySelectorAll('.mm-card')).toHaveLength(39);choose('The Charming Rogue');
  expect(dialog().querySelector('.mm-archetype').textContent).toBe('The Charming Rogue');
  go('Reveal & Mask');choice('The Polished Front');go('Review');
  fill(dialog().querySelector('[aria-label="Edit Personality"]'),'Mira keeps her promises selectively.');
  act(()=>[...dialog().querySelectorAll('label')].find(l=>l.textContent==='Also save to library').querySelector('input').click());click('Save character');
  expect(closed).toBe(true);const node=Object.values(current.nodes).find(n=>n.kind==='character');expect(node.title).toBe('Mira');expect(node.narrativeWizard.mmpi2Draft.mask.style).toBe('polished');expect(node.body).toContain('Mira keeps her promises selectively.');expect(Object.values(libraryCurrent.narrative).some(n=>n.template?.narrativeWizard?.mmpi2Draft?.title==='Mira')).toBe(true);expect(Object.keys(current.groupWizardDrafts)).toHaveLength(0);
});
it('keeps a draft on close and restores it when reopened, including values across both paths',()=>{
  mount();fill(field('Character name'),'Edda');choice('Archetype preset');choose('The Anxious Martyr');go('Body & Heart');
  const before=dialog().querySelector('.mm-archetype').textContent;expect(before).toBe('The Anxious Martyr');
  click('Close');expect(Object.values(current.groupWizardDrafts)[0].content.step).toBe('body');
  initial=current;act(()=>root.unmount());root=createRoot(host);mount();expect(dialog().querySelector('.mm-preview h3').textContent).toBe('Edda');expect(dialog().querySelector('.mm-archetype').textContent).toBe(before);expect(dialog().querySelector('main h3').textContent).toBe('Body & Heart');
});
it('revises one saved nested character while preserving their other writing and identifiers',()=>{
  initial.nodes={P:{id:'P',kind:'group',sub:{nodes:{C:{id:'C',kind:'character',title:'Tomas',body:'His earlier backstory.',description:'His earlier backstory.'}},subnodes:{},edges:[]}}};
  mount({targetId:'C',scope:{coll:'nodes',parentPath:['P']}});choice('Archetype preset');choose('The Steady Hand');go('Review');click('Save character changes');
  const node=current.nodes.P.sub.nodes.C;expect(node.id).toBe('C');expect(node.description).toContain('His earlier backstory.');expect(node.narrativeWizard.mmpi2Draft.title).toBe('Tomas');expect(Object.keys(current.nodes)).toEqual(['P']);
});
it('preserves older nine-domain notes when using the replacement',()=>{
  const record={sourceId:'mmpi2CharacterProfile',sourceType:'framework',focus:'character',sessionId:'C:old',title:'Older character',answers:{'phase:1':'Hides insecurity.'},summary:'Hides insecurity.',questions:[]};
  initial.nodes={C:{id:'C',kind:'character',title:'Older character',body:'Hides insecurity.',description:'Hides insecurity.',narrativeWizard:record}};
  mount({targetId:'C',record});expect(dialog().textContent).toContain('Earlier nine-domain character notes');go('Review');click('Save character changes');expect(current.nodes.C.narrativeWizard.mmpi2Draft.legacyAnswers).toEqual(record.answers);expect(current.nodes.C.body).toContain('Hides insecurity.');
});

it('starts with visible unsets and seven steps, mixes controls, and supports the two-axis keyboard',()=>{
  mount();expect(dialog().querySelectorAll('.mm-steps button')).toHaveLength(7);expect(dialog().querySelector('.mm-profile-empty')).not.toBeNull();go('Body & Heart');
  expect([...dialog().querySelectorAll('.mm-main input[type="range"]')].filter(el=>!el.closest('details:not([open])'))).toHaveLength(1);
  const pad=dialog().querySelector('[aria-label="Body & health two-axis pad"]');
  act(()=>pad.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})));
  expect(dialog().querySelector('[data-input="B01 B02"]').className).toContain('mm-chosen');expect(dialog().querySelector('.mm-last-change').textContent).toContain('Body & health');
  act(()=>pad.dispatchEvent(new KeyboardEvent('keydown',{key:'u',bubbles:true})));
  expect(dialog().querySelector('[data-input="B01 B02"]').className).toContain('mm-unset');
});

it('keeps chosen and locked answers when randomising the remaining fields',()=>{
  mount();go('Body & Heart');
  act(()=>dialog().querySelector('[aria-label="Natural tempo: Restless"]').click());
  act(()=>dialog().querySelector('[aria-label="Lock Body & health"]').click());click('Randomise unset only');click('Close');
  const draft=Object.values(current.groupWizardDrafts)[0].content;expect(draft.inputs.B03).toBe(85);expect(draft.inputs.B01).toBeUndefined();expect(draft.inputs.B02).toBeUndefined();expect(draft.inputs.B04).toBeDefined();expect(draft.inputs.B11).toBeUndefined();
});

it('hides mask settings for the Open Book and labels the pad result for other styles',()=>{
  mount();go('Reveal & Mask');expect(dialog().querySelector('[aria-label="Mask two-axis pad"]')).toBeNull();choice('The Polished Front');
  expect(dialog().querySelector('.mm-quadrant').textContent).toContain('Quadrant:');expect(dialog().textContent).toContain('Hides suspicion');
  choice('The Unreliable Narrator');expect(dialog().textContent).not.toContain('Hides suspicion');expect(field('Kind of unreliable')).not.toBeNull();
});

it('enforces selection limits with counters and protects edited review sections from regeneration',()=>{
  mount();go('Details & Hooks');const stress=()=>[...dialog().querySelectorAll('.mm-checkset')].find(el=>el.querySelector('legend')?.textContent.startsWith('Stressors'));
  act(()=>{[...stress().querySelectorAll('input')].slice(0,3).forEach(el=>el.click());});
  expect(stress().querySelector('.mm-counter').textContent).toBe('3 of 3');expect(stress().querySelectorAll('input:disabled')).toHaveLength(6);expect(stress().textContent).toContain('Remove one to add another.');
  go('Review');fill(dialog().querySelector('[aria-label="Edit Personality"]'),'My own words.');
  const section=dialog().querySelector('.mm-output');expect([...section.querySelectorAll('button')].find(b=>b.textContent==='Regenerate').disabled).toBe(true);
  act(()=>section.querySelector('input[type="checkbox"]').click());act(()=>[...section.querySelectorAll('button')].find(b=>b.textContent==='Regenerate').click());
  expect(section.querySelector('textarea').value).not.toBe('My own words.');
});

it('supports all 29 answers and saving in the single-page quick form with keyboard navigation',()=>{
  mount();click('Quick form');expect(dialog().querySelectorAll('.mm-quick-row')).toHaveLength(29);fill(field('Character name'),'Quick NPC');
  const select=dialog().querySelector('[data-quick-input="B03"] select');
  act(()=>select.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})));expect(select.value).toBe('15');
  act(()=>select.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));expect(document.activeElement).toBe(dialog().querySelector('[data-quick-input="B04"] select'));
  click('Save character');expect(Object.values(current.nodes).some(n=>n.title==='Quick NPC'&&n.narrativeWizard.mmpi2Draft.inputs.B03===15)).toBe(true);
});

it('can keep more than one named local draft and resume the selected one',()=>{
  mount();fill(field('Character name'),'First draft');go('Body & Heart');act(()=>dialog().querySelector('[aria-label="Natural tempo: Slow"]').click());go('Frame');click('New draft');fill(field('Character name'),'Second draft');
  // New draft keeps the previous one; closing flushes the new one too.
  click('Close');expect(Object.values(current.groupWizardDrafts).map(d=>d.content.title).sort()).toEqual(['First draft','Second draft']);
  initial=current;act(()=>root.unmount());root=createRoot(host);mount();const first=Object.values(current.groupWizardDrafts).find(d=>d.content.title==='First draft');fill(field('Resume a named draft'),first.id);
  expect(field('Character name').value).toBe('First draft');go('Body & Heart');expect(dialog().querySelector('[aria-label="Natural tempo: Slow"]').getAttribute('aria-pressed')).toBe('true');
});

it('requires an explicit close-call choice and gives each defining dimension a way back',()=>{
  const draft=createMmpi2Draft();draft.title='Blended NPC';draft.dials={0:50,1:50,2:50,3:50,4:70,5:50,6:68,7:50,8:50,9:67};
  const record={sourceId:'mmpi2CharacterProfile',sourceType:'framework',sessionId:'C:blend',mmpi2Draft:draft};initial.nodes={C:{id:'C',kind:'character',title:'Blended NPC',narrativeWizard:record}};
  mount({targetId:'C',record});go('Reveal & Mask');expect(dialog().querySelectorAll('.mm-close-call .mm-choice')).toHaveLength(2);expect(button('Next: Details & Hooks →').disabled).toBe(true);
  choice('The Charming Rogue');expect(button('Next: Details & Hooks →').disabled).toBe(false);expect(dialog().querySelectorAll('.mm-defining-dimensions button')).toHaveLength(2);
  act(()=>dialog().querySelector('.mm-defining-dimensions button').click());expect(dialog().querySelector('main h3').textContent).toBe('Rules & Trust');
});
