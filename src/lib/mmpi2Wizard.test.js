import {describe,it,expect} from 'vitest';
import {mmpi2Framework,MMPI2_SCALES,MMPI2_ARCHETYPES,MMPI2_INPUTS,MMPI2_FACETS} from '../data/mmpi2Framework.js';
import {createMmpi2Draft,scoreMmpi2,classifyMmpi2,maskMmpi2,prefillMmpi2,deriveMmpi2,mmpi2Sections,mmpi2Summary,editMmpi2Input,dialToT,mmpi2Relationship,exportMmpi2,mmpi2Questions,mmpi2Answers} from './mmpi2Wizard.js';
import {createWizardNode,appendWizardResult,reviseWizardResult,wizardLibraryRecord} from './narrativeWizard.js';
import {savedWizardSession} from './narrativeMemory.js';
const scores=extras=>Object.fromEntries(MMPI2_SCALES.map(s=>[s.key,extras?.[s.key]??50]));
const edda={B01:58,B02:56,B03:34,B04:70,B05:30,B06:60,B07:54,B08:74,B09:70,B10:72,B11:34,B12:46,B13:26,B14:20,B15:38,B16:52,B17:54,B18:64,B19:70,B20:56,B21:45,B22:40,B23:42,B24:68,B25:72,B27:42,B28:55,B29:58,B26:'slow_burn'};
const aurel={B01:40,B02:38,B03:78,B04:35,B05:88,B06:56,B07:42,B08:34,B09:44,B10:30,B11:88,B12:80,B13:80,B14:90,B15:90,B16:80,B17:66,B18:44,B19:55,B20:58,B21:55,B22:45,B23:66,B24:32,B25:25,B27:80,B28:45,B29:40,B26:'cold_steel'};
describe('MMPI-2 v2 character engine',()=>{
  it('replaces the old domains with ten scales, 39 complete choices, 29 inputs and 31 facets',()=>{
    expect(mmpi2Framework.layout).toBe('mmpi2Wizard');expect(MMPI2_SCALES).toHaveLength(10);expect(MMPI2_ARCHETYPES).toHaveLength(39);expect(MMPI2_INPUTS).toHaveLength(29);expect(MMPI2_FACETS).toHaveLength(31);
    expect(MMPI2_ARCHETYPES.filter(c=>c.kind==='two')).toHaveLength(23);
    expect(MMPI2_ARCHETYPES.find(c=>c.key==='79').composite).toBe(true);
    for(const s of MMPI2_SCALES){expect(Object.keys(s.bands)).toHaveLength(5);expect(s.tell.length).toBeGreaterThan(10);}
  });
  it('leaves neutral sliders unremarkable and reproduces both published worked profiles',()=>{
    expect(scoreMmpi2(createMmpi2Draft().inputs).clinical).toEqual(scores());
    const e=scoreMmpi2(edda);expect(e.clinical).toEqual({'1':59,'2':71,'3':63,'4':40,'5':55,'6':60,'7':74,'8':49,'9':33,'0':65});
    expect(classifyMmpi2(e.clinical,{},edda)).toMatchObject({key:'27',code:'7-2',tier:'marked',defined:true});
    const a=scoreMmpi2(aurel,'extreme');expect(a.clinical).toEqual({'1':36,'2':30,'3':49,'4':89,'5':45,'6':66,'7':33,'8':52,'9':82,'0':31});
    expect(classifyMmpi2(a.clinical,{},aurel)).toMatchObject({key:'49',tier:'extreme'});
    expect(maskMmpi2(a.clinical,{style:'polished',thickness:90,insight:90},'extreme').publicT).toEqual({'1':36,'2':30,'3':49,'4':64,'5':45,'6':56,'7':33,'8':51,'9':62,'0':31});
  });
  it('uses the source dial endpoints and applies the ceiling before classification',()=>{
    [0,15,16,50,51,62,63,84,85,100].forEach((v,i)=>expect(dialToT(v)).toBe([30,39,40,59,60,64,65,74,75,100][i]));
    const d=prefillMmpi2({...createMmpi2Draft(),ceiling:'everyday'},'49','extreme'),p=deriveMmpi2(d);
    expect(Math.max(...Object.values(p.clinical),...Object.values(p.psy5),...Object.values(p.content),...Object.values(p.publicT))).toBeLessThanOrEqual(74);
    expect(scoreMmpi2({B22:100},'dramatic').clinical).toEqual(scoreMmpi2({B22:60},'dramatic').clinical);
  });
  it('classifies specials, spikes, triads, two-point patterns and ambiguous blends in order',()=>{
    expect(classifyMmpi2(scores({1:70,2:70,3:70,4:70,6:70})).key).toBe('FLOAT');
    expect(classifyMmpi2(scores()).key).toBe('WNL');expect(classifyMmpi2(Object.fromEntries(Object.keys(scores()).map(k=>[k,38]))).key).toBe('LOW');
    expect(classifyMmpi2(scores(),{style:'polished',thickness:60}).key).toBe('PILLAR');
    expect(classifyMmpi2(scores({4:75,9:64}))).toMatchObject({key:'4',kind:'spike'});
    expect(classifyMmpi2(scores({2:72,4:68,7:66}))).toMatchObject({key:'247',kind:'three'});
    expect(classifyMmpi2(scores({4:72,9:68,5:100,0:100}))).toMatchObject({key:'49',kind:'two'});
    const blend=classifyMmpi2(scores({4:70,6:68,9:67}),{}, {},'49');expect(blend.key).toBe('49');expect(blend.secondary.key).toBe('46');expect(blend.defined).toBe(false);
    expect(classifyMmpi2(scores({4:70,6:70,9:60})).dominant).toBe('4');
    expect(classifyMmpi2(scores({4:70,6:70,9:60}),{},{B17:100}).dominant).toBe('6');
  });
  it('prefills every gallery card so the classifier returns the selected profile',()=>{
    for(const card of MMPI2_ARCHETYPES){const draft=prefillMmpi2(createMmpi2Draft(),card.key);expect(deriveMmpi2(draft).code.key,card.name).toBe(card.key);}
  });
  it('keeps one profile when switching paths and nudges tuned dimensions on behaviour edits',()=>{
    const draft=prefillMmpi2(createMmpi2Draft(),'49'),p=deriveMmpi2(draft);
    expect(deriveMmpi2({...draft,path:'B'})).toEqual(p);
    const next=editMmpi2Input(draft,'B08',100);expect(next.dials[7]).not.toBe(draft.dials[7]);expect(Math.abs(next.dials[7]-draft.dials[7])).toBeLessThanOrEqual(5);expect(draft.inputs.B08).not.toBe(100);
  });
  it('never changes the inner profile when applying masks; noise remains reproducible',()=>{
    const original=scores({4:89,6:75,9:82});const snapshot=structuredClone(original);
    expect(maskMmpi2(original,{style:'open'}).publicT).toEqual(original);
    expect(maskMmpi2(original,{style:'polished',thickness:90,buriedWatcher:true}).publicT[6]).toBe(38);
    const noisy={style:'unreliable',thickness:80,flavour:'no'};
    expect(maskMmpi2(original,noisy,'dramatic',42)).toEqual(maskMmpi2(original,noisy,'dramatic',42));
    expect(maskMmpi2(original,noisy).trinDirection).toBe('false');expect(original).toEqual(snapshot);
    expect(maskMmpi2(original,{style:'alarm',thickness:90,unravelsLate:true}).validity.Fb).toBe(87);
  });
  it('retains modifier locks and edited prose while deriving fears, hidden vice and facets',()=>{
    const draft={...createMmpi2Draft(),inputs:aurel,ceiling:'extreme',optional:{fears:['Deep water','Fire','Crowds'],vice:{status:'hidden',types:['Gambling']}},overrides:{psy5_T:{AGGR:80},facets:{4:'Pd1'},chips:['ASP','FAM','TPA'],relationships:{}},sections:{summary:'My edited character.'}};
    const p=deriveMmpi2(draft);expect(p.chips).toEqual(['ASP','FAM','TPA']);expect(p.psy5.AGGR).toBe(80);expect(p.dominantFacets[4]).toBe('Pd1');expect(p.habit.flag).toBe('denied_vice');
    expect(p.content.FRS).toBeGreaterThanOrEqual(65);expect(mmpi2Summary(draft)).toContain('My edited character.');
    const exportValue=exportMmpi2(draft);expect(exportValue.draft).toEqual(draft);expect(exportValue.schema).toBe('mmpi2-wizard/character@2.0');expect(deriveMmpi2(exportValue.draft)).toEqual(p);
  });
  it('gates reality-loss wording and facets until both the Extreme ceiling and 80-point threshold',()=>{
    for(const [ceiling,n,allowed] of [['dramatic',90,false],['extreme',79,false],['extreme',85,true]]){
      const draft={...createMmpi2Draft(),ceiling,dials:scores({8:n}),inputs:{...createMmpi2Draft().inputs,B22:100}};
      const p=deriveMmpi2(draft),text=mmpi2Sections(draft,p).summary;
      expect(/disorganised thought|perceptions others do not share/.test(text)).toBe(allowed);
      expect(p.dominantFacets[8]==='Sc6').toBe(allowed);
    }
  });
  it('provides the complete symmetric relationship matrix and explicit overrides',()=>{
    for(const a of ['1','2','3','4','6','7','8','9','0'])for(const b of ['1','2','3','4','6','7','8','9','0'])expect(mmpi2Relationship(a,b)).toEqual(mmpi2Relationship(b,a));
    expect(mmpi2Relationship('4','9')).toMatchObject({label:'attraction',affinity:2});expect(mmpi2Relationship('4','6')).toMatchObject({label:'clash',affinity:-2});expect(mmpi2Relationship('4','6','stable').label).toBe('stable');
  });
  it('saves and resumes the structured model without losing other character work or older notes',()=>{
    const draft=prefillMmpi2({...createMmpi2Draft(),title:'Mira'},'27');draft.sections.summary='Written by the designer.';
    const create=(id,d)=>createWizardNode({source:mmpi2Framework,type:'framework',title:d.title,focus:'character',questions:mmpi2Questions(d),answers:mmpi2Answers(d),id,mmpi2Draft:d});
    const node=create('N1',draft);expect(node.narrativeWizard.summaryFormat).toBe('mmpi2-prose');expect(node.body).toContain('Written by the designer.');
    const resumed=savedWizardSession(node,{});expect(createMmpi2Draft(resumed.record)).toEqual(draft);
    expect(wizardLibraryRecord(node,'L1').entity.template.narrativeWizard.mmpi2Draft).toEqual(draft);
    const target={...create('T',draft),description:'My backstory.',body:'My backstory.',narrativeWizard:undefined,narrativeWizardHistory:[]};
    const merged=appendWizardResult(target,node);expect(merged.description).toContain('My backstory.');expect(merged.id).toBe('T');
    const revised=reviseWizardResult(merged,create('T',{...draft,role:'Revised role'}),mmpi2Framework);expect(revised.id).toBe('T');
    const old={title:'Old character',answers:{'phase:1':'A guarded narrator.'},summary:'The older notes.'};expect(createMmpi2Draft(old).legacyAnswers).toEqual(old.answers);expect(mmpi2Summary(createMmpi2Draft(old))).toContain(old.summary);
  });
});
