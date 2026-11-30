import React, { useId } from 'react';
import { MMPI2_INPUTS, MMPI2_ANGER, MMPI2_SCALES } from '../data/mmpi2Framework.js';
import { MMPI2_CONTROLS as CONTROLS, MMPI2_FAMILIES as FAMILIES, MMPI2_SCALE_FAMILY, MMPI2_PADS, mmpi2AnswerState, mmpi2Consequence, mmpi2ControlOptions, mmpi2Progress } from '../lib/mmpi2Ux.js';

export function Mmpi2Field({label,value,onChange,multiline=false,...rest}) {
  return <label className="mm-field"><span>{label}</span>{multiline?<textarea className="field-input" rows={3} value={value||''} onChange={e=>onChange(e.target.value)} {...rest}/>:<input className="field-input" value={value||''} onChange={e=>onChange(e.target.value)} {...rest}/>}</label>;
}
export function Mmpi2Choice({selected,children,className='',...props}) {
  return <button type="button" className={`mm-choice ${className}`} aria-pressed={selected} {...props}><span className="mm-choice-check" aria-hidden="true">{selected?'✓':'○'}</span>{selected&&<span className="mm-sr">Selected: </span>}{children}</button>;
}
export function Mmpi2CheckSet({label,options,value=[],onChange,max=Infinity,ranked=false}) {
  const limited=Number.isFinite(max),atLimit=value.length>=max;
  const reorder=(index,delta)=>{const next=[...value];[next[index],next[index+delta]]=[next[index+delta],next[index]];onChange(next);};
  return <fieldset className="mm-checkset"><legend>{label}{limited&&<span className="mm-counter" aria-live="polite">{value.length} of {max}</span>}</legend><div className="mm-check-options">{options.map(option=>{
    const key=typeof option==='string'?option:option.key,text=typeof option==='string'?option:option.label,blocked=atLimit&&!value.includes(key);
    return <label key={key} title={blocked?'Remove one to add another':undefined} className={blocked?'mm-at-limit':''}><input type="checkbox" checked={value.includes(key)} disabled={blocked} onChange={e=>onChange(e.target.checked?[...value,key]:value.filter(v=>v!==key))}/><span>{text}</span></label>;
  })}</div>{atLimit&&limited&&<small className="mm-limit-note">Remove one to add another.</small>}{ranked&&value.length>1&&<ol className="mm-ranked" aria-label={`${label} order`}>{value.map((key,i)=><li key={key}><span>{options.find(o=>o.key===key)?.label||key}</span><button type="button" aria-label={`Move ${options.find(o=>o.key===key)?.label||key} earlier`} disabled={!i} onClick={()=>reorder(i,-1)}>↑</button><button type="button" aria-label={`Move ${options.find(o=>o.key===key)?.label||key} later`} disabled={i===value.length-1} onClick={()=>reorder(i,1)}>↓</button></li>)}</ol>}</fieldset>;
}
export function Mmpi2Pad({label,x,y,xLabel,yLabel,corners,onChange,unset=false,disabled=false}) {
  const id=useId();
  const setFromPointer=event=>{
    const rect=event.currentTarget.getBoundingClientRect();
    const snap=n=>Math.max(0,Math.min(100,Math.round(n/5)*5));
    onChange(snap((event.clientX-rect.left)/rect.width*100),snap(100-(event.clientY-rect.top)/rect.height*100));
  };
  return <div className={`mm-pad${unset?' is-unset':''}`}><div className="mm-pad-axis"><span>{yLabel[1]}</span><span>{xLabel[0]} ↔ {xLabel[1]}</span></div><div className="mm-pad-plot">
    <button type="button" className="mm-pad-surface" aria-label={`${label} two-axis pad`} aria-describedby={id} disabled={disabled} onPointerDown={e=>{e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture?.(e.pointerId);setFromPointer(e);}} onPointerMove={e=>{if(e.buttons===1&&e.currentTarget.hasPointerCapture?.(e.pointerId))setFromPointer(e);}} onKeyDown={e=>{
      const directions={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,5],ArrowDown:[0,-5]};
      if(directions[e.key]){e.preventDefault();const [dx,dy]=directions[e.key];onChange(Math.max(0,Math.min(100,(x??50)+dx)),Math.max(0,Math.min(100,(y??50)+dy)));}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();onChange(x??50,y??50);}
      if(e.key==='Delete'||e.key.toLowerCase()==='u'){e.preventDefault();e.stopPropagation();onChange(null,null);}
    }}><span className="mm-pad-cross" aria-hidden="true"/>{unset?<span className="mm-pad-unset">○ Unset</span>:<span className="mm-pad-dot" style={{left:`${x??50}%`,bottom:`${y??50}%`}} aria-hidden="true"/>}</button>
    <div className="mm-pad-corners">{corners.map((name,i)=><button type="button" key={name} disabled={disabled} aria-label={`${label}: ${name}`} onClick={()=>onChange(i%2?85:15,i<2?85:15)}>{name}</button>)}</div>
  </div><div className="mm-pad-axis"><span>{yLabel[0]}</span><span id={id}>Arrows adjust · U clears<span className="mm-sr">. Enter sets typical.</span></span></div></div>;
}
function ControlShell({label,family,keys,draft,onPatch,onLock,children,consequence}) {
  const state=mmpi2AnswerState(draft,keys),locked=keys.every(k=>draft.locks?.[k]),color=FAMILIES[family];
  return <fieldset className={`mm-control mm-${state}`} data-input={keys.join(' ')} style={{'--mm-accent':color.color}} onKeyDown={e=>{if((e.key==='Delete'||e.key.toLowerCase()==='u')&&!['TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();onPatch(Object.fromEntries(keys.map(k=>[k,null])),`${label} cleared`);}}}>
    <legend><span aria-hidden="true">{color.icon}</span>{label}</legend><div className="mm-control-tools"><span className="mm-answer-state">{state==='unset'?'○ Unset':state==='suggested'?'◇ Suggested':state==='partial'?'◌ Partly chosen':'✓ Chosen'}</span><button type="button" className="mm-icon-button" aria-label={`${locked?'Unlock':'Lock'} ${label}`} title={locked?'Protected from randomise':'Protect from randomise'} aria-pressed={locked} onClick={()=>onLock(keys,!locked)}>{locked?'🔒':'🔓'}</button>{state!=='unset'&&<button type="button" className="mm-icon-button" aria-label={`Clear ${label}`} title="Clear · U or Delete" onClick={()=>onPatch(Object.fromEntries(keys.map(k=>[k,null])),`${label} cleared`)}>×</button>}</div>
    {children}<p className="mm-consequence">→ {consequence||keys.map(k=>mmpi2Consequence(draft,k)).join(' ')}</p>
  </fieldset>;
}
function FineTune({row,value,onChange}) {
  return <details className="mm-fine"><summary>Fine-tune</summary><label><span>{row.left} ↔ {row.right}</span><input aria-label={`Fine-tune ${CONTROLS[row.key].label}`} type="range" min="0" max="100" step="5" value={value??50} onChange={e=>onChange(Number(e.target.value))}/></label><button type="button" className="linkbtn" onClick={()=>onChange(50)}>Set typical</button></details>;
}
export function Mmpi2Control({inputKey:key,draft,onPatch,onLock,showNumbers=false}) {
  const row=MMPI2_INPUTS.find(r=>r.key===key),control=CONTROLS[key],value=draft.inputs[key],state=mmpi2AnswerState(draft,[key]),unset=state==='unset';
  const change=value=>onPatch({[key]:value},control.label);
  const options=mmpi2ControlOptions(key),nearest=typeof value==='number'?options.reduce((best,o)=>Math.abs(o.value-value)<Math.abs(best.value-value)?o:best,options[0]):null;
  const selected=option=>!unset&&(control.kind==='anger'?value===option.value:control.kind==='binary'&&value===50?false:option===nearest);
  const strength=value==null?2:Math.abs(value-50)>37?3:Math.abs(value-50)>22?2:1;
  const capped=key==='B22'&&draft.ceiling!=='extreme',max=capped?60:100;
  return <ControlShell label={control.label} family={control.family} keys={[key]} draft={draft} onPatch={onPatch} onLock={onLock}>
    {['segments','cards','binary','anger'].includes(control.kind)&&<div className={`mm-answers mm-answers-${control.kind}`} role="group" aria-label={control.label}>{options.map((option,i)=><Mmpi2Choice key={String(option.value)} selected={selected(option)} title={option.note} aria-label={`${control.label}: ${option.label}`} className={key==='B26'?'mm-anger-option':''} style={key==='B26'?{'--mm-option-color':i===4?FAMILIES.detachment.color:i===0?FAMILIES.steady.color:FAMILIES.heat.color}:undefined} onClick={()=>change(control.kind==='binary'?(i===0?50-[15,30,45][strength-1]:50+[15,30,45][strength-1]):option.value)}>
      {key==='B26'&&<span className="mm-option-symbol" aria-hidden="true">{['≈','♨','◒','ϟ','❄'][i]}</span>}<b>{option.label}</b>{control.kind==='anger'&&<small>{option.note}</small>}
    </Mmpi2Choice>)}</div>}
    {control.kind==='binary'&&<div className="mm-strength" role="group" aria-label={`${control.label} strength`}><span>Strength</span>{[1,2,3].map(n=><button type="button" key={n} aria-label={`${control.label}: strength ${n}`} disabled={unset||value===50} title={unset||value===50?'Choose a side first':undefined} aria-pressed={!unset&&value!==50&&strength===n} onClick={()=>change(value<50?50-[15,30,45][n-1]:50+[15,30,45][n-1])}>{'●'.repeat(n)}{'○'.repeat(3-n)}</button>)}</div>}
    {control.kind==='range'&&<><div className={`mm-continuum${unset?' is-unset':''}`}><input aria-label={control.label} type="range" min="0" max={max} step="5" value={Math.min(value??50,max)} aria-valuetext={unset?'Unset':String(Math.min(value,max))} onChange={e=>change(Number(e.target.value))} onDoubleClick={()=>change(50)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();change(50);}}}/>{unset&&<button type="button" className="linkbtn" onClick={()=>change(50)}>Set typical</button>}{showNumbers&&!unset&&<output>{Math.min(value,max)}</output>}</div><div className="mm-range-anchors"><span>{row.left}</span><span>{row.right}</span></div>{capped&&<p className="mm-cap-note">Capped at 60 by the {draft.ceiling==='everyday'?'Gentle':'Dramatic'} ceiling. Higher saved values are kept.</p>}{key==='B29'&&<button type="button" className="linkbtn" onClick={()=>change(0)}>◷ Reset to a good day</button>}</>}
    {['segments','cards'].includes(control.kind)&&<FineTune row={row} value={value} onChange={change}/>}
    {showNumbers&&typeof value==='number'&&control.kind!=='range'&&<output className="mm-value">{value}</output>}
  </ControlShell>;
}
function PairControl({name,draft,onPatch,onLock}) {
  const pad=MMPI2_PADS[name];
  const state=mmpi2AnswerState(draft,pad.keys),x=draft.inputs[pad.keys[0]]??50,y=draft.inputs[pad.keys[1]]??50;
  const lines={body:['Pays attention to the body even when well.','Looks for a remedy and tells people what hurts.','Gets on with things; health rarely comes up.','Endures discomfort without mentioning it.'],trust:['Trusts readily but remembers a slight.','Searches for motives and keeps a ledger.','Usually gives people the benefit of the doubt.','Questions motives, then lets the slight go.'],social:['Seeks company, but strangers make them uneasy.','Keeps to a quiet circle and hangs back.','Starts conversations and thrives on company.','Likes solitude without feeling shy.']};
  const balanced={body:'Sometimes notices pressure through the body.',trust:'Weighs motives and decides which slights matter.',social:'Balances company with time to themselves.'};
  const consequence=state==='unset'?'Choose a corner, or leave both answers typical.':Math.abs(x-50)<15||Math.abs(y-50)<15?balanced[name]:lines[name][(y>=65?0:2)+(x>=65?1:0)];
  return <ControlShell label={pad.label} family={pad.family} keys={pad.keys} draft={draft} onPatch={onPatch} onLock={onLock} consequence={consequence}>
    <Mmpi2Pad label={pad.label} x={draft.inputs[pad.keys[0]]} y={draft.inputs[pad.keys[1]]} xLabel={pad.x} yLabel={pad.y} corners={pad.corners} unset={mmpi2AnswerState(draft,pad.keys)==='unset'} onChange={(x,y)=>onPatch({[pad.keys[0]]:x,[pad.keys[1]]:y},pad.label)}/>
  </ControlShell>;
}
function Group({label,family,children,className=''}) {
  const f=FAMILIES[family];return <section className={`mm-behaviour-group ${className}`} style={{'--mm-accent':f.color}}><h4><span aria-hidden="true">{f.icon}</span>{label}</h4>{children}</section>;
}
export function Mmpi2Behaviour({step,draft,onPatch,onLock,showNumbers}) {
  const props={draft,onPatch,onLock,showNumbers},field=key=><Mmpi2Control key={key} inputKey={key} {...props}/>;
  if(step==='body') return <><div className="mm-behaviour-grid">
    <Group label="Body & Energy" family="energy"><PairControl name="body" {...props}/>{field('B03')}{field('B04')}</Group>
    <Group label="Heart & Face" family="warmth">{field('B08')}{field('B07')}{field('B10')}</Group>
  </div><details className="mm-secondary"><summary>Fine-tune · self-belief, approval & standards</summary><div className="mm-secondary-grid">{['B05','B06','B09'].map(field)}</div></details></>;
  if(step==='trust') return <div className="mm-behaviour-grid">
    <Group label="Rules & Roots" family="drive">{['B11','B12','B13','B14','B15'].map(field)}</Group>
    <Group label="Trust & Grievance" family="threat"><PairControl name="trust" {...props}/>{field('B18')}{field('B19')}</Group>
  </div>;
  return <><Group label="People & Heat" family="heat" className="mm-anger-wide">{field('B26')}</Group><div className="mm-people-grid">
    <Group label="Inner World" family="detachment">{['B20','B21','B23'].map(field)}</Group>
    <Group label="Company & competition" family="detachment"><PairControl name="social" {...props}/>{field('B27')}</Group>
    <Group label="State · right now" family="neutral" className="mm-state-group">{field('B29')}<details className="mm-secondary"><summary>Fine-tune · reality & cultural roles</summary>{['B22','B28'].map(field)}</details></Group>
  </div></>;
}
export function Mmpi2QuickRows({draft,onPatch,onLock}) {
  const rows=MMPI2_INPUTS;
  const keyboard=(e,index,key)=>{
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const target=e.currentTarget.closest('.mm-quick-rows').querySelectorAll('select');target[Math.max(0,Math.min(rows.length-1,index+(e.key==='ArrowUp'?-1:1)))].focus();}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const options=mmpi2ControlOptions(key).filter(o=>key!=='B22'||draft.ceiling==='extreme'||o.value<=60),value=draft.inputs[key],at=options.findIndex(o=>o.value===value),next=Math.max(0,Math.min(options.length-1,at+(e.key==='ArrowLeft'?-1:1)));onPatch({[key]:options[next].value},CONTROLS[key].label);}
    if(e.key.toLowerCase()==='u'||e.key==='Delete'){e.preventDefault();onPatch({[key]:null},`${CONTROLS[key].label} cleared`);}
  };
  return <div className="mm-quick-rows"><p className="mm-help">↑ ↓ move between rows · ← → change a value · U clears an answer.</p>{rows.map((row,index)=>{
    const options=mmpi2ControlOptions(row.key),value=draft.inputs[row.key],custom=value!==undefined&&!options.some(o=>o.value===value),state=mmpi2AnswerState(draft,[row.key]);
    return <div className={`mm-quick-row mm-${state}`} key={row.key} style={{'--mm-accent':FAMILIES[CONTROLS[row.key].family].color}} data-quick-input={row.key} data-stage={row.key==='B01'?'body':row.key==='B11'?'trust':row.key==='B20'?'people':undefined}>
      <label><span>{FAMILIES[CONTROLS[row.key].family].icon} {CONTROLS[row.key].label}{row.key==='B22'&&draft.ceiling!=='extreme'&&<small className="mm-quick-cap">{draft.ceiling==='everyday'?'Gentle':'Dramatic'} ceiling · capped at 60</small>}</span><select className="field-input" aria-label={CONTROLS[row.key].label} value={value??''} onKeyDown={e=>keyboard(e,index,row.key)} onChange={e=>onPatch({[row.key]:e.target.value===''?null:row.key==='B26'?e.target.value:Number(e.target.value)},CONTROLS[row.key].label)}><option value="">○ Unset · leave typical</option>{options.map(o=><option key={String(o.value)} value={o.value} disabled={row.key==='B22'&&draft.ceiling!=='extreme'&&o.value>60}>{o.label}</option>)}{custom&&<option value={value}>Saved nuance · {mmpi2Consequence(draft,row.key)}</option>}</select></label>
      <small>{state==='suggested'?'◇ Suggested':state==='chosen'?'✓ Chosen':'○ Unset'}</small><button type="button" className="mm-icon-button" aria-label={`${draft.locks[row.key]?'Unlock':'Lock'} ${CONTROLS[row.key].label}`} aria-pressed={!!draft.locks[row.key]} onClick={()=>onLock([row.key],!draft.locks[row.key])}>{draft.locks[row.key]?'🔒':'🔓'}</button>
    </div>;
  })}</div>;
}
export function Mmpi2Profile({profile,showScores=false,empty=false,changes=[]}) {
  if(empty) return <div className="mm-profile-empty"><span aria-hidden="true">○ ⋯ ○</span><b>A shape will emerge here</b><p>Answer a few more to see the pattern. Unset answers stay typical.</p></div>;
  return <figure className="mm-profile-bars"><figcaption>Inner self <span>━</span> · Public face <span>┆</span></figcaption>{MMPI2_SCALES.map(s=>{
    const family=FAMILIES[MMPI2_SCALE_FAMILY[s.key]],change=changes.find(c=>c.key===s.key),width=n=>Math.max(0,Math.min(100,(n-30)/70*100));
    return <div key={s.key} className={`mm-profile-row${change?' mm-just-changed':''}`} tabIndex="0" style={{'--mm-accent':family.color}} title={`Scale ${s.key} ${s.abbr}: ${s.real}`}><span className="mm-dimension-name"><span aria-hidden="true">{family.icon}</span>{s.name.replace(/^The /,'')}{change&&<em aria-label={change.delta>0?'Raised':'Softened'}>{change.delta>0?'▲':'▼'}</em>}</span><div className="mm-bar-track"><i style={{width:`${width(profile.clinical[s.key])}%`}}/><span className="mm-bar-public" style={{left:`${width(profile.publicT[s.key])}%`}}/></div>{showScores&&<output>{profile.clinical[s.key]}</output>}<span className="mm-reference-tooltip">{s.abbr} · {s.real}</span></div>;
  })}</figure>;
}
