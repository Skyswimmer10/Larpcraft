import catalog from './mmpi2Catalog.json';

// Original fiction model from the supplied Design Framework v2 (November 2026).
// Retain the reference ID so existing canvas references continue to resolve.
export const MMPI2_ID = 'mmpi2CharacterProfile';
export const MMPI2_SCALES = catalog.scales;
export const MMPI2_CODE_SCALES = ['1', '2', '3', '4', '6', '7', '8', '9'];
const spikeNames = ['Pure Vessel', 'Pure Mourner', 'Pure Pleaser', 'Free Agent', 'Pure Watcher', 'Pure Worrier', 'Pure Outsider', 'Pure Live Wire'];
const spikePortraits = [
  ['Every worry becomes a symptom; stoic about everything except their health.', 'An invalid who controls the family purse.'],
  ['A grieving, guilt-ridden soul; gentle, slowed and self-blaming.', 'A penitent who believes the world deserves punishment too.'],
  ['Sunny, eager, suggestible; denies every problem.', 'A charming enabler who covers for a monster.'],
  ['A rule-breaker without much anxiety or remorse; plays by their own code.', 'A ruthless fixer who uses people as disposable tools.'],
  ['Moralistic, rigid, suspicious, sure they are right.', 'A witch-hunter magistrate.'],
  ['A conscientious, anxious perfectionist; reliable but tense.', 'A bureaucrat paralysed into catastrophe.'],
  ['Eccentric, imaginative and detached; marches to a private drum.', 'An unreachable artist-occultist.'],
  ['Boundless energy, optimism and big ideas; cannot sit still.', 'A reckless conqueror who never looks back.'],
];
export const MMPI2_ARCHETYPES = [
  ...catalog.cards,
  ...MMPI2_CODE_SCALES.map((key, i) => {
    const scale = MMPI2_SCALES.find(row => row.key === key);
    return { key, name: spikeNames[i], kind: 'spike', tone: 'dramatic', summary: spikePortraits[i][0], dark: spikePortraits[i][1], stress: scale.tell };
  }),
  { key: 'WNL', name: 'The Steady Hand', kind: 'special', tone: 'everyday', summary: 'A grounded, ordinary person. Give them goals, loyalties and a situation that matters; their strongest lean adds colour.' },
  { key: 'LOW', name: 'The Untroubled', kind: 'special', tone: 'everyday', summary: 'Unusually untroubled, conventional, perhaps complacent. What matters enough to disturb their comfortable routine?' },
  { key: 'PILLAR', name: 'The Pillar of the Community', kind: 'special', tone: 'everyday', summary: 'Presents a flawless, composed face. Decide what that polish reveals and what, if anything, it conceals.' },
  { key: 'FLOAT', name: 'The Overwhelmed', kind: 'special', tone: 'dramatic', summary: 'A person in a broad crisis. Describe the strongest three themes and what has happened, without forcing a two-point code.' },
];
const input = (key, group, prompt, left, right, clinical = {}, modifiers = {}) => ({ key, group, prompt, left, right, clinical, modifiers });
export const MMPI2_GROUPS = ['Body & Energy', 'Heart & Face', 'Rules & Roots', 'Trust & Grievance', 'The Inner World', 'People & Heat'];
export const MMPI2_INPUTS = [
  input('B01',0,'When pressure builds, where does it show up?','Stays physically fine; rarely ill','Headaches, gut trouble, exhaustion: the body keeps the score',{1:1,3:.5,2:.2},{NEGE:.3}),
  input('B02',0,'How much do they talk about, or tend to, their health?','Ignores the body until it breaks','Tracks every twinge; remedies, healers, complaints',{1:1,3:.3}),
  input('B03',0,'What is their natural tempo?','Slow, deliberate, conserves energy','Restless; rapid talk; ten projects at once',{9:1,2:-.5},{INTR:-.4,DISC:.3}),
  input('B04',0,'What is their default emotional weather?','Bright, hopeful, finds joy easily','Heavy, flat; little pleasure in anything',{2:1,9:-.4},{INTR:.7,NEGE:.4}),
  input('B05',0,'How big do they believe they are?','Underplays their own abilities','Grand schemes; feels destined for more',{9:.8,2:-.3,6:.2},{LSE:-.5,AGGR:.3}),
  input('B06',1,'How much do they need to be liked?','Indifferent to approval','Craves affection; wounded by disapproval',{3:.9,7:.2}),
  input('B07',1,'How do they talk about problems?','Names them bluntly, even harshly','“Everything is fine”; sees the best in everyone',{3:.9,6:-.3},{CYN:-.4}),
  input('B08',1,'When a decision looms, they…','Decide fast and sleep fine','Ruminate, second-guess, rehearse disasters',{7:1,2:.3},{NEGE:.8,OBS:.5}),
  input('B09',1,'Their relationship with order and standards','Comfortable with mess and “good enough”','Rituals, lists, perfectionism; guilt at any lapse',{7:.8},{OBS:.7,DISC:-.4}),
  input('B10',1,'Underneath it all, how do they rate themselves?','Secure; failure is just information','Inadequate, a burden, never enough',{2:.6,7:.5,8:.2},{LSE:1,NEGE:.5}),
  input('B11',2,'Their stance toward authority and rules','Respects the chain of command','Chafes at any leash; breaks rules on principle or whim',{4:1,9:.3},{DISC:.6,ASP:.5}),
  input('B12',2,'Their family of origin','Warm, supportive, still close','Estranged, bitter, old wounds',{4:.7,6:.2,8:.2},{FAM:1}),
  input('B13',2,'Between wanting and doing…','Plans, waits, delays gratification','Acts now: thrills, vices, consequences later',{9:.6,4:.5},{DISC:1,ASP:.3,TPA:.2}),
  input('B14',2,'After they hurt someone…','Guilt that lingers for weeks','Shrugs, rationalises, moves on',{4:.8,7:-.4,9:.3,2:-.2},{ASP:.7,AGGR:.4,DISC:.4}),
  input('B15',2,'First impressions','Awkward, forgettable on first meeting','Dazzles strangers; wins a room fast',{0:-.6,9:.4,4:.3,3:.3},{AGGR:.2}),
  input('B16',3,'Reading other people’s motives','Takes people at face value','Assumes everyone has an angle',{6:.7,4:.2},{CYN:1,PSYC:.3}),
  input('B17',3,'Slights and injustices','Lets them go quickly','Keeps a ledger; feels singled out',{6:1,4:.2},{ANG:.3}),
  input('B18',3,'Moral stance','Pragmatic, comfortable with grey','Rigid and righteous; principles over people',{6:.6,7:.3,4:-.2}),
  input('B19',3,'Response to criticism','Thick-skinned; it slides off','Hypersensitive; replays every critique',{6:.6,7:.4,3:.2},{NEGE:.4}),
  input('B20',4,'Sense of belonging','At home among people','Fundamentally alien; nobody truly gets them',{8:.8,0:.3,4:.3}),
  input('B21',4,'How do their thoughts move?','Concrete, conventional, linear','Odd leaps, private symbols, unusual beliefs',{8:1,9:.2},{PSYC:.8,BIZ:.5}),
  input('B22',4,'Grip on shared reality','Firm; sees what everyone sees','Senses things others don’t; fantasy bleeds into fact',{8:.9,6:.4,9:.2},{PSYC:1,BIZ:1}),
  input('B23',4,'Emotional connection','Feels deeply and shows it','Detached, flat, cut off from feeling',{8:.6,2:.2,0:.2},{INTR:.5}),
  input('B24',5,'Social battery','Drawn to crowds; recharged by people','Prefers solitude; crowds drain them',{0:1,9:-.2},{INTR:.6,SOD:.5}),
  input('B25',5,'In a room full of strangers','Poised, at ease, initiates','Self-conscious; hangs back; rehearses lines',{0:.8,7:.3},{SOD:.8}),
  {key:'B26',group:5,prompt:'Anger style',control:'card'},
  input('B27',5,'Pace and competition','Easygoing; waits patiently','Hard-driving, impatient; irritable when slowed',{9:.3,4:.2},{TPA:1,AGGR:.4,ANG:.3}),
  input('B28',5,'Interests and sensibilities, relative to their culture’s roles','Strongly traditional for their role','Non-traditional; aesthetic, nurturing or cross-role',{5:1}),
  input('B29',5,'Right now, how overwhelmed are they by circumstances?','Coping well','At the end of their rope'),
];
export const MMPI2_ANGER = [
  {key:'even_keel',name:'Even Keel',detail:'Rarely angry; irritation passes in minutes.',clinical:{3:4,4:-5},modifiers:{ANG:-8,AGGR:-5}},
  {key:'slow_burn',name:'Slow Burn',detail:'Sulks, resents, punishes indirectly.',clinical:{3:6,6:6,4:4},modifiers:{ANG:5}},
  {key:'pressure_cooker',name:'Pressure Cooker',detail:'Swallows it for months, then erupts.',clinical:{3:8,4:8},modifiers:{ANG:10,AGGR:5}},
  {key:'short_fuse',name:'Short Fuse',detail:'Quick, loud, over fast.',clinical:{4:6,9:8},modifiers:{ANG:14,AGGR:6}},
  {key:'cold_steel',name:'Cold Steel',detail:'Calm, calculated, instrumental aggression.',clinical:{4:8,6:3,9:3},modifiers:{ANG:2,AGGR:10}},
];
export const MMPI2_MASKS = [
  {key:'open',name:'The Open Book',detail:'What others see is a fair sample of who they are.'},
  {key:'polished',name:'The Polished Front',detail:'Composed, competent and “fine”; smooth, plausible minimisation.'},
  {key:'saintly',name:'The Saint’s Halo',detail:'Claims to be unfailingly virtuous; may believe their own act.'},
  {key:'alarm',name:'The Alarm Bell',detail:'Everything sounds like a crisis; genuine distress or a bid for rescue.'},
  {key:'performer',name:'The Performer',detail:'Deliberately exaggerates suffering for a stated gain.'},
  {key:'unreliable',name:'The Unreliable Narrator',detail:'A yes-sayer, no-sayer or contradictory teller.'},
  {key:'closed',name:'The Closed Door',detail:'Deflects, evades, leaves the most personal things unsaid.'},
];
export const MMPI2_PSY5 = {AGGR:'The Fang',PSYC:'The Fracture',DISC:'The Unbound',NEGE:'The Storm Cloud',INTR:'The Grey'};
export const MMPI2_CONTENT = {ANG:'The Ember',CYN:'The Sceptic',ASP:'The Chiseler',TPA:'The Driver',FAM:'The Old Wound',LSE:'The Doubter',SOD:'The Wallflower',OBS:'The Ruminator',BIZ:'The Seer',ANX:'The Taut Wire',FRS:'The Flinch',DEP:'The Black Dog',HEA:'The Ailing',WRK:'The Stalled',TRT:'The Unreachable'};
export const MMPI2_FEARS = ['Heights','The dark','Blood or wounds','Deep water','Fire','Storms','Animals','Enclosed spaces','Leaving home / open places','Crowds','Disease or dirt','Money ruin'];
export const MMPI2_STRESSORS = ['Loss','Betrayal','Humiliation','Scarcity','Confinement','Temptation','Authority','Intimacy','Chaos'];
const facet = (key,parent,name,meaning,weights,anger=0) => ({key,parent,name,meaning,weights,anger});
export const MMPI2_FACETS = [
  facet('D1','2','Subjective Depression','sad, low on energy and interest',{B04:1,B10:.5}),facet('D2','2','Psychomotor Retardation','slowed, inert, avoids people',{B03:-1,B24:.3}),facet('D3','2','Physical Malfunctioning','preoccupied with bodily functioning',{B01:1,B02:.5}),facet('D4','2','Mental Dullness','little energy to cope; poor concentration',{B29:1,B03:-.4}),facet('D5','2','Brooding','ruminates and dwells on loss',{B08:.7,B19:.5}),
  facet('Hy1','3','Denial of Social Anxiety','socially bold and at ease',{B25:-1,B15:.5}),facet('Hy2','3','Need for Affection','needs attention; trusts readily and denies negatives',{B06:1,B16:-.5,B07:.4}),facet('Hy3','3','Lassitude-Malaise','tired, unwell and unhappy',{B04:.6,B01:.6}),facet('Hy4','3','Somatic Complaints','many physical complaints',{B01:1,B02:.4}),facet('Hy5','3','Inhibition of Aggression','restrains hostility and avoids confrontation',{B14:-.4},1),
  facet('Pd1','4','Familial Discord','family is a battleground',{B12:1}),facet('Pd2','4','Authority Problems','resents rules and restrictions',{B11:1,B13:.4}),facet('Pd3','4','Social Imperturbability','confident and unflustered in company',{B15:1,B25:-.6}),facet('Pd4','4','Social Alienation','feels misunderstood and blames others',{B20:1,B17:.4}),facet('Pd5','4','Self-Alienation','unhappy with self; regret and guilt',{B10:.8,B14:-.4}),
  facet('Pa1','6','Persecutory Ideas','feels others are against them',{B17:1,B16:.5}),facet('Pa2','6','Poignancy','sensitive; feels things deeply',{B19:1,B20:.3}),facet('Pa3','6','Naïveté','trusting, high moral standards; denies hostility',{B16:-1,B18:.5}),
  facet('Sc1','8','Social Alienation','feels unloved, mistreated and apart',{B20:1,B12:.3}),facet('Sc2','8','Emotional Alienation','emotionally flat and detached',{B23:1,B04:.4}),facet('Sc3','8','Lack of Ego Mastery, Cognitive','private thoughts, unreality and poor focus',{B21:.7,B22:.5,B08:.2}),facet('Sc4','8','Lack of Ego Mastery, Conative','life is a strain; retreats into fantasy',{B29:.7,B04:.5}),facet('Sc5','8','Defective Inhibition','struggles to contain impulses and emotion',{B13:.8},1),facet('Sc6','8','Bizarre Sensory Experiences','perceptions others do not share',{B22:1}),
  facet('Ma1','9','Amorality','rationalises self-interest',{B14:1,B16:.3}),facet('Ma2','9','Psychomotor Acceleration','restless, fast and thrill-seeking',{B03:1,B13:.3}),facet('Ma3','9','Imperturbability','unbothered by others’ opinions',{B19:-.7,B25:-.7}),facet('Ma4','9','Ego Inflation','self-important; resents demands',{B05:1}),
  facet('Si1','0','Shyness / Self-Consciousness','ill at ease with strangers',{B25:1}),facet('Si2','0','Social Avoidance','avoids groups and gatherings',{B24:1}),facet('Si3','0','Alienation, Self and Others','low self-regard and distrust',{B10:.6,B16:.5}),
];
export const mmpi2Framework = {
  id:MMPI2_ID,label:'MMPI-2 — Character Wizard',title:'MMPI-2 — Character Wizard',color:'#79B9D9',icon:'user',layout:'mmpi2Wizard',version:2,
  blurb:'Build a fictional character from an archetype or discover one through behaviour, then add a mask, stress tells and relationships.',
  summary:'Ten character dimensions, 39 archetype profiles and two paths: choose an archetype and tune it, or explore 29 behavioural prompts. The public face and inner self can differ. Add signature traits, fears, hooks and arc levers.',
  usage:'For writing fictional characters only. These invented scores are design controls, not a psychological test or an assessment of real people.',
  source:'MMPI2_Character_Creation_Wizard_Framework_v2.pdf · Design Framework v2 · November 2026',
  levels:['Low','Average','Moderate','High','Extreme'],
  phases:MMPI2_SCALES.map(scale => ({...scale,detail:scale.short,children:[scale.flavour?'Flavour · excluded from code types':`Scale ${scale.key} ${scale.abbr}`,scale.strength]})),
};
