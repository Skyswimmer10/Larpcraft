import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame, useDispatch, useLibrary, useLibraryDispatch } from '../state/store.jsx';
import { locateGraph } from '../state/reducer.js';
import { mmpi2Framework as SOURCE, MMPI2_ID } from '../data/mmpi2Framework.js';
import { deriveMmpi2, mmpi2Sections, mmpi2Questions, mmpi2Answers } from '../lib/mmpi2Wizard.js';
import { MMPI2_STEPS as STEPS, MMPI2_CEILINGS, prepareMmpi2UxDraft, mmpi2Progress, chooseMmpi2Values, suggestMmpi2Preset, randomiseMmpi2Unset, mmpi2ChangeNotice, regenerateMmpi2Section } from '../lib/mmpi2Ux.js';
import { createWizardNode, appendWizardResult, reviseWizardResult, wizardLibraryRecord } from '../lib/narrativeWizard.js';
import { visibleCanvasPlacement } from './FlowCanvas.jsx';
import { Mmpi2Behaviour, Mmpi2QuickRows, Mmpi2Profile } from './Mmpi2Controls.jsx';
import { Mmpi2Frame, Mmpi2PresetPicker, Mmpi2RevealMask, Mmpi2DetailsHooks, Mmpi2Review } from './Mmpi2Stages.jsx';
import FrameworkExampleButton, { useFrameworkExample } from './FrameworkExampleButton.jsx';
import './Mmpi2Wizard.css';
export { downloadMmpi2Pdf } from '../lib/mmpi2Export.js';
export { Mmpi2Profile as Mmpi2Chart } from './Mmpi2Controls.jsx';

const scopeKey = scope => JSON.stringify([scope?.coll||'nodes',scope?.parentPath||(scope?.parentId?[scope.parentId]:[])]);
const stamp = value => new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Riga'}).format(value);
export default function Mmpi2Wizard(props) {
  const game=useGame(),dispatch=useDispatch(),library=useLibrary(),libraryDispatch=useLibraryDispatch();
  return <Mmpi2Workshop {...props} environment={{game,dispatch,library,libraryDispatch}}/>;
}
export function Mmpi2Workshop({environment,targetId:initialTargetId,scope={coll:'nodes'},record:requestedRecord,onClose,onSaved,onBack}) {
  const example = useFrameworkExample();
  const {game,dispatch,libraryDispatch}=environment,graph=locateGraph(game,scope),initialTarget=graph.nodes[initialTargetId];
  const validTarget=initialTarget?.kind==='character'?initialTarget:null;
  const record=requestedRecord||[validTarget?.narrativeWizard,...(validTarget?.narrativeWizardHistory||[])].find(r=>r?.sourceId===MMPI2_ID);
  const baseKey=useRef(JSON.stringify(['mmpi2-v2',scope,validTarget?.id||'',record?.sessionId||''])).current;
  const candidates=Object.values(game.groupWizardDrafts||{}).filter(row=>row.sourceId===MMPI2_ID&&scopeKey(row.scope)===scopeKey(scope)&&(!validTarget||row.targetId===validTarget.id)&&(record?(row.sessionId===record.sessionId||row.id===baseKey):!row.sessionId)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const initialDraft=useRef(candidates[0]).current;
  const [activeKey,setActiveKey]=useState(initialDraft?.id||baseKey);
  const [draft,setDraft]=useState(()=>example?.draft || prepareMmpi2UxDraft(initialDraft?.content,record,validTarget?.title));
  const [targetId,setTargetId]=useState(initialDraft?.targetId||validTarget?.id||'');
  const [showNumbers,setShowNumbers]=useState(false),[includeLibrary,setIncludeLibrary]=useState(false),[error,setError]=useState(''),[savedAt,setSavedAt]=useState(initialDraft?.updatedAt||0),[recent,setRecent]=useState(null);
  const [profileOpen,setProfileOpen]=useState(false);
  const dialog=useRef(null),main=useRef(null),latest=useRef(draft),stopped=useRef(false),saving=useRef(false),history=useRef([]);
  latest.current=draft;
  const profile=useMemo(()=>deriveMmpi2(draft),[draft]);
  const sections=useMemo(()=>({...mmpi2Sections(draft,profile),...draft.sections}),[draft,profile]);
  const progress=mmpi2Progress(draft),index=Math.max(0,STEPS.findIndex(s=>s.key===draft.step)),step=STEPS[index],target=graph.nodes[targetId];
  const empty=progress.chosen+progress.suggested<10&&!draft.dials;
  const revealEmpty=progress.chosen+progress.suggested===0&&!draft.dials;
  const needsBlend=!revealEmpty&&profile.code.kind==='blend'&&!profile.code.candidates.some(c=>c.key===draft.overrides.code_pick);
  const edit=(update,label)=>{
    const before=latest.current,next=typeof update==='function'?update(before):{...before,...update};
    if(next===before)return;
    history.current=[...history.current.slice(-19),before];latest.current=next;setDraft(next);stopped.current=false;setSavedAt(0);setError('');
    if(label||before.inputs!==next.inputs||before.dials!==next.dials||before.mask!==next.mask||before.overrides!==next.overrides)setRecent(mmpi2ChangeNotice(before,next,label||'Profile'));
  };
  const patch=(key,part,value)=>edit(d=>({...d,[key]:{...d[key],[part]:value}}),key==='mask'?'Mask':key==='hooks'?'Story hooks':'Details');
  const persist=()=>{
    if(example||stopped.current)return;
    const updatedAt=Date.now();
    dispatch({type:'SAVE_GROUP_DRAFT',draft:{id:activeKey,sourceId:MMPI2_ID,scope,targetId,sessionId:record?.sessionId,content:latest.current,updatedAt}});
    setSavedAt(updatedAt);
  };
  const close=()=>{persist();onClose();};
  useEffect(()=>{const el=dialog.current,before=document.activeElement;el.showModal();return()=>{el.close();before?.focus?.();};},[]);
  useEffect(()=>{const timer=setTimeout(persist,450);return()=>clearTimeout(timer);},[draft,targetId,activeKey,dispatch]);
  useEffect(()=>{if(!draft.quick){main.current?.scrollTo?.(0,0);main.current?.focus();}},[draft.step,draft.quick]);
  useEffect(()=>{if(draft.quick)requestAnimationFrame(()=>main.current?.querySelector(`[data-stage="${draft.step}"]`)?.scrollIntoView?.({block:'start'}));},[draft.quick,activeKey]);
  useEffect(()=>{if(!recent)return;const timer=setTimeout(()=>setRecent(null),2000);return()=>clearTimeout(timer);},[recent]);
  const go=key=>{
    edit({step:key});
    if(latest.current.quick)requestAnimationFrame(()=>main.current?.querySelector(`[data-stage="${key}"]`)?.scrollIntoView?.({block:'start'}));
  };
  const onPatch=(values,label)=>edit(d=>chooseMmpi2Values(d,values),label);
  const onLock=(keys,value)=>edit(d=>({...d,locks:{...d.locks,...Object.fromEntries(keys.map(k=>[k,value]))}}));
  const choose=(key,tier)=>edit(d=>({...suggestMmpi2Preset(d,key,tier),startMode:'preset'}),'Archetype preset');
  const randomise=groups=>{const before=latest.current,next=randomiseMmpi2Unset(before,groups);if(next===before)setRecent({id:Date.now(),changes:[],text:'No unset, unprotected answers remain here.'});else edit(next,'Randomised unset answers');};
  const onResume=id=>{
    const saved=candidates.find(row=>row.id===id);if(!saved)return;
    persist();const next=prepareMmpi2UxDraft(saved.content);latest.current=next;setDraft(next);setActiveKey(saved.id);setTargetId(saved.targetId||'');setSavedAt(saved.updatedAt||0);history.current=[];setRecent(null);
  };
  const onNew=()=>{persist();const next=prepareMmpi2UxDraft();latest.current=next;setDraft(next);setActiveKey(`${baseKey}:${crypto.randomUUID()}`);setTargetId('');setSavedAt(0);history.current=[];setRecent(null);};
  const undo=()=>{const previous=history.current.pop();if(previous){latest.current=previous;setDraft(previous);setSavedAt(0);setRecent({id:Date.now(),changes:[],text:'Previous choices restored.'});}};
  const save=()=>{
    if(example||saving.current||!draft.title.trim()||targetId&&!target||needsBlend)return;
    saving.current=true;
    try {
      const id=targetId||`MMPI2-${crypto.randomUUID()}`;
      let node=createWizardNode({source:SOURCE,type:'framework',title:draft.title,context:draft.role,roles:[],questions:mmpi2Questions(draft),answers:mmpi2Answers(draft),focus:'character',id,position:visibleCanvasPlacement({x:100,y:100}),characterTemplate:game.meta.characterCardTemplate,mmpi2Draft:draft});
      if(record?.sessionId)node.narrativeWizard.sessionId=record.sessionId;
      if(target)node=record?reviseWizardResult({...target,narrativeWizard:record},node,SOURCE):appendWizardResult(target,node);
      stopped.current=true;
      dispatch({type:'BATCH',actions:[{type:target?'GRAPH_UPDATE_NODE':'GRAPH_ADD_NODE',scope,...(target?{id:target.id,patch:node}:{node})},{type:'REMOVE_GROUP_DRAFT',id:activeKey}]});
      if(includeLibrary)libraryDispatch({type:'ADD_ENTITY',...wizardLibraryRecord(node,`LIB-MMPI2-${crypto.randomUUID()}`)});
      onSaved?.(node.id);onClose();
    }catch(reason){stopped.current=false;setError(reason.message);}finally{saving.current=false;}
  };
  const frame=<Mmpi2Frame draft={draft} edit={edit} patch={patch} onChoose={choose} onRandom={()=>randomise(null)} targetId={targetId} onTarget={id=>{setTargetId(id);if(id&&!draft.title.trim())edit({title:graph.nodes[id].title||graph.nodes[id].name});}} characters={Object.values(graph.nodes).filter(n=>n.kind==='character')} record={record} drafts={candidates.map(row=>({...row,content:prepareMmpi2UxDraft(row.content)}))} onResume={onResume} onNew={onNew}/>;
  const mask=<Mmpi2RevealMask draft={draft} profile={profile} patch={patch} edit={edit} onGo={go} empty={revealEmpty}/>;
  const details=<Mmpi2DetailsHooks draft={draft} profile={profile} edit={edit} patch={patch} showNumbers={showNumbers}/>;
  const review=<Mmpi2Review draft={draft} profile={profile} sections={sections} edit={edit} patch={patch} onGo={go} onRegenerate={key=>edit(d=>regenerateMmpi2Section(d,key))} onKeep={(key,keep)=>edit(d=>({...d,sections:keep?{...d.sections,[key]:sections[key]}:d.sections,sectionLocks:{...d.sectionLocks,[key]:keep}}))} showNumbers={showNumbers} includeLibrary={includeLibrary} onIncludeLibrary={setIncludeLibrary} onError={setError} needsBlend={needsBlend}/>;
  return createPortal(<dialog ref={dialog} className={`mm-wizard${draft.quick?' mm-quick-mode':''}${profileOpen?' mm-profile-open':''}`} aria-label="MMPI-2 Character Wizard" onCancel={e=>{e.preventDefault();e.stopPropagation();if(profileOpen)setProfileOpen(false);else close();}}>
    <header className="mm-header"><div><small>Character writing · {MMPI2_CEILINGS[draft.ceiling]} ceiling</small><h2>MMPI-2 Character Wizard</h2></div><div className="mm-header-actions"><FrameworkExampleButton sourceId={MMPI2_ID} /><button type="button" className="btn small mm-profile-toggle" aria-expanded={profileOpen} onClick={()=>setProfileOpen(!profileOpen)}>Character profile</button><button type="button" className="btn small" aria-pressed={!!draft.quick} onClick={()=>edit({quick:!draft.quick})}>{draft.quick?'Guided steps':'Quick form'}</button><button type="button" className="btn small" onClick={close}>Close</button></div></header>
    <div className="mm-body"><nav className="mm-steps" aria-label="Character wizard steps">{STEPS.map((row,i)=>{const count=row.groups?mmpi2Progress(draft,row):null;return <button type="button" key={row.key} aria-label={`Step ${i+1}: ${row.label}`} aria-current={step.key===row.key?'step':undefined} onClick={()=>go(row.key)}><span className="mm-step-number">{count&&!count.unset?'✓':i+1}</span><span><b>{row.icon} {row.label}</b>{count&&<small>{count.chosen} of {count.total} chosen{count.suggested?` · ${count.suggested} suggested`:''}</small>}</span></button>;})}<small className="mm-total-progress">{progress.chosen} chosen · {progress.suggested} suggested<br/>{progress.unset} left typical</small></nav>
      <main ref={main} tabIndex="-1" className="mm-main">
        <div className="mm-stage-heading"><div><small>{draft.quick?'One-page workspace':`Step ${index+1} of ${STEPS.length}`}</small><h3>{draft.quick?'Quick form':step.label}</h3></div><button type="button" className="linkbtn" disabled={!history.current.length} onClick={undo}>↶ Undo</button></div>
        {draft.quick?<>
          <section data-stage="frame" className="mm-quick-section"><h4>◇ Frame</h4>{frame}</section>
          <section data-stage="body" className="mm-quick-section"><div className="mm-behaviour-toolbar"><h4>♥ Behaviour</h4><Mmpi2PresetPicker draft={draft} onChoose={choose} compact/><button type="button" className="btn small" onClick={()=>randomise(null)}>Randomise unset only</button></div><Mmpi2QuickRows draft={draft} onPatch={onPatch} onLock={onLock}/></section>
          <section data-stage="mask" className="mm-quick-section"><h4>◐ Reveal & Mask</h4>{mask}</section><section data-stage="details" className="mm-quick-section"><h4>⚓ Details & Hooks</h4>{details}</section><section data-stage="review" className="mm-quick-section"><h4>✓ Review & save</h4>{review}</section>
        </>:<>
          {step.key==='frame'&&frame}
          {step.groups&&<><div className="mm-behaviour-toolbar"><span>{MMPI2_CEILINGS[draft.ceiling]} ceiling</span><Mmpi2PresetPicker draft={draft} onChoose={choose} compact/><button type="button" className="btn small" onClick={()=>randomise(step.groups)}>Randomise unset only</button></div><Mmpi2Behaviour step={step.key} draft={draft} onPatch={onPatch} onLock={onLock} showNumbers={showNumbers}/></>}
          {step.key==='mask'&&mask}{step.key==='details'&&details}{step.key==='review'&&review}
        </>}
        {draft.legacySummary&&<details><summary>Earlier nine-domain character notes</summary><p className="mm-prose">{draft.legacySummary}</p><small>Kept as written.</small></details>}{error&&<p role="alert">{error}</p>}
      </main>
      <aside className="mm-preview" aria-label="Live character profile"><button type="button" className="btn small mm-preview-close" aria-label="Close character profile" onClick={()=>setProfileOpen(false)}>Close profile</button><small>CHARACTER SO FAR</small><h3>{draft.title||'Your character'}</h3><div className="mm-leaning"><span>Leaning</span><b className="mm-archetype">{empty?'Still taking shape':profile.code.name}</b></div><Mmpi2Profile profile={profile} empty={empty} showScores={showNumbers} changes={recent?.changes||[]}/><p className="mm-last-change" role="status">{recent?.text||'Choose behaviour to see what changes.'}</p><label className="mm-check"><input type="checkbox" checked={showNumbers} onChange={e=>setShowNumbers(e.target.checked)}/>Show numbers</label><p className="mm-help">{progress.unset} unset answers will stay typical. Suggested answers can be changed like any other choice.</p><small className="mm-storage-note">Drafts are stored with this local game. File exports include them.</small></aside>
    </div>
    <footer className="mm-footer"><div className="mm-footer-left">{onBack&&<button type="button" className="btn small" onClick={()=>{persist();onBack();}}>Catalogue</button>}{index>0&&!draft.quick&&<button type="button" className="btn small" onClick={()=>go(STEPS[index-1].key)}>Back</button>}<div className="mm-save-status" role="status"><b>{example?'Example · temporary':savedAt?`✓ Draft saved ${stamp(savedAt)}`:'Saving draft…'}</b><small>{draft.title||'Unnamed character'} · {draft.quick?'Quick form':`step ${index+1}`} · {progress.unset} unset</small></div></div><div>{step.key!=='review'&&<button type="button" className="btn small" onClick={()=>go('review')}>Review now</button>}{step.key==='review'||draft.quick?<button type="button" className="btn primary" disabled={!!example||!draft.title.trim()||!!targetId&&!target||needsBlend} title={needsBlend?'Choose a close-call reading in Reveal & Mask':undefined} onClick={save}>{targetId?'Save character changes':'Save character'}</button>:<button type="button" className="btn primary" disabled={step.key==='mask'&&needsBlend} onClick={()=>go(STEPS[index+1].key)}>Next: {STEPS[index+1].label} →</button>}</div></footer>
  </dialog>,document.body);
}
