const beat = (id, title, prompt, fields, optional = []) => ({ id, title, prompt, fields, optional });
const write = (id, label, placeholder = '', role) => ({ id, label, placeholder, role });
const pick = (id, label, choices) => ({ id, label, choices: choices.map(([label, description]) => ({ label, description })) });
const name = (id, label, placeholder, role) => ({ ...write(id, label, placeholder, role), input: 'short' });

function compare(id, title, prompt, panels) {
  return { id, title, prompt, fields: panels.flatMap(panel => panel.fields), panels };
}

function side(id, title, fields) {
  return { title, fields: fields.map(field => ({ ...field, id: id + ':' + field.id, summaryLabel: title + ' · ' + field.label })) };
}

const motion = (promise, sections) => ({ promise, sections, unit: 'beat', reviewTitle: 'Review the beats' });
const workshop = (promise, reviewTitle, sections, extra) => ({ promise, reviewTitle, sections, ...extra });
const conflictKinds = [
  ['Self', 'A belief, habit or fear holds someone back.'],
  ['Society', 'A person, group or rule stands in the way.'],
  ['Nature', 'The environment or chance creates the pressure.'],
];

const concepts = {
  'LIB-CPT-HERO': workshop('A two-person relationship with a gift and a price.', 'Review the relationship', [
    beat('roles', 'Hero & guide', 'Who needs help, and who offers it?', [
      name('hero', 'Hero name', 'The new harbour pilot', 'The Hero'),
      name('guide', 'Guide name', 'The former harbour pilot', 'The Guide'),
      write('want', 'What does the hero want to accomplish?', 'Bring a ship through the channel on their own.'),
    ]),
    beat('gift', 'The gift', 'What makes the next step possible?', [
      write('gift', 'Gift, lesson or tool', 'A chart that shows which lights to trust in fog.'),
      write('use', 'How does the hero use it?', 'They choose a different route when the lights change.'),
    ]),
    beat('price', 'The price revealed', 'What does the help cost?', [
      write('price', 'Cost or limit of the gift', 'The chart can only be used at a certain tide.'),
      write('change', 'How does it change their trust?', 'The hero asks what the guide risks by sharing it.'),
    ]),
  ], { label: 'Hero & Guide · Gift and price', reason: 'Build a short relationship sketch around a gift and the price of accepting it.' }),
  'LIB-CPT-N003': workshop('A recognisable situation built around one clear contradiction and choice.', 'Review the situation', [
    beat('pattern', 'Pattern', 'What kind of human situation are you exploring?', [
      pick('pattern', 'Story pattern', [['Conflict & cooperation', 'Rivals could help each other.'], ['Inconsistency', 'Someone’s actions challenge their claims.'], ['Fear & courage', 'A meaningful action feels risky.'], ['Fairness', 'People disagree about what is owed.'], ['Rite of passage', 'Someone is crossing into a new role.']]),
      write('setup', 'What situation makes the pattern visible?', 'The guards who argue over duty must cover the same shift.'),
    ]),
    beat('choice', 'Choice & change', 'What could someone do that makes the pattern clear?', [
      write('choice', 'Visible choice', 'A guard shares credit with a rival in front of the captain.'),
      write('change', 'What changes after that?', 'The rival has a reason to trust them in the next scene.'),
    ]),
  ]),
  'LIB-CPT-N004': workshop('An unusual detail that gives players a reason to investigate.', 'Review the discovery hook', [
    beat('hook', 'Curiosity hook', 'What would make someone look twice?', [
      write('detail', 'Unusual detail', 'Every door has a normal chalk mark except the locked storehouse.'),
      write('stakes', 'Why might it matter?', 'The different mark could identify the only dry shelter.'),
    ]),
    beat('follow', 'Follow the clue', 'What can someone do to learn more?', [
      write('move', 'First action', 'Ask the person who marks doors at sunset.'),
      write('reward', 'Possible discovery', 'The markings show how the street floods.'),
    ]),
  ], { label: 'Curious tales · Discovery hook', reason: 'Turn an unusual detail and a possible benefit into a short hook.' }),
  'LIB-CPT-N005': workshop('One central conflict and the action it forces.', 'Review the conflict', [
    beat('force', 'Opposing force', 'What stands between someone and what they want?', [
      pick('conflict', 'Main conflict', conflictKinds),
      write('want', 'Who wants what?', 'A new captain wants to reach the winter anchorage.'),
      write('opposition', 'Who or what opposes them?', 'A storm destroys the known approach.'),
    ]),
    beat('decision', 'Decision', 'What choice exposes the conflict?', [
      write('decision', 'Action the conflict forces', 'Share their private charts or risk losing the fleet.'),
      write('cost', 'Cost of that action', 'The charts reveal a route the captain promised to protect.'),
    ], [write('secondary', 'Secondary conflict', 'What other force makes the situation harder?')]),
  ]),
  'LIB-CPT-N006': workshop('Two understandable ideas of what is right, tested in the same scene.', 'Review the moral conflict', [
    beat('stakes', 'Stakes', 'What action would someone call good and someone else call wrong?', [
      write('action', 'Contested action', 'Withhold part of the harvest to prepare for winter.'),
      write('people', 'Who is affected?', 'People who need food now and people who will arrive later.'),
    ]),
    compare('principles', 'Two views', 'What is each side trying to protect?', [
      side('a', 'First position', [write('good', 'What is right here?', 'Feed the people who are already hungry.'), write('cost', 'Who bears the cost?', 'Later arrivals may have less.')]),
      side('b', 'Second position', [write('good', 'What is right here?', 'Set aside food for those who have no store.'), write('cost', 'Who bears the cost?', 'People currently in need must wait.')]),
    ]),
    beat('choice', 'Decision', 'How do the positions collide in play?', [write('choice', 'Decision someone must make', 'Who receives the remaining supply when a wagon arrives late?')]),
  ]),
  'LIB-CPT-N007': workshop('A familiar object or practice with a purpose players can uncover.', 'Review the inherited practice', [
    beat('past', 'Original use', 'What has been passed down?', [
      name('object', 'Object or practice', 'The tower bell rung just before dusk'),
      write('purpose', 'Original purpose', 'Warn fishing boats to come in before the fog.'),
    ]),
    beat('hidden', 'Hidden meaning', 'What else did it do for the people who used it?', [
      write('hidden', 'Hidden or symbolic purpose', 'It told workers upriver that the boats were home.'),
      write('evidence', 'Clue that makes this discoverable', 'A ledger records a different pattern for a missing boat.'),
    ]),
    beat('now', 'Modern use', 'Who still uses it, and how could it change?', [write('change', 'What changes when its purpose is known?', 'The players use the pattern to organise a search.')]),
  ]),
  'LIB-CPT-N008': motion('A clue track from hidden fact to a revelation that changes play.', [
    beat('secret', 'Hidden fact', 'What is true, and who knows it?', [
      write('truth', 'The secret', 'The ledger has two pages for the same shipment.'),
      write('knows', 'Who knows and how is it concealed?', 'The scribe relabelled one page as a draft.'),
    ]),
    beat('clue', 'Clue', 'What will players actually encounter?', [
      write('clue', 'Clue players can find', 'The duplicate pages give different departure times.'),
      write('inference', 'What could players infer from it?', 'One group left before the official plan was announced.'),
    ], [write('alternate', 'Another route to the clue', 'A porter remembers which wagon left early.')]),
    beat('release', 'Revelation', 'What does discovering the truth change?', [
      write('reveal', 'How the truth is confirmed', 'The scribe matches the duplicate page to a sealed receipt.'),
      write('change', 'New choice or consequence', 'The players can confront the person who arranged the departure.'),
    ]),
  ]),
  'LIB-CPT-N009': workshop('Compare rebellion and cheating under the same rule.', 'Review the rule and its consequences', [
    beat('rule', 'The rule', 'What rule is being broken, and whose interests does it serve?', [
      write('rule', 'Rule and enforcer', 'Only guild members can receive harbour permits.'),
      name('breaker', 'Rule breaker', 'An apprentice pilot', 'hero'),
    ]),
    compare('paths', 'Two motives', 'How could two people break this rule for different reasons?', [
      side('rebel', 'Rebel', [write('motive', 'Higher principle', 'An outsider should be allowed to bring medicine through.'), write('cost', 'Visible action and cost', 'They promise public responsibility for the passage.')]),
      side('cheat', 'Cheat', [write('motive', 'Personal advantage', 'They want to avoid the permit fee.'), write('cost', 'Hidden action and who pays', 'They borrow a pass and put its owner at risk.')]),
    ]),
    beat('change', 'Consequences', 'What happens when other people find out?', [write('change', 'Who changes their position or behaviour?')]),
  ]),
  'LIB-CPT-N010': workshop('A contrast between what order protects and what disruption makes possible.', 'Review the competing pressures', [
    beat('world', 'The situation', 'Where does the story begin?', [write('world', 'Place or group under pressure', 'A ward divides its water by fixed household shares.')]),
    compare('forces', 'Order & disruption', 'What does each force offer and threaten?', [
      side('order', 'Established order', [write('protects', 'What it protects', 'Everyone can plan for a known share.'), write('cost', 'What it limits', 'New households cannot receive enough water.')]),
      side('chaos', 'Disruption', [write('protects', 'What it makes possible', 'People experiment with different ways to distribute water.'), write('cost', 'What it threatens', 'Nobody knows what they can count on tomorrow.')]),
    ]),
    beat('shift', 'The shift', 'Which event changes the balance?', [
      write('event', 'Turning point', 'A well unexpectedly runs dry.'),
      write('change', 'What balance is possible afterward?', 'The ward keeps minimum shares with a second supply shared by need.'),
    ]),
  ]),
  'LIB-CPT-N011': motion('One transition between life stages and something worth passing on.', [
    beat('before', 'Before', 'What stage of life or belonging is ending?', [
      pick('stage', 'Life stage', [['Child', 'A growing person tests independence.'], ['Adult', 'A person takes on or changes a responsibility.'], ['Elder', 'Experience, continuity and loss come into focus.']]),
      write('before', 'Starting responsibility or place', 'An apprentice has always watched the boundary markers with a parent.'),
    ]),
    beat('cross', 'Transition', 'Who helps or resists the change?', [
      write('choice', 'Action that marks the transition', 'They lead the boundary walk for the first time.'),
      write('people', 'Who supports or resists it?', 'An elder refuses to surrender one route.'),
    ]),
    beat('after', 'What is passed on', 'What survives and what changes?', [
      write('inherit', 'What is inherited?', 'The method of reading old markers.'),
      write('different', 'What is changed in the receiving?', 'The apprentice marks a safer trail for others.'),
    ]),
  ]),
  'LIB-CPT-N012': workshop('A curiosity scene that reveals what someone wants or fears.', 'Review the motive reveal', [
    beat('notice', 'What they notice', 'What keeps catching their attention?', [
      write('detail', 'Repeated or unusual detail', 'A rival keeps leaving the same meeting early.'),
      pick('lens', 'First interpretation', [['Opportunity', 'They see a chance to gain or help.'], ['Unease', 'Something feels out of place.'], ['Envy', 'Someone else has something they want.'], ['Concern', 'A person or promise may be at risk.']]),
    ]),
    beat('risk', 'What they do', 'What will they risk to find out?', [
      write('action', 'Choice to investigate', 'They follow the rival as far as the edge of the meeting grounds.'),
      write('cost', 'Cost of that choice', 'Their own absence may be noticed.'),
    ]),
    beat('reveal', 'What it reveals', 'What does their reaction tell us about them?', [
      write('discovery', 'What they discover', 'The rival quietly checks on someone who is too ill to attend.'),
      write('motive', 'Motive that becomes visible', 'They wanted proof their own care still mattered.'),
    ]),
  ], { label: 'Curious tales · Motive reveal', reason: 'Follow curiosity through a risk to reveal a character’s motive.' }),
  'LIB-CPT-N013': motion('A three-beat sketch of setback, low point and recovery.', [
    beat('setback', 'Setback', 'What knocks things off course?', [write('setback', 'The setback', 'A damaged wagon stops the team just before a deadline.'), write('loss', 'What is lost at once?', 'They lose their fastest way back.')]),
    beat('low', 'Low point', 'What becomes clear when the old approach fails?', [write('low', 'What goes wrong next?', 'They cannot carry their whole load on foot.'), write('insight', 'What do they discover?', 'The campsite can store part of the supplies.')]),
    beat('recover', 'Recovery', 'How do they climb out?', [write('move', 'Recovery action', 'They split the load, leave a watcher and take the essentials.'), write('change', 'What works differently now?', 'They share the route and plan for another trip.')]),
  ]),
  'LIB-CPT-N014': motion('A closing scene that shows what was earned and what it cost.', [
    beat('earned', 'Earned ending', 'What kind of ending has the character earned?', [
      pick('ending', 'Ending', [['Growing up', 'They can take on a new responsibility.'], ['Finding a place', 'They know where or with whom they belong.'], ['Putting it right', 'They repair a harm or keep a promise.']]),
      write('achieved', 'What is possible now?', 'They can return to the meeting without anyone speaking for them.'),
    ]),
    beat('price', 'The price', 'What did reaching that ending demand?', [write('sacrifice', 'What did they give up or change?', 'They let go of a role they thought they needed.'), write('witness', 'Who recognises the change?')]),
    beat('image', 'Closing image', 'What visible action makes the ending feel earned?', [write('image', 'Closing scene', 'They hold the door open for the person who took their place.')]),
  ]),
  'LIB-CPT-N015': motion('A compact journey that compares departure and return.', [
    beat('leave', 'Departure', 'Who leaves, and why can’t they stay?', [
      pick('journey', 'Voyage type', [['Physical', 'An unfamiliar place changes what is possible.'], ['Social', 'An unfamiliar group changes what is expected.'], ['Inner', 'An experience changes a belief or way of seeing.']]),
      write('home', 'Home and reason to leave', 'A river village needs a route that works after the ice breaks.'),
    ]),
    beat('away', 'Away', 'What happens away from home that couldn’t happen there?', [write('learn', 'Discovery', 'People in the hills carry trade goods on foot all winter.'), write('cost', 'Cost of the discovery')]),
    beat('return', 'Return', 'What looks different when they return?', [write('return', 'What they bring back', 'An agreement to maintain a footpath.'), write('home', 'What changes at home?', 'The village serves travellers through the winter.')]),
  ]),
  'LIB-CPT-N016': motion('An overreach, an ignored warning and the change in standing that follows.', [
    beat('rise', 'The rise', 'What success makes overreach feel possible?', [write('success', 'Recent success', 'A guide brings everyone home through a difficult pass.'), write('gamble', 'What makes the next gamble tempting?', 'A faster route would win a permanent appointment.')]),
    beat('warning', 'The warning', 'What sign or person do they dismiss?', [write('warning', 'Warning they ignore', 'A friend points out fresh snow above the ledge.'), write('act', 'Action that crosses the line')]),
    beat('fall', 'The fall', 'How does the loss change their standing?', [write('loss', 'Consequence', 'The group has to turn back.'), write('reaction', 'How does someone respond to the fall?', 'A younger guide speaks up at the next meeting.')]),
  ]),
  'LIB-CPT-N017': motion('A reversal that follows an exposed flaw and changes who has power.', [
    beat('position', 'Position', 'What are they able to do while they hold this position?', [write('position', 'Their standing or influence', 'The bursar controls access to the town stores.'), write('flaw', 'Flaw that puts it at risk', 'They make exceptions they cannot defend in public.')]),
    beat('exposure', 'Exposure & loss', 'What exposes the flaw, and what do they lose?', [write('exposure', 'Action or evidence that exposes it', 'A record of exceptions reaches the council.'), write('loss', 'What power or trust is lost?')]),
    beat('after', 'Aftermath', 'Who benefits from the reversal, and what do they do?', [write('gain', 'Who gains room to act?', 'The ward chooses delegates to review future exceptions.'), write('new', 'What remains difficult afterward?')]),
  ]),
  'LIB-CPT-N018': motion('A rise from overlooked capability to recognition, with a real trade-off.', [
    beat('hidden', 'Hidden value', 'What capacity has gone unnoticed?', [write('value', 'Overlooked skill or strength', 'A new runner can read changes in the tide.'), write('opportunity', 'Opportunity to show it')]),
    beat('struggle', 'Struggle', 'What shows how much they want it?', [write('test', 'Setback or trial'), write('cost', 'What do they give up to keep going?')]),
    beat('recognition', 'Recognition', 'Who can acknowledge what has changed?', [write('recognises', 'Recognition and who gives it', 'The ferry crews invite the runner to lead the next training.'), write('change', 'What can they do now?')]),
  ]),
  'LIB-CPT-N019': workshop('Five lenses for shaping a short story someone can tell.', 'Review the tellable story', [
    beat('timeline', 'Timeline', 'Where does the story start, move and end?', [write('timeline', 'Beginning → middle → end', 'At first… Then we tried… Now we…')]),
    beat('turn', 'Turning points', 'What changed the direction of the story?', [write('turn', 'Moment things changed', 'Everything changed when…')]),
    beat('tension', 'Tensions', 'When did the outcome become uncertain?', [write('tension', 'Pressure or doubt', 'We knew we had to act when…')]),
    beat('temptation', 'Temptations', 'Which easier choice did someone face?', [write('temptation', 'The temptation and their response', 'We could have… Instead…')]),
    beat('lesson', 'Teachable moment', 'What did someone learn through their action?', [write('lesson', 'The moment they will remember', 'I will never forget…')]),
  ]),
  'LIB-CPT-N020': workshop('A decision with competing paths and a real cost on each side.', 'Review the difficult choice', [
    beat('stakes', 'Shared stakes', 'What must someone decide, and who will feel it?', [
      write('decision', 'The decision', 'Send the last ferry for medicine or leave now with the people already on board.'),
      write('stakes', 'What is at stake on both paths?', 'The river is rising, and both groups depend on the crossing.'),
    ]),
    compare('paths', 'Compare paths', 'Who benefits from each path, and who carries the cost?', [
      side('a', 'One path', [
        name('action', 'Action', 'Wait for the medicine'), write('gain', 'Who benefits?', 'People upriver receive the medicine.'), write('cost', 'What will it cost?', 'The passengers who already boarded have to wait through the flood.'),
      ]),
      side('b', 'Another path', [
        name('action', 'Action', 'Leave now with the passengers'), write('gain', 'Who benefits?', 'The passengers reach shelter before dark.'), write('cost', 'What will it cost?', 'The people upriver lose their only delivery for the night.'),
      ]),
    ]),
    beat('aftermath', 'Decision & aftermath', 'What will force a choice, and what happens afterward?', [
      write('delay', 'What happens if nobody acts?', 'The current closes both routes.'),
      write('after', 'What will players see after the decision?', 'One group learns which promise the ferrymaster kept.'),
    ], [write('third', 'Another possible path', 'Only include this if it introduces a different cost.')]),
  ], { exampleTitle: 'The last ferry', previewTitle: 'Decision preview' }),
  'LIB-CPT-N021': motion('A failed attempt that changes what a character can do next.', [
    beat('attempt', 'The attempt', 'What were they trying, and why?', [write('goal', 'Attempt and goal'), write('mistake', 'Consequential mistake or setback', 'They promise the same delivery to two villages.')]),
    beat('failure', 'The failure', 'What does the failure reveal?', [
      pick('cause', 'What contributed?', [['Overconfidence', 'Someone ignored a limit.'], ['Opposition', 'Someone actively worked against the attempt.'], ['Betrayal', 'Someone they trusted withdrew support.'], ['Conditions', 'Circumstances made the approach fragile.']]),
      write('cost', 'Who is affected, and how?'),
    ]),
    beat('change', 'What happens next', 'Which later action shows that they learned something?', [write('change', 'What they try differently', 'They ask both groups to choose a shared delivery schedule.')]),
  ]),
  'LIB-CPT-N022': workshop('Compare what two differently prepared audiences need before they try an idea.', 'Review the invitation', [
    beat('idea', 'The idea', 'What unfamiliar idea do you want someone to try?', [write('idea', 'Idea and smallest useful first try', 'Trial a new signal for lost groups during one scene.')]),
    compare('audiences', 'Audience readiness', 'What makes each audience willing or reluctant?', [
      side('early', 'Ready to try', [write('why', 'What will interest them?'), write('invite', 'Invitation to try')]),
      side('late', 'Need more evidence', [write('why', 'What risk worries them?'), write('invite', 'Assurance and invitation')]),
    ]),
  ]),
  'LIB-CPT-N023': workshop('A short pitch built around an example this audience would trust.', 'Review the story pitch', [
    beat('people', 'Audience', 'Who needs to see that this could work for them?', [write('audience', 'Audience and their hesitation')]),
    beat('example', 'Example', 'Whose experience would they trust?', [write('witness', 'A person they recognise or trust'), write('proof', 'What that person did and what happened')]),
    beat('ask', 'Invitation', 'What small step are you asking the audience to take?', [write('ask', 'Specific ask', 'Try it together at one evening meeting.')]),
  ]),
  'LIB-CPT-N024': workshop('A playable first question and one follow-up.', 'Review the conversation starter', [
    beat('starter', 'Starter', 'What will help this person tell a real story?', [
      pick('source', 'Starting point', [['Object or photo', 'Ask about a visible memory.'], ['First or last time', 'Use a specific moment.'], ['Love or hate', 'Invite a strong personal contrast.']]),
      write('line', 'Opening question', 'When was the first time you had to guide someone home?'),
    ]),
    beat('follow', 'Follow-up', 'What can you ask after they answer?', [write('follow', 'One concrete follow-up', 'What did you do when the person stopped trusting the route?')]),
  ]),
  'LIB-CPT-N025': workshop('A concise pitch with a problem, a response, proof and an ask.', 'Review the spoken pitch', [
    beat('brief', 'Pitch brief', 'What does this audience need to understand?', [
      write('problem', 'Problem they already recognise'), write('response', 'What you propose to do'),
      write('proof', 'Why they should trust it'), write('ask', 'The next step you want them to take'),
    ], [write('urgency', 'Why this matters now'), write('steps', 'A first practical step')]),
    beat('delivery', 'Spoken version', 'How would you say it in a few lines?', [write('pitch', 'Short pitch', 'Here is the problem. Here is what we can try. Will you help us test it?')]),
  ]),
  'LIB-CPT-N026': workshop('Follow a memory from the event to what changed for the speaker.', 'Review the conversation', [
    beat('memory', 'Memory', 'Where does the story begin?', [write('first', 'Question that locates the memory', 'Where were you when it happened, and who was there?'), write('event', 'What happened next?')]),
    beat('pressure', 'Feeling & friction', 'What made the experience stick?', [write('feeling', 'Question about the strongest feeling'), write('conflict', 'Question about who or what got in the way')]),
    beat('change', 'Change', 'What would help them tell you what changed?', [write('new', 'Closing question', 'When did you realise you had started seeing the situation differently?')]),
  ], { label: 'Story-ish conversations' }),
  'LIB-CPT-N039': workshop('An encounter that shows what makes a shared effort worth doing.', 'Review the driver and decision', [
    beat('driver', 'Main driver', 'What makes this effort matter to someone?', [
      pick('driver', 'Driver', [['Autonomy', 'They need room to choose how they work.'], ['Mastery', 'They want to become more capable.'], ['Purpose', 'They need to see what the effort contributes to.']]),
      write('person', 'Who needs it and why?'),
    ]),
    compare('moments', 'Two moments', 'How does the driver show up when it is supported or denied?', [
      side('fed', 'Supported', [write('moment', 'What happens?', 'They are trusted to try a method of their own.')]),
      side('denied', 'Denied', [write('moment', 'What happens?', 'Every small decision needs approval.')]),
    ]),
    beat('decision', 'Decision', 'What changes in how they act or commit?', [write('action', 'Observable decision or change in effort')]),
  ]),
  'LIB-CPT-N040': workshop('A claim backed by an action players can see.', 'Review the evidence', [
    beat('claim', 'Claim', 'What does someone want the audience to trust?', [write('claim', 'What they say', 'I will see everyone through the gate.'), write('stake', 'Who needs to believe them?')]),
    beat('proof', 'Visible proof', 'What action makes the claim credible?', [write('action', 'What they actually do'), write('cost', 'What it costs them'), write('witness', 'Who can witness it?')]),
  ]),
  'LIB-CPT-N041': workshop('A playable character intention with a tactic and an obstacle.', 'Review the character’s intention', [
    beat('want', 'Immediate want', 'What are they after in this moment?', [write('want', 'What they want now'), write('why', 'Why they want it'), write('stakes', 'What happens if they fail?')]),
    beat('tactic', 'Tactic & obstacle', 'What will they do, and what could stop them?', [write('tactic', 'Tactic they will try first'), write('obstacle', 'What stands in the way')], [
      write('other', 'Another person’s intention'), write('clash', 'How the intentions help or hinder each other'),
    ]),
  ]),
  'LIB-CPT-N042': workshop('An opener that brings the audience straight to action, meaning or emotion.', 'Review the opener', [
    beat('opening', 'Opening move', 'Where should the audience enter the story?', [
      pick('style', 'Opener type', [['Action', 'Start with something happening.'], ['Meaning', 'Lead with the point the story turns on.'], ['Emotion', 'Lead with a feeling that changes the moment.']]),
      write('line', 'Opening line', 'Suddenly… / That’s when I realised… / The worst moment was…'),
    ]),
    beat('later', 'Reveal later', 'What background can wait without making the opener confusing?', [write('later', 'Context to reveal later'), write('when', 'Where it belongs')]),
  ]),
  'LIB-CPT-N043': workshop('A short explanation of new information and why the audience should care.', 'Review the explanation', [
    beat('news', 'What changed', 'What does the audience need to know now?', [write('new', 'New information'), write('previous', 'What people believed or expected before')]),
    beat('stakes', 'Why it matters', 'How does this change someone’s next decision?', [write('consequence', 'Specific consequence'), write('stake', 'Who gains, loses or should act?')]),
  ], { label: 'What changed and why it matters' }),
  'LIB-CPT-N044': workshop('A longer portrayal of a guide, their methods and their boundaries.', 'Review the guide’s role', [
    beat('need', 'Traveller’s need', 'What does the person being guided need to do for themselves?', [
      write('position', 'Where are they now?'), write('goal', 'Where do they want to get to?'),
    ]),
    beat('style', 'Guide style', 'How does this guide help people move forward?', [
      pick('style', 'Guide style', [['Explorer', 'Find a new route.'], ['Sage', 'Share knowledge.'], ['Warrior', 'Demonstrate action.'], ['Muse', 'Show a possibility.'], ['Defender', 'Offer protection.'], ['Rebel', 'Challenge a limit.']]),
      write('gift', 'What do they give or show?'),
    ]),
    beat('limits', 'Boundary & price', 'Where does the guide stop helping?', [
      write('boundary', 'What help do they withhold?'), write('price', 'What price or obligation comes with their help?'), write('change', 'How does the traveller respond?'),
    ]),
  ], { label: 'Hero and the Guide · Guide styles', reason: 'Explore a guide’s approach, what they give, and what they deliberately withhold.' }),
};

export function isBlankStoryConcept(source) {
  return source?.id === 'LIB-CPT-N045' && source.name === 'New concept' && !source.description && !source.body
    && !source.questions?.length && !source.conceptQuestions?.length && !source.sub && !Object.keys(source.nodes || {}).length;
}

export function conceptWorkshop(source) {
  const config = isBlankStoryConcept(source)
    ? workshop('An original idea ready for the narrative canvas.', 'Review your concept', [
      beat('idea', 'The idea', 'What would you like to make?', [write('idea', 'Your idea', 'A person, situation, choice, location or change you want to explore.')], [write('play', 'How could players encounter it?')]),
    ], { label: 'Start from scratch' })
    : concepts[source?.id];
  if (!config) return null;
  const sections = config.sections.map(section => {
    const qualify = field => ({ ...field, key: ['workshop', 'concept', section.id, field.id].join(':') });
    const fields = section.fields.map(qualify);
    return {
      ...section,
      fields,
      optional: section.optional?.map(qualify),
      panels: section.panels?.map(panel => ({ ...panel, fields: panel.fields.map(qualify) })),
    };
  });
  return { unit: 'step', ...config, sections };
}

export function conceptCardCopy(source) {
  const config = concepts[source?.id];
  if (!config) return {};
  const { label, promise, reason } = config;
  return { label, promise, reason };
}
