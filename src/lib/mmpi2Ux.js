import { MMPI2_INPUTS, MMPI2_ANGER, MMPI2_SCALES } from '../data/mmpi2Framework.js';
import { createMmpi2Draft, editMmpi2Input, prefillMmpi2, deriveMmpi2 } from './mmpi2Wizard.js';

export const MMPI2_STEPS = [
  {key:'frame',label:'Frame',icon:'◇'},
  {key:'body',label:'Body & Heart',icon:'♥',groups:[0,1]},
  {key:'trust',label:'Rules & Trust',icon:'⚖',groups:[2,3]},
  {key:'people',label:'Inner World & People',icon:'☾',groups:[4,5]},
  {key:'mask',label:'Reveal & Mask',icon:'◐'},
  {key:'details',label:'Details & Hooks',icon:'⚓'},
  {key:'review',label:'Review',icon:'✓'},
];
export const MMPI2_FAMILIES = {
  energy:{color:'#FBBF24',icon:'⚡'},warmth:{color:'#F472B6',icon:'♥'},drive:{color:'#FB923C',icon:'➚'},threat:{color:'#A78BFA',icon:'◉'},
  mood:{color:'#94AAC9',icon:'☁'},detachment:{color:'#60A5FA',icon:'☾'},unusual:{color:'#22D3EE',icon:'✦'},heat:{color:'#F87171',icon:'♨'},steady:{color:'#86EFAC',icon:'≈'},neutral:{color:'#A5B4C8',icon:'○'},
};
export const MMPI2_SCALE_FAMILY = {'1':'mood','2':'mood','3':'warmth','4':'drive','5':'unusual','6':'threat','7':'threat','8':'detachment','9':'energy','0':'detachment'};
export const MMPI2_CEILINGS = {everyday:'Gentle',dramatic:'Dramatic',extreme:'Dark'};
const choices = (...rows) => rows.map(([label,value,note])=>({label,value,note}));
export const MMPI2_CONTROLS = {
  B01:{label:'Where pressure lands',family:'mood',kind:'padAxis'}, B02:{label:'Attention to health',family:'mood',kind:'padAxis'},
  B03:{label:'Natural tempo',family:'energy',kind:'segments',options:choices(['Slow',15,'Conserves energy and takes their time.'],['Steady',50,'Keeps a measured pace.'],['Restless',85,'Talks fast and starts several things at once.'])},
  B04:{label:'Emotional weather',family:'mood',kind:'segments',options:choices(['Bright',10,'Finds something to look forward to.'],['Fair',30,'Usually sees a way through.'],['Mixed',50,'Has ordinary ups and downs.'],['Grey',70,'Pleasure takes an effort.'],['Heavy',90,'Carries a weight into most situations.'])},
  B05:{label:'Belief in their own importance',family:'energy',kind:'segments',options:choices(['Underplays it',10,'Downplays their abilities.'],['Modest',30,'Lets their work speak first.'],['Grounded',50,'Has a realistic sense of their place.'],['Ambitious',70,'Expects to do something significant.'],['Destined',90,'Makes plans on a grand scale.'])},
  B06:{label:'Need to be liked',family:'warmth',kind:'cards',options:choices(['Indifferent',15,'Can live without the room’s approval.'],['Craves approval',85,'Looks for affection and takes disapproval to heart.'])},
  B07:{label:'Talking about problems',family:'warmth',kind:'cards',options:choices(['Blunt',15,'Names the problem, even if it stings.'],['Tactful',50,'Makes room for difficult truths.'],['“All fine”',85,'Smiles and insists there is nothing wrong.'])},
  B08:{label:'A decision looms',family:'threat',kind:'cards',options:choices(['Decide & sleep',10,'Makes a choice and sleeps that night.'],['Weigh it',40,'Checks the options, then chooses.'],['Circle it',70,'Reopens the decision after making it.'],['Rehearse doom',95,'Imagines everything that could go wrong.'])},
  B09:{label:'Order and standards',family:'threat',kind:'segments',options:choices(['Easy mess',15,'Can work around a little disorder.'],['Tidy',50,'Likes enough order to get on with things.'],['Perfectionist',85,'Rechecks lists and feels each lapse.'])},
  B10:{label:'How they rate themselves',family:'mood',kind:'range'},
  B11:{label:'Authority and rules',family:'drive',kind:'cards',options:choices(['Follows the chain',10,'Respects the chain of command.'],['Bends quietly',40,'Finds room around a restriction.'],['Breaks on principle',70,'Pushes back when a rule feels wrong.'],['Breaks on whim',95,'Refuses the leash and acts anyway.'])},
  B12:{label:'Family of origin',family:'drive',kind:'cards',options:choices(['Close',10,'Keeps in touch and expects support.'],['Civil',40,'Gets along without sharing everything.'],['Strained',70,'Old friction follows them home.'],['Estranged',95,'Keeps distance from old wounds.'])},
  B13:{label:'Between wanting and doing',family:'drive',kind:'binary',options:choices(['Planner',20,'Waits, plans and considers the cost.'],['Acts now',80,'Takes the chance; consequences come later.'])},
  B14:{label:'After hurting someone',family:'warmth',kind:'cards',options:choices(['Guilt for weeks',15,'Replays the hurt long after the event.'],['Apologises, moves on',50,'Tries to repair things, then carries on.'],['Shrugs it off',85,'Rationalises it and turns to the next thing.'])},
  B15:{label:'First impressions',family:'energy',kind:'segments',options:choices(['Forgettable',15,'Hangs back on a first meeting.'],['Pleasant',50,'Makes an ordinary, friendly impression.'],['Dazzling',85,'Wins a room before people know them.'])},
  B16:{label:'Reading motives',family:'threat',kind:'padAxis'},B17:{label:'Slights and injustices',family:'threat',kind:'padAxis'},
  B18:{label:'Moral stance',family:'threat',kind:'binary',options:choices(['Pragmatic',20,'Makes room for grey areas.'],['Principled',80,'Holds to a principle even at a personal cost.'])},
  B19:{label:'Response to criticism',family:'threat',kind:'segments',options:choices(['Thick-skinned',15,'Lets criticism slide off.'],['Stung',50,'Feels the sting, then recovers.'],['Replays it',85,'Rehearses the critique long afterwards.'])},
  B20:{label:'Sense of belonging',family:'detachment',kind:'segments',options:choices(['At home',15,'Feels there is a place for them.'],['Apart',50,'Connects in some settings, stands apart in others.'],['Alien',85,'Feels that nobody truly gets them.'])},
  B21:{label:'How thoughts move',family:'unusual',kind:'cards',options:choices(['Concrete',15,'Follows a practical, familiar line.'],['Inventive',50,'Makes imaginative but shareable connections.'],['Private symbols',85,'Connects ideas through a personal pattern.'])},
  B22:{label:'Grip on shared reality',family:'unusual',kind:'range'},
  B23:{label:'Emotional connection',family:'detachment',kind:'segments',options:choices(['Feels and shows',15,'Lets people see what moves them.'],['Guarded',50,'Chooses when to let feelings show.'],['Cut off',85,'Keeps feeling at a distance.'])},
  B24:{label:'Social battery',family:'detachment',kind:'padAxis'},B25:{label:'Among strangers',family:'detachment',kind:'padAxis'},
  B26:{label:'Anger style',family:'heat',kind:'anger'},
  B27:{label:'Pace and competition',family:'drive',kind:'binary',options:choices(['Easygoing',20,'Can wait and let others set the pace.'],['Hard-driving',80,'Pushes forward and resents being slowed.'])},
  B28:{label:'Interests and cultural roles',family:'unusual',kind:'range'},
  B29:{label:'Right now',family:'neutral',kind:'range'},
};
export const MMPI2_PADS = {
  body:{label:'Body & health',keys:['B01','B02'],family:'energy',x:['Physically fine','Body suffers'],y:['Ignores it','Talks about it'],corners:['Robust, attentive','Seeks a remedy','Unbothered','Silent sufferer']},
  trust:{label:'Trust & grievance',keys:['B16','B17'],family:'threat',x:['Face value','Assumes an angle'],y:['Lets it go','Keeps a ledger'],corners:['Ledger-keeper','Watchful','Trusting','Cynic']},
  social:{label:'Crowds & strangers',keys:['B24','B25'],family:'detachment',x:['Recharged','Drained'],y:['Poised','Self-conscious'],corners:['Anxious socialite','Shy recluse','Life of the party','Contented loner']},
};
const own = (object,key) => Object.prototype.hasOwnProperty.call(object||{},key)&&object[key]!==undefined;
export function prepareMmpi2UxDraft(value, record, name='') {
  const draft=JSON.parse(JSON.stringify(value||createMmpi2Draft(record,name)));
  const oldSteps={setup:'frame',archetype:'frame',dials:'body',signature:'body',reveal:'mask',modifiers:'details',hooks:'details','group:0':'body','group:1':'body','group:2':'trust','group:3':'trust','group:4':'people','group:5':'people'};
  if (!value&&!record) {draft.inputs={};draft.path='B';}
  draft.step=oldSteps[draft.step]||draft.step||'frame';
  if (!MMPI2_STEPS.some(s=>s.key===draft.step)) draft.step='frame';
  draft.uxVersion=1;
  draft.startMode ||= draft.archetype?'preset':'blank';
  draft.answerState ||= Object.fromEntries(MMPI2_INPUTS.filter(r=>own(draft.inputs,r.key)).map(r=>[r.key,'chosen']));
  draft.locks ||= {};draft.sectionLocks ||= Object.fromEntries(Object.keys(draft.sections||{}).map(k=>[k,true]));
  return draft;
}
export function mmpi2AnswerState(draft,keys) {
  const states=keys.map(key=>own(draft.inputs,key)?draft.answerState?.[key]||'chosen':'unset');
  return states.every(s=>s==='unset')?'unset':states.every(s=>s==='suggested')?'suggested':states.includes('unset')?'partial':'chosen';
}
export function mmpi2Progress(draft,step) {
  const keys=MMPI2_INPUTS.filter(r=>!step?.groups||step.groups.includes(r.group)).map(r=>r.key);
  const chosen=keys.filter(k=>own(draft.inputs,k)&&draft.answerState?.[k]!=='suggested').length;
  const suggested=keys.filter(k=>own(draft.inputs,k)&&draft.answerState?.[k]==='suggested').length;
  return {chosen,suggested,unset:keys.length-chosen-suggested,total:keys.length};
}
export function chooseMmpi2Values(draft,patch) {
  let next=draft;
  for (const [key,value] of Object.entries(patch)) {
    next=editMmpi2Input(next,key,value??(key==='B26'?undefined:50));
    next={...next,answerState:{...next.answerState,[key]:value==null?'unset':'chosen'}};
    if (value==null) {next.inputs={...next.inputs};delete next.inputs[key];}
  }
  return next;
}
export function suggestMmpi2Preset(draft,key,tier=draft.tier) {
  let next=prefillMmpi2(draft,key,tier);
  next.inputs={...Object.fromEntries(MMPI2_INPUTS.filter(r=>r.key!=='B26').map(r=>[r.key,50])),...next.inputs};
  next.answerState=Object.fromEntries(MMPI2_INPUTS.filter(r=>own(next.inputs,r.key)).map(r=>[r.key,'suggested']));
  for (const [key,locked] of Object.entries(draft.locks||{})) if (locked) {
    next=chooseMmpi2Values(next,{[key]:own(draft.inputs,key)?draft.inputs[key]:null});
    next.answerState[key]=draft.answerState?.[key]||'chosen';
  }
  return next;
}
export function randomiseMmpi2Unset(draft,groups=null,rand=Math.random) {
  const keys=MMPI2_INPUTS.filter(r=>(!groups||groups.includes(r.group))&&!draft.locks?.[r.key]&&mmpi2AnswerState(draft,[r.key])==='unset').map(r=>r.key);
  return keys.reduce((next,key)=>chooseMmpi2Values(next,{[key]:key==='B26'?MMPI2_ANGER[Math.min(4,Math.floor(rand()*5))].key:Math.max(0,Math.min(key==='B22'&&draft.ceiling!=='extreme'?60:100,Math.round((35+rand()*30)/5)*5))}),draft);
}
export function mmpi2ControlOptions(key) {
  const control=MMPI2_CONTROLS[key];
  if (key==='B26') return MMPI2_ANGER.map(a=>({label:a.name,value:a.key,note:a.detail}));
  return control.options||[15,50,85].map((value,i)=>({value,label:[MMPI2_INPUTS.find(r=>r.key===key).left,'Typical',MMPI2_INPUTS.find(r=>r.key===key).right][i]}));
}
export function mmpi2Consequence(draft,key) {
  if (mmpi2AnswerState(draft,[key])==='unset') return 'Leave typical, or choose what fits.';
  const value=draft.inputs[key],control=MMPI2_CONTROLS[key];
  if(key==='B26') return MMPI2_ANGER.find(a=>a.key===value)?.detail||'Choose how their anger shows.';
  if(control.options) return [...control.options].sort((a,b)=>Math.abs(a.value-value)-Math.abs(b.value-value))[0].note;
  const middle={B01:'Pressure sometimes shows in the body.',B02:'Gives health ordinary attention.',B10:'Has a realistic mix of confidence and doubt.',B16:'Weighs motives before deciding whom to trust.',B17:'Remembers some slights and lets others go.',B22:'Keeps imagination and shared experience distinct.',B24:'Balances company with time alone.',B25:'Finds their footing after a first meeting.',B28:'Mixes familiar interests with individual tastes.',B29:'Has some strain, with room to cope.'};
  const row=MMPI2_INPUTS.find(r=>r.key===key);
  return value<35?row.left+'.':value>65?row.right+'.':middle[key]||'A typical expression of this trait.';
}
export function mmpi2StepForScale(key) {
  return ['1','2','3','7','9'].includes(String(key))?'body':['4','6'].includes(String(key))?'trust':'people';
}
export function mmpi2ChangeNotice(before,after,label) {
  const a=deriveMmpi2(before),b=deriveMmpi2(after);
  let changes=MMPI2_SCALES.filter(s=>a.clinical[s.key]!==b.clinical[s.key]).map(s=>({key:s.key,delta:b.clinical[s.key]-a.clinical[s.key]})).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta));
  if(!changes.length)changes=MMPI2_SCALES.filter(s=>a.publicT[s.key]!==b.publicT[s.key]).map(s=>({key:s.key,delta:b.publicT[s.key]-a.publicT[s.key],public:true})).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta));
  const first=changes[0];
  return {id:Date.now(),changes,text:first?`${label} ${first.delta>0?'raised':'softened'} ${MMPI2_SCALES.find(s=>s.key===first.key).name.replace(/^The /,first.public?'the public ':'the ')}.`:`${label} updated. The overall pattern stays steady.`};
}
export function regenerateMmpi2Section(draft,key) {
  if (draft.sectionLocks?.[key]) return draft;
  const sections={...draft.sections};delete sections[key];
  return {...draft,sections};
}
