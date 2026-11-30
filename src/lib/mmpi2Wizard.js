import { MMPI2_SCALES as SCALES, MMPI2_CODE_SCALES as CODE, MMPI2_INPUTS as INPUTS, MMPI2_ARCHETYPES as CARDS, MMPI2_ANGER as ANGER, MMPI2_MASKS as MASKS, MMPI2_PSY5 as PSY5, MMPI2_CONTENT as CONTENT, MMPI2_FACETS as FACETS } from '../data/mmpi2Framework.js';

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number(n) || 0));
const clone = value => JSON.parse(JSON.stringify(value));
// Match the Python reference's ties-to-even rounding (also used in its examples).
const round = n => Math.abs(n-Math.floor(n)-.5)<1e-9 ? Math.floor(n)%2===0?Math.floor(n):Math.ceil(n) : Math.round(n);
const priority = ['4','6','8','2','7','9','3','1'];
export const mmpi2Scale = key => SCALES.find(row => row.key === String(key));
export const mmpi2Card = key => CARDS.find(row => row.key === key);
const capFor = ceiling => ceiling === 'everyday' ? 74 : 100;
const capScore = (n, ceiling) => round(clamp(n, 30, capFor(ceiling)));
export const mmpi2Band = (score, key) => score < (key === '0' ? 45 : key === '5' ? 35 : 40) ? 'low' : score < 60 ? 'average' : score < 65 ? 'moderate' : score < 75 ? 'high' : 'extreme';
export function dialToT(value) {
  const v = clamp(value), stops = [[0,30],[15,39],[16,40],[50,59],[51,60],[62,64],[63,65],[84,74],[85,75],[100,100]];
  const i = stops.findIndex(([x]) => v <= x);
  if (i <= 0) return 30;
  const [a,b] = stops[i-1], [c,d] = stops[i];
  return round(b + (v-a) / (c-a) * (d-b));
}
export function tToDial(t) {
  const stops = [[30,0],[39,15],[40,16],[59,50],[60,51],[64,62],[65,63],[74,84],[75,85],[100,100]], v = clamp(t,30,100);
  const i = stops.findIndex(([x]) => v <= x);
  if (i <= 0) return 0;
  const [a,b] = stops[i-1], [c,d] = stops[i];
  return b + (v-a)/(c-a)*(d-b);
}

export function createMmpi2Draft(record, name = '') {
  if (record?.mmpi2Draft) return clone(record.mmpi2Draft);
  return {
    version:2,title:name || record?.title || '',role:'',media:['larp'],ceiling:'dramatic',path:'A',tier:'marked',step:'setup',seed:7,
    inputs:Object.fromEntries(INPUTS.filter(row => row.key !== 'B26').map(row => [row.key,50])),
    mask:{style:'open',thickness:20,insight:80,canSlip:true,buriedWatcher:false,flavour:'contradictor',unravelsLate:false,gain:''},
    optional:{fears:[],vice:{status:'none',types:[]}},overrides:{psy5_T:{},facets:{},relationships:{}},
    hooks:{stressors:[],want:'',wound:''},sections:{},
    ...(record ? {legacyAnswers:clone(record.answers || {}),legacySummary:record.summary || Object.entries(record.answers||{}).filter(([,v])=>typeof v==='string'&&v.trim()).map(([k,v])=>`${record.questions?.find(q=>q.key===k)?.prompt||k}: ${v}`).join('\n\n')} : {}),
  };
}

function meanDeviation(inputs, weights, gain = 1) {
  const rows = Object.entries(weights), divisor = rows.reduce((n,[,w]) => n+Math.abs(w),0);
  return 50 + gain * rows.reduce((n,[key,w]) => n+w*((inputs[key] ?? 50)-50),0)/(divisor || 1);
}
function weightedScores(inputs, field, keys, gain) {
  return Object.fromEntries(keys.map(key => [key,meanDeviation(inputs,Object.fromEntries(INPUTS.filter(row => row[field]?.[key]).map(row => [row.key,row[field][key]])),gain)]));
}
export function scoreMmpi2(inputs = {}, ceiling = 'dramatic') {
  const effective = {...inputs,B22:Math.min(inputs.B22 ?? 50, ceiling === 'extreme' ? 100 : 60)};
  const clinical = weightedScores(effective,'clinical',SCALES.map(s => s.key),1);
  const modifiers = weightedScores(effective,'modifiers',[...Object.keys(PSY5),...Object.keys(CONTENT)],.8);
  const anger = ANGER.find(row => row.key === inputs.B26);
  for (const [k,v] of Object.entries(anger?.clinical || {})) clinical[k] += v;
  for (const [k,v] of Object.entries(anger?.modifiers || {})) modifiers[k] += v;
  const rcd = (effective.B29 ?? 50)-50;
  for (const [k,w] of Object.entries({2:.35,7:.35,8:.25,1:.25,3:.15})) clinical[k] += w*rcd;
  modifiers.NEGE += .2*rcd;
  return {clinical:Object.fromEntries(Object.entries(clinical).map(([k,v]) => [k,capScore(v,ceiling)])),modifiers:Object.fromEntries(Object.entries(modifiers).map(([k,v]) => [k,capScore(v,ceiling)])),effective};
}
const pairKey = scales => [...scales].sort().join('');
function codeResult(scales, kind, scores, extra = {}) {
  const key = pairKey(scales), card = mmpi2Card(key);
  const high = Math.max(...scales.map(k => scores[k])), low = Math.min(...scales.map(k => scores[k]));
  return {key,code:scales.join('-'),scales,kind,defined:kind!=='blend',tier:high>=75?'extreme':low>=65?'marked':'subtle',name:card?.name || scales.map(k=>mmpi2Scale(k).name).join(' + '),...extra};
}
export function classifyMmpi2(scores, mask = {}, inputs = {}, pick) {
  const strongest = key => Math.max(0,...INPUTS.map(row => Math.abs((row.clinical?.[key] || 0)*((inputs[row.key] ?? 50)-50))));
  const ranked = [...CODE].sort((a,b) => scores[b]-scores[a] || strongest(b)-strongest(a) || priority.indexOf(a)-priority.indexOf(b));
  const [a,b,c,d] = ranked, high = scores[a];
  const special = key => ({key,code:key,kind:'special',defined:true,tier:key==='FLOAT'?(high>=75?'extreme':'marked'):'subtle',name:mmpi2Card(key).name,scales:key==='FLOAT'?ranked.slice(0,3):[],dominant:high>=55?a:null,ranked});
  if (CODE.filter(k => scores[k]>=65).length>=5) return special('FLOAT');
  if (high<60) return special(['polished','saintly'].includes(mask.style) && mask.thickness>=60?'PILLAR':CODE.every(k=>scores[k]<45)?'LOW':'WNL');
  const common = {dominant:a,ranked};
  if (high-scores[b]>=10 || high-scores[b]>=5 && scores[b]<60) return codeResult([a],'spike',scores,common);
  if (scores[c]>=65 && scores[b]-scores[c]<5 && scores[c]-scores[d]>=5 && ['123','247','278','678'].includes(pairKey([a,b,c]))) return codeResult([a,b,c],'three',scores,common);
  if (scores[b]-scores[c]>=5) return codeResult([a,b],'two',scores,common);
  const candidates = [[a,b],[a,c]].map(scales => codeResult(scales,'two',scores));
  const chosen = candidates.find(row=>row.key===pick) || candidates[0];
  return {...chosen,...common,kind:'blend',defined:false,candidates,secondary:candidates.find(row=>row.key!==chosen.key)};
}

// A tiny seeded PRNG keeps profile noise stable across previews, saves and exports.
function random(seed) { let state = Number(seed) || 7; return () => { state = (Math.imul(1664525,state)+1013904223)>>>0; return state/4294967296; }; }
export function maskMmpi2(scores, mask = {}, ceiling = 'dramatic', seed = 7) {
  const t = clamp(mask.thickness)/100, rand = random(seed), publicT = {...scores};
  const validity = {L:50,F:50,K:50,S:50,Fp:50,FBS:50,Fb:50,VRIN:50,TRIN:50,'?':0};
  if (['polished','saintly'].includes(mask.style)) {
    for (const k of Object.keys(publicT)) if (publicT[k]>50) publicT[k] = 50+(publicT[k]-50)*(1-.7*t);
    if (mask.style==='polished') Object.assign(validity,{K:50+25*t,S:50+25*t,L:50+8*t});
    else { publicT[3]+=6*t; Object.assign(validity,{L:55+25*t,K:50+12*t}); }
  }
  if (mask.style==='alarm') { for (const k of ['1','2','3','7','8']) publicT[k]+=15*t; validity.F=60+30*t; if (mask.unravelsLate) validity.Fb=60+30*t; }
  if (mask.style==='performer') { for (const k of ['1','2','7','8']) publicT[k]+=25*t; Object.assign(validity,{F:70+30*t,Fp:60+40*t,FBS:60+40*t}); }
  if (mask.style==='unreliable') {
    for (const k of Object.keys(publicT)) publicT[k]+=(rand()*2-1)*15*t;
    if (mask.flavour==='contradictor') Object.assign(validity,{VRIN:60+30*t,TRIN:50});
    else Object.assign(validity,{VRIN:55,TRIN:60+25*t});
  }
  if (mask.style==='closed') validity['?']=10+30*t;
  if (mask.buriedWatcher && ['polished','saintly','closed'].includes(mask.style)) publicT[6]=38;
  return {publicT:Object.fromEntries(Object.entries(publicT).map(([k,v])=>[k,capScore(v,ceiling)])),validity:Object.fromEntries(Object.entries(validity).map(([k,v])=>[k,round(v)])),trinDirection:mask.flavour==='no'?'false':'true',quadrant:t>=.5?mask.insight>=50?'Deliberate Deceiver':'Self-Deceiver':mask.insight>=50?'Honest & Aware':'Transparent but Blind'};
}

export function prefillMmpi2(draft, key, tier = draft.tier || 'marked') {
  const card = mmpi2Card(key);
  if (!card) return draft;
  // A triad needs three scales >=65 under the PDF classifier. Keep its preset Marked.
  if (card.kind==='three' && tier==='subtle') tier='marked';
  const rand=random(draft.seed), extreme=tier==='extreme', clinical=Object.fromEntries(SCALES.map(s=>[s.key,50+round((rand()-.5)*6)]));
  const order=key==='678'?['6','8','7']:key.split('');
  if (card.kind!=='special') {
    const values=tier==='subtle'?[63,60]:extreme?[84,78,76]:[72,68,66];
    order.forEach((s,i)=>{ clinical[s]=values[i]; });
    if (['27','78','68'].includes(key)) clinical[0]=62;
    if (['49','89'].includes(key)) clinical[0]=40;
  } else for (const s of CODE) clinical[s]=key==='LOW'?38:key==='FLOAT'?70:50;
  const seedModifiers={...draft.overrides,psy5_T:{},facets:{},code_pick:undefined, chips:undefined};
  const shifts={2:{NEGE:8,INTR:10},4:{DISC:10,AGGR:5},6:{AGGR:5,PSYC:5},7:{NEGE:12},8:{PSYC:12,INTR:5},9:{DISC:8,AGGR:8,INTR:-8},1:{NEGE:5},3:{NEGE:5}};
  const code=card.kind==='special'?[]:order;
  const modifierBase=Object.fromEntries(Object.keys(PSY5).map(k=>[k,50+code.reduce((n,s)=>n+(shifts[s]?.[k]||0),0)/(code.length||1)]));
  const chipMap={2:['LSE'],4:['ASP','FAM'],6:['CYN'],7:['OBS'],8:draft.ceiling==='extreme'?['BIZ']:[],9:['TPA']};
  const presetChips=[...new Set(code.flatMap(s=>chipMap[s]||[]))].slice(0,3);
  const inputs={...draft.inputs,B26:undefined};
  for (const row of INPUTS) {
    if (!row.clinical || !Object.keys(row.clinical).length) continue;
    const weights=Object.entries(row.clinical), denom=weights.reduce((n,[,w])=>n+Math.abs(w),0);
    inputs[row.key]=round(clamp(50+weights.reduce((n,[s,w])=>n+w*(clinical[s]-50),0)/(denom||1)));
  }
  const mask=key==='PILLAR'?{...draft.mask,style:'polished',thickness:80}:draft.mask;
  return {...draft,path:'A',archetype:key,tier,dials:clinical,inputs,modifierBase,modifierBaseline:clone(inputs),presetChips,mask,overrides:seedModifiers};
}

export function editMmpi2Input(draft, key, value) {
  const inputs={...draft.inputs,[key]:key==='B26'?value:clamp(value)};
  const next={...draft,inputs,overrides:{...draft.overrides,code_pick:undefined}};
  if (draft.dials) {
    const before=scoreMmpi2(draft.inputs,draft.ceiling).clinical, after=scoreMmpi2(inputs,draft.ceiling).clinical;
    next.dials=Object.fromEntries(SCALES.map(({key:s})=>[s,clamp(draft.dials[s]+clamp(after[s]-before[s],draft.path==='A'?-5:-100,draft.path==='A'?5:100),30,100)]));
  }
  return next;
}

const matrixTypes=['1','2','3','4','6','7','8','9','0'];
const matrixLabels=['friction','stable','attraction','clash'];
// Upper triangle, including the diagonal: PDF p37. Symmetric by construction.
const matrixRows=[
  [['friction','Competing complaints'],['stable','Shared heaviness, mutual care'],['attraction','Sympathy loop; enabling'],['clash','Rebel scorns the complaints'],['friction','Watcher doubts the illness'],['stable','Cautious co-worriers'],['friction','Mutual confusion'],['clash','Live Wire drags, Vessel balks'],['stable','Quiet, low-demand pair']],
  [['friction','Sinking together'],['attraction','Pleaser rescues Mourner'],['attraction','Toxic pull: rescuer fantasy'],['friction','Gloom feeds suspicion'],['stable','Deep empathy, no traction'],['friction','Withdraw from each other'],['clash','Live Wire exhausts Mourner'],['stable','Quiet companionship']],
  [['attraction','Mutual admiration society'],['attraction','Classic pull; resentment later'],['clash','Naive trust vs suspicion'],['stable','Reassurance supply'],['friction','Pleaser cannot reach them'],['attraction','Party pair; shallow'],['friction','Unreturned warmth']],
  [['clash','Alpha contest'],['clash','Grievance alliance, then betrayal'],['friction','Rebel exploits the guilt'],['friction','Outcast pact, volatile'],['attraction','Partners in crime'],['friction','Contempt for the quiet']],
  [['clash','Suspicion spiral'],['friction','Anxiety confirms the threat'],['attraction','Shared secret world'],['clash','Grandiosity meets grievance'],['stable','Respects distance']],
  [['friction','Anxiety contagion'],['stable','Gentle mutual retreat'],['clash','Chaos vs control'],['stable','Safe, small world']],
  [['friction','Parallel worlds'],['attraction','Wild creative fusion'],['stable','Comfortable silence']],
  [['clash','Two suns, one sky'],['friction','Overwhelms the Hermit']],
  [['stable','Peaceful but stagnant']],
];
export const MMPI2_RELATIONSHIP_TYPES=matrixTypes;
export function mmpi2Relationship(a,b,override) {
  const ai=matrixTypes.indexOf(String(a)), bi=matrixTypes.indexOf(String(b));
  if (ai<0 || bi<0) return {label:override||'stable',note:'Let shared goals and history set the chemistry.',affinity:1};
  const [label,note]=matrixRows[Math.min(ai,bi)][Math.max(ai,bi)-Math.min(ai,bi)];
  const actual=matrixLabels.includes(override)?override:label;
  return {label:actual,note,affinity:{attraction:2,stable:1,friction:-1,clash:-2}[actual]};
}

export function deriveMmpi2(draft) {
  const scored=scoreMmpi2(draft.inputs,draft.ceiling), cap=capFor(draft.ceiling);
  const clinical=Object.fromEntries(SCALES.map(s=>[s.key,capScore(draft.dials?.[s.key]??scored.clinical[s.key],draft.ceiling)]));
  const mods={...scored.modifiers};
  if (draft.modifierBase) {
    const base=scoreMmpi2(draft.modifierBaseline,draft.ceiling).modifiers;
    for (const k of Object.keys(PSY5)) mods[k]=draft.modifierBase[k]+mods[k]-base[k];
  }
  // The PDF describes these six derivations without publishing their coefficient
  // table. These transparent design averages are documented in docs/mmpi2-wizard.md.
  const extra={ANX:{B08:.7,B19:.3,B29:.3},DEP:{B04:1,B10:.5,B23:.3},HEA:{B01:1,B02:.5},WRK:{B10:.5,B08:.5,B29:.7,B11:.2},TRT:{B16:.4,B20:.6,B10:.4,B29:.4},FRS:{B08:.4}};
  for (const [k,weights] of Object.entries(extra)) mods[k]=meanDeviation(scored.effective,weights,.8);
  mods.FRS=50+.3*((scored.effective.B08??50)-50)+Math.min(3,draft.optional?.fears?.length||0)*7;
  const psy5=Object.fromEntries(Object.keys(PSY5).map(k=>[k,capScore(draft.overrides?.psy5_T?.[k]??mods[k],draft.ceiling)]));
  const content=Object.fromEntries(Object.keys(CONTENT).map(k=>[k,capScore(mods[k],draft.ceiling)]));
  const facets=Object.fromEntries(FACETS.map(f=>{
    let n=meanDeviation(scored.effective,f.weights,.8);
    if (f.anger) n+=({even_keel:8,slow_burn:8,pressure_cooker:15,short_fuse:-5,cold_steel:0}[draft.inputs.B26]||0)*(f.key==='Sc5'?-1:1);
    return [f.key,round(clamp(n,30,cap))];
  }));
  const dominantFacets=Object.fromEntries(SCALES.filter(s=>clinical[s.key]>=60).flatMap(s=>{
    const choices=FACETS.filter(f=>f.parent===s.key && (f.key!=='Sc6'||draft.ceiling==='extreme'&&clinical[8]>=80));
    if (!choices.length) return [];
    const chosen=choices.find(f=>f.key===draft.overrides?.facets?.[s.key])||[...choices].sort((a,b)=>facets[b.key]-facets[a.key])[0];
    return [[s.key,chosen.key]];
  }));
  const mask=maskMmpi2(clinical,draft.mask,draft.ceiling,draft.seed);
  const code=classifyMmpi2(clinical,draft.mask,scored.effective,draft.overrides?.code_pick);
  const publicCode=classifyMmpi2(mask.publicT,draft.mask,scored.effective);
  const automatic=Object.keys(CONTENT).filter(k=>content[k]>=65).sort((a,b)=>content[b]-content[a]);
  const chips=(draft.overrides?.chips??[...new Set([...(draft.presetChips||[]),...automatic])]).filter(k=>k in CONTENT && (k!=='BIZ'||draft.ceiling==='extreme')).slice(0,3);
  const resilience=round(clamp(meanDeviation(scored.effective,{B10:-1,B19:-1,B29:-1,B08:-1},.8),0,100));
  const vice=draft.optional?.vice||{status:'none',types:[]};
  const risk=round(clamp(meanDeviation(scored.effective,{B13:1,B11:.6,B03:.4,B14:.4},.8)+(vice.status!=='none'?10:0)));
  const habit={risk,admits:vice.status==='admitted',flag:vice.status==='hidden'&&risk>=60?'denied_vice':vice.status==='admitted'?'open_struggle':'tendency'};
  const dominant=code.dominant;
  const conflict=psy5.AGGR>=65||['4','9'].includes(dominant)?'fight':clinical[0]>=65||dominant==='8'?'flight':['2','7'].includes(dominant)?'freeze':dominant==='3'?'fawn':'negotiate';
  const tags=[`conflict:${conflict}`,`trust:${clinical[6]>=65?'low':'situational'}`,`impulse:${psy5.DISC>=65?'high':psy5.DISC<40?'low':'mixed'}`,`social:${clinical[0]>=65?'withdraw':clinical[0]<45?'seek':'selective'}`];
  if (psy5.AGGR>=65) tags.push('threat:instrumental');
  if (psy5.NEGE>=65) tags.push('mood:anxious');
  if (psy5.PSYC>=65&&draft.ceiling==='extreme'&&clinical[8]>=80) tags.push('perception:unusual');
  return {clinical,psy5,content,facets,dominantFacets,...mask,code,publicCode,chips,resilience,habit,conflict,tags};
}

function behaviour(scale, score, ceiling) {
  let band=mmpi2Band(score,scale.key);
  if (band==='extreme'&&['6','8','9'].includes(scale.key)&&!(score>=80&&ceiling==='extreme')) band='high';
  return scale.bands[band].replace(/Clearly depressed:/gi,'Persistently low in mood:').replace(/Antisocial behaviour:/gi,'Ruthless choices:').replace(/Reality-loss wording.*$/,'').replace(/Only at 80\+.*$/,'').replace(/over- controlled/g,'overcontrolled').trim();
}
function tendency(scale, score, ceiling) {
  const line=behaviour(scale,score,ceiling);
  const rules=[[/^Mentions /,'may mention '],[/^Vague complaints /,'may voice vague complaints '],[/^Life organised /,'may organise life '],[/^Dissatisfied /,'may feel dissatisfied '],[/^Persistently low /,'may feel persistently low '],[/^Hopelessness and worthlessness dominate/,'may struggle with hopelessness and worthlessness'],[/^Craves /,'may crave '],[/^Ruthless choices:/,'may make ruthless choices:'],[/^Persecutory or grandiose conviction:/,'may become strongly convinced of persecution or a grand role:'],[/^Persistent anxiety/,'may experience persistent anxiety'],[/^Consumed /,'may become consumed '],[/^Limited interest /,'may show limited interest '],[/^Feels /,'may feel '],[/^Grip on shared reality loosens:/,'under intense pressure, their grip on shared reality may loosen:'],[/^Racing speech/,'may show racing speech'],[/^Profound social withdrawal/,'may retreat into profound social withdrawal']];
  const rule=rules.find(([pattern])=>pattern.test(line));
  return rule?line.replace(rule[0],rule[1]):`may be ${line.replace(/^./,c=>c.toLowerCase())}`;
}
export function mmpi2Sections(draft, p=deriveMmpi2(draft)) {
  const selectedCard=mmpi2Card(p.code.key), card=p.code.kind==='three'?{...mmpi2Card(pairKey(p.code.scales.slice(0,2))),...selectedCard}:selectedCard, top=mmpi2Scale(p.code.dominant||p.code.ranked[0]), anger=ANGER.find(row=>row.key===draft.inputs.B26), mask=MASKS.find(row=>row.key===draft.mask.style)||MASKS[0];
  const active=SCALES.filter(s=>p.clinical[s.key]>=60&&s.key!=='5').sort((a,b)=>p.clinical[b.key]-p.clinical[a.key]).slice(0,3);
  const summary=[active.length?active.map(s=>`${s.name}: ${tendency(s,p.clinical[s.key],draft.ceiling)}`).join(' '):card?.summary,
    p.code.secondary?`A secondary leaning is ${p.code.secondary.name.toLowerCase()}.`:'',
    p.clinical[0]>=65?'Usually reserved and private.':p.clinical[0]<45?'Often seeks company and an audience.':'',
    p.clinical[5]>=65?'Their interests cross the expectations of their culture’s roles.':p.clinical[5]<35?'Their interests follow their culture’s traditional role.':'',
    draft.mask.style!=='open'?`Publicly, they use ${mask.name.toLowerCase()}; what others see may differ from the inner pattern.`:'',
    p.chips.length?`Signature themes: ${p.chips.map(k=>CONTENT[k]).join(', ')}.`:''].filter(Boolean).join(' ');
  const why=Object.entries(p.dominantFacets).map(([s,k])=>`${mmpi2Scale(s).name}: ${FACETS.find(f=>f.key===k).meaning} (${k}).`).join('\n');
  const realityAllowed=draft.ceiling==='extreme'&&['6','8','9'].some(k=>p.clinical[k]>=80);
  const safeCard = text => text && (!/percept|unreal|disorgani|fantasy.*reality|psychotic|hear the dead|private logic/i.test(text)||realityAllowed);
  const maskText=[`What others see: ${p.publicCode.name}. ${mask.detail}`,`Underneath: ${p.code.name}. ${p.quadrant}.`,draft.mask.buriedWatcher&&['polished','saintly','closed'].includes(draft.mask.style)?'The Buried Watcher trusts no one, shows nothing.':'',draft.mask.style==='alarm'?draft.mask.insight<40&&!draft.mask.gain?'The alarm reflects a genuine crisis; no gain has been specified.':`The distress may also be a bid for rescue${draft.mask.gain?`: ${draft.mask.gain}`:''}.`:'',draft.mask.style==='performer'?`The performance seeks ${draft.mask.gain||'a gain the writer has yet to specify'}.`:'',draft.mask.unravelsLate&&draft.mask.style==='alarm'?'Composed early in a scene, then unravels late.':'',`Tell: ${top.tell}`].filter(Boolean).join('\n');
  const stress=[];
  if (p.resilience>=60) stress.push('Grounded: has an extra moment to regroup before pressure takes hold.');
  if (p.resilience>40) stress.push(`Calm: can draw on these strengths — ${top.strength}`);
  stress.push(`Strained: ${top.tell}${draft.hooks.stressors.length?` Pressure around ${draft.hooks.stressors.join(', ').toLowerCase()} can trigger this response.`:''}${draft.optional.fears.length&&p.content.FRS>=65?` Contact with ${draft.optional.fears.join(', ').toLowerCase()} can trigger this rung.`:''}`);
  stress.push(`Cornered: ${p.code.tier!=='subtle'&&safeCard(card?.stress)?`possible response — ${card.stress}`:'may fall back on their strongest familiar habits.'} ${anger?.detail||'Decide how their anger becomes visible.'}`);
  const dark=p.code.tier==='extreme'&&draft.ceiling!=='everyday'&&safeCard(card?.dark)?card.dark:null;
  stress.push(`Breaking point: ${dark?`${draft.ceiling==='extreme'?'Possible dark direction':'If pushed too far'}: ${dark}`:p.clinical[2]>=65&&p.clinical[9]<40?'may withdraw and struggle to act.':'their usual coping strategy may stop working.'}${draft.mask.canSlip?' The mask may slip and the inner pattern become visible.':' The presentation can remain in place.'}`);
  const relations=matrixTypes.map(k=>({key:k,...mmpi2Relationship(p.code.dominant,k,draft.overrides.relationships?.[k])}));
  const relationships=['These are starting tendencies; shared history and choices can change them.',...['attraction','stable','friction','clash'].map(label=>`${{attraction:'Drawn to',stable:'Steady with',friction:'Rubs against',clash:'Clashes with'}[label]}: ${relations.filter(r=>r.label===label).map(r=>`${mmpi2Scale(r.key).name} (${r.note})`).join('; ')||'No default type.'}`)].join('\n');
  const arc=[`What helps: ${top.strength} ${p.resilience>=60?'Can remain composed longer.':p.resilience<=40?'Needs earlier support and time to regroup.':'Has some room to regroup.'}`,`What makes it worse: ${[...draft.hooks.stressors,...draft.optional.fears].join(', ')||'Choose a pressure that matters to this character.'}${p.content.TRT>=65?' May refuse help or expect it to fail.':''}`,p.habit.flag==='denied_vice'?`Denied vice: ${draft.optional.vice.types.join(', ')||'an unnamed compulsion'}. A possible secret, tell or blackmail lever.`:p.habit.flag==='open_struggle'?`Open struggle: ${draft.optional.vice.types.join(', ')||'an unnamed compulsion'}; recovery and setbacks are possible arc beats.`:''].filter(Boolean).join('\n');
  const play=(draft.media||[]).map(m=>({larp:`LARP: use three cues — ${top.tell} ${anger?.detail||'Choose how irritation shows.'} ${p.clinical[0]>=65?'Seek a quiet ally.':'Seek someone who responds to their strongest need.'} Keep the mask’s inner truth on the player’s private sheet.`,video_game:`Video game tags: ${p.tags.join(' · ')}. Bark themes: ${p.chips.map(k=>CONTENT[k]).join(', ')||top.name}.`,tabletop:`Tabletop: use the ${stress.length}-rung stress ladder as an encounter clock; pressure advances it, support can give room to regroup. Reveal the mask through observable tells.`,fiction:`Fiction: contrast the public face with the inner pattern. ${p.clinical[9]>=60?'Let pressure become action.':'Show the cost of hesitation or restraint.'} Let the arc turn on whether they accept help or double down.`}[m])).filter(Boolean).join('\n');
  return {summary,why,mask:maskText,stress:stress.join('\n'),conflict:`Mode: ${p.conflict}. ${p.code.tier!=='subtle'&&safeCard(card?.conflict)?card.conflict:'Under pressure, may rely on their usual approach rather than adapt.'} ${anger?.detail||''}${p.clinical[0]>=65?' Much of this may stay private.':''}${draft.overrides.volcano?` Their anger is ${draft.overrides.volcano}.`:''}`,relationships,play,arc,hooks:[draft.hooks.want?`Wants: ${draft.hooks.want}`:card?.want?`Suggested want: ${card.want}`:'',card?.fear?`Possible fear: ${card.fear}`:'',draft.hooks.wound?`Wound: ${draft.hooks.wound}`:'',card?.hook?`Possible hook: ${card.hook}`:''].filter(Boolean).join('\n')};
}
export function mmpi2Summary(draft) {
  const p=deriveMmpi2(draft), sections={...mmpi2Sections(draft,p),...draft.sections};
  const names={summary:'Personality',why:'Why this pattern',mask:'Public face & inner truth',stress:'Under stress',conflict:'In conflict',relationships:'Relationships',play:'Play notes',arc:'Arc levers',hooks:'Hooks'};
  return [draft.title||'Unnamed character',draft.role,`${p.code.name} · ${p.code.code} · ${p.code.tier}`, ...Object.entries(names).filter(([k])=>sections[k]).map(([k,label])=>`${label}\n${sections[k]}`),draft.legacySummary?`Earlier character notes\n${draft.legacySummary}`:''].filter(Boolean).join('\n\n');
}
export function exportMmpi2(draft) {
  const p=deriveMmpi2(draft);
  return {schema:'mmpi2-wizard/character@2.0',name:draft.title,role:draft.role,media:draft.media,ceiling:draft.ceiling,path:draft.path,inputs:clone(draft.inputs),mask:clone(draft.mask),optional:clone(draft.optional),overrides:clone(draft.overrides),dials:clone(draft.dials||null),modifierBase:clone(draft.modifierBase||null),modifierBaseline:clone(draft.modifierBaseline||null),presetChips:clone(draft.presetChips||[]),scores:{clinical_T:p.clinical,public_T:p.publicT,validity_T:p.validity,psy5_T:p.psy5,content_T:p.content,facets_T:p.facets,dominant_facets:p.dominantFacets,resilience:p.resilience,habit:p.habit},code:{true:p.code,public:p.publicCode,secondary_code:p.code.secondary||null},chips:p.chips,tags:p.tags,hooks:clone(draft.hooks),text:{...mmpi2Sections(draft,p),...draft.sections},meta:{engine:'larpcraft-mmpi2/2.0',seed:draft.seed},draft:clone(draft)};
}
export function mmpi2Questions(draft) {
  return INPUTS.map(row=>({key:row.key,prompt:row.prompt,hint:row.left?`${row.left} ↔ ${row.right}`:'Choose an anger style.'}));
}
export function mmpi2Answers(draft) {
  return Object.fromEntries(INPUTS.filter(row=>draft.inputs[row.key]!==undefined).map(row=>[row.key,row.key==='B26'?ANGER.find(a=>a.key===draft.inputs.B26)?.name||'':String(draft.inputs[row.key])]));
}
