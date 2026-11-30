# Story Wizard UX and UI review

I reviewed all **54 unpolished catalogue entries**, covering **10 frameworks and 44 concepts**, and used the six entries marked **Polished** as references. The biggest improvement would be to replace the shared questionnaire’s default path with a short, named workflow and a live preview of what the user is making. That would improve 38 entries. Group Foundations, Human Values, Kolb and Jungian Masculine already have useful dedicated editors and need more targeted work.

## Priority findings

| Priority | Finding | Recommended change |
| --- | --- | --- |
| P1 | **The first useful input comes too late.** The shared flow asks for a working title before opening the questions. Of the 32 concepts using it, 26 also show a role-replacement screen with zero suggested roles and examples about a dragon, a castle and a threat. | Open on the first meaningful input. Ask for a name by save time and keep context optional. Show relevant role fields alongside the moment they matter, with an optional way to add roles. |
| P1 | **The shared questionnaire flattens distinct ideas.** Across 38 entries it presents 3–23 sequential prompts. Meaningful sections, alternate paths and examples from the source can all appear as equivalent questions. Five T’s and Order and chaos each have 23. The question navigator is tucked behind “Jump to a question.” | Use a short, visible set of named stages driven by the intended output. Put supporting questions, examples and variants inside each stage. Start with one arc and one dilemma to validate the pattern before expanding it. |
| P1 | **Review repeats answers instead of showing the work in its intended form.** Downfall with one answer produced a title, metadata and a literal prompt-and-answer recap. Both save buttons are enabled with a title alone, and the adapted graph is described in helper text. | Show the actual beat outline, relationship, dilemma or scene the user is creating. Link each part back to its input. Keep the current ability to use the source as a blank template, and label that outcome explicitly in review. Put the destination on the save action and make saving to the game the default for new work. |
| P1 | **The catalogue hides meaningful differences between near-identical cards.** The two Curious tales cards give the same introduction, artwork and visible title yet open 5 and 19 prompts. Hero & Guide and Hero and the Guide promise the same thing but start with 2 and 6 replacement roles respectively. New concept appears as a ready-to-use template. | Show what each card creates on the card itself, with distinct titles for the short and deep variants. Keep references to the existing records stable. Show the blank concept through a “Start from scratch” action. Keep “Start wizard” prominent and make the effects of “Add to canvas” and “Information” clear. |
| P2 | **Draft feedback and edit protection vary between flows.** Group Foundations, Human Values and Kolb already have durable drafts. The shared questionnaire, Archetype Workshop and Jungian Masculine keep active edits in the current session and rely on saving a result for later editing. | Extend resume to work in progress. Show draft name or starting point, where the user left off and whether it was saved. In reviews with editable prose, preserve manual edits and provide an explicit rebuild action. |
| P2 | **Wider and narrower windows expose different layout problems.** At 1440 px Jungian Masculine still used an 1100 px dialog while MMPI-2 used 1424 px. At 390 px the Group Foundations preview consumed roughly a quarter of the viewport even when empty, and the current tab in its horizontal step strip could sit off-screen. The Artist’s save destination was truncated on the initial view. | Use the available width for related fields and previews while keeping paragraphs at a readable measure. On narrow screens, use a preview drawer, keep the active step visible and stack identity fields when a destination label would be clipped. Keep the step and save controls visible while editing. |
| P2 | **Some authoring notes are published as user-facing prompts.** Downfall asks about “target customers,” Trust me an expert refers to posting on Facebook, Voyage and return exposes misspelled labels such as “Vojage,” and Hero & Guide displays broken dash characters. | Edit the prompt copy in context. Move fixed examples to optional hints, turn sentence fragments into usable starters, and translate marketing prompts into player, character or audience situations where appropriate. |

## What to borrow from the polished wizards

| Reference | Pattern worth using |
| --- | --- |
| **Dragon & the City** | The City, Dragon, Responses and People & stakes tabs reflect the story itself. The user names roles in context, sees a live dilemma and reviews the same material by prompt or by node. This is the strongest reference for most concepts. |
| **MMPI-2** | Named sections, completion counts and controls that suit the choice. The user can see what changed in the character, open optional detail, resume a draft and use a quick form. Use the progress and output patterns where the material warrants them. |
| **FATE** | The character path starts with a recognisable authoring task, gives concrete options and explains their effect. Live prose shows how individual choices contribute to a profile. |
| **Wojak Character Archetypes** | Portrait and outlook give the writer a fast entry point. Optional depth and live prose let them build past the first impression. |
| **Group Relationship Archetypes · Wojak** | A relationship has named participants and an explicit output. The character-to-group handoff makes it clear which relationships the user is choosing to create. |
| **NLP Meta Programs — Preference Spectra** | Use a spectrum, selection or example field according to the decision. Keep “unset” meaningful and allow behaviour to vary by situation. This is the strongest reference for the NLP Meta Model. |

## Frameworks reviewed

The six frameworks using the shared questionnaire need workflows shaped around what they produce. The four dedicated editors already have foundations worth keeping.

| Framework | Assessment and recommendation |
| --- | --- |
| **Descent and Recovery Arc** | The five authored phases are clear, but two setup prompts and seven individual question screens obscure the arc. Give the user a five-beat strip from starting state through disruption, crisis, recovery and new state. Let each beat record an action and its consequence. Show the completed strip as the review, with links to the editable beats. |
| **Group Foundations** | The best foundation outside the polished group pair. The roster, live description and conditional Institution step are useful. Make the roster visible in review beside identity, power and tensions. Indicate which sections contain work. Collapse the narrow-screen preview and scroll the selected step into view. If the user wants actual character-to-character links, add an explicit handoff patterned on Wojak. |
| **Haidt Moral Conflicts** | The nine prompts encourage rotating through a list of moral foundations. Start with one contested action and two parties. Put their most relevant principles, defended actions and acceptable costs side by side. Make additional foundations optional and review both paths against the same stakes. |
| **Home, Voyage, Return** | Eight authored phases are scattered across ten prompts. Group them into Home, Away and Return with a persistent changed-state preview. Show the cost of acquiring what the traveller wants and make the return answer “what looks different now?” Offer this as the deeper journey workshop on the card. |
| **Human Values** | Simple mode, live context, editable prose, undo and draft saving are strong. The grid repeats a dropdown across all 13 value cards, and “In focus” disappears from other cards when three are selected. Show the active slots and an explicit replace action. Give each chosen value a before → possible after row with the person affected and the scene evidence. Preserve advanced stakeholder and knowledge details. |
| **Jungian Feminine Archetypes** | The starter offers a choice and then generic healthy, excessive and withdrawing prompts. Give each authored archetype a card with its gift and pressure behaviours. Let the user choose one trait to show in a scene and one way they recover. Use the Masculine workshop’s strongest interaction patterns while retaining the distinct descriptions and vocabulary of this framework. |
| **Jungian Masculine Archetypes** | The closest framework to the current polished set. It already handles primary and supporting energies, directional and pairwise interactions, two shadow directions and protected synthesis. Clarify “Jungian Masculine” and “King, Warrior, Magician & Lover” in both the card and workshop. Show selected energies and narrative consequences earlier, then place pairwise detail behind an optional control. Expand on large screens and add draft resume. |
| **Kolb’s Learning Cycle** | The editor already carries context through a cycle and supports multiple outcomes, editing and draft resume. In Simple mode the rail still exposes **AE**, **CE**, **RO** and **AC**, while Set the scene offers extensive calibration. Lead with an experience, an observation, a resulting idea and one test, using full labels. Retain the ability to start at another point and make that state apparent. Move diagnosis options, locks and pacing to Advanced, where appropriate. |
| **NLP Meta Model — Language Spectrum** | Twelve patterns share the same large prompt asking for an original line, a clarifying question and a specific reply. Offer a pattern picker with one editable example, then use three labelled fields and a live dialogue preview. One complete exchange should make a usable result. Let additional patterns create additional exchanges. |
| **Story Building System** | Its eight parts are valuable for planning, but the ten-prompt default mixes purpose, material, people, structure, delivery and synthesis in one line of questions. Start with a one-page story brief covering purpose, perspective and the change for players. Bring the remaining pieces into a grouped checklist, and turn the resulting plan into distinct sections the user can revisit. |

## Concepts reviewed

### Arcs and changes in fortune

| Concept | Assessment and recommendation |
| --- | --- |
| **Circle of life** | Five replacement roles precede prompts on life stages. Put the stages on a timeline. Let the user choose one transition, who supports or resists it and what gets passed on. Offer Parent, Adult, Child and setting as editable roles when needed. |
| **Downfall** | The flow mixes story beats with marketing copy and advice on exploiting or defending against a fall. Lead with position → exposed flaw → loss → aftermath. Make a rival perspective optional and show who benefits from the reversal. |
| **Epic fail** | Cause types and pros/cons read as unrelated prompts. Start with the attempt and the consequential mistake, then offer cause tags such as overconfidence or betrayal. Review what the failure changes and what someone tries next. |
| **Five T’s** | Twenty-three prompts turn five useful lenses and their sentence stems into chores. Give each T one card. Keep stems like “Everything changed when…” as insertable hints. Review the timeline, turning point and teachable moment together. |
| **Happy ever after** | Questions repeatedly ask how the hero grows, earns respect or does the right thing. Make one end-state choice, show the price of reaching it and capture one closing image that demonstrates the change. |
| **Man in a hole** | A four-prompt flow barely exposes the shape advertised on the card. Make it a fast three-beat sketch covering setback, low point and recovery. Offer Descent and Recovery as the deeper version with the same beats carried forward. |
| **Pride and fall** | The source leaks phrases about a “user client” and has rough copy. Make overreach the deciding action. Show what makes the gamble attractive, the warning the character ignores and how the fall changes their standing. |
| **Rags to riches** | Trigger and deserved recognition appear as isolated labels. Show hidden capability → opportunity → struggle → recognition. Ask who recognises the change and what the character gives up along the way. |
| **Universal stories** | Its themes are presented as long questions in sequence. Use cards for patterns such as courage, hypocrisy or fairness. Open one short situation with a contradiction, a choice and visible evidence of change. |
| **Voyage and return** | Twenty-one prompts mix alternate interpretations and rough labels. Make this the compact three-beat journey, with optional physical, social or inner voyage choices. Contrast departure and return using the same person, place or belief. |

### Relationships, rules and dilemmas

| Concept | Assessment and recommendation |
| --- | --- |
| **Good and evil** | Three role replacements lead into broad questions about which side the project takes. Show two understandable definitions of “good,” who pays the price for each, and the action that brings them into conflict. |
| **Hero & Guide** | The compact two-role source already has Gift and Price Revealed beats. Make those two beats visible from the start, with named Hero and Guide fields alongside them. Fix the broken dash in the prompts. Label this as the quick relationship workshop. |
| **Hero and the Guide** | Six role replacements and 17 questions combine a journey, guidance styles, shadows and advice. Pick a guide style after naming the two parties, then show the gift, boundary and withheld help. Keep the additional roles as optional variants. Label the card as a deeper guide-role workshop. |
| **No easy way** | The card promises a trade-off, while the questions mostly read as a recovery arc. Use two or three decision cards with cost, beneficiary and what happens if nobody acts. Use the crisis and recovery prompts as optional aftermath. |
| **Order and chaos** | Twenty-three prompts enumerate much of the source map. Use an Established order / Disruption comparison. Record what each protects, what each threatens and one scene where the balance changes. Keep examples in drawers. |
| **Rules cheats and rebels** | The contrast between Rebel and Cheat is buried among 14 prompts. Put the rule and who enforces it above two behaviour cards. Compare motive, visibility and who absorbs the cost before writing consequences. |
| **Three great conflicts** | It opens with four replacement roles even when the writer needs only one opposing force. Start with Self, Society or Nature, then identify who or what embodies it and which choice it forces. Secondary conflicts can add texture later. |

### Curiosity, clues and inherited things

| Concept | Assessment and recommendation |
| --- | --- |
| **Curious tales (5 prompts)** | The shorter record has one observation and a potential benefit. Give it a distinct name such as “Curious tales · Discovery hook.” Turn unusual detail → reason to care → next action into one small scene card. |
| **Curious tales (19 prompts)** | The longer record mixes unease, envy, sacrifice, caution and opportunity, with repeated motivation prompts. Give it a distinct name such as “Curious tales · Motive reveal.” Start with what someone notices, branch by opportunity or unease and show what their reaction reveals. |
| **Secrets and puzzles** | The secret, clue, cost and revelation are far apart in a 15-prompt list. Use a clue track with the fact, who knows it, how players encounter it, what they could infer and what the reveal changes. Put puzzle examples behind a hint. |
| **Shock of the old** | The specific dog example appears as a series of questions to answer about a different inherited object or practice. Move it into an example drawer. Compare original purpose, hidden purpose and modern adaptation around the same object. |

### Scenes, conversations and audience

These workshop ideas fit within the existing Scene / encounter, Character, Story / act arc or Values & moral choices purposes where appropriate.

| Concept | Assessment and recommendation |
| --- | --- |
| **Cut to the chase** | Action, meaning and emotion are opener strategies, while the source asks users to answer many sentence fragments individually. Make the three strategies selectable and show the resulting opener next to a note on background to reveal later. |
| **Drive stories** | Autonomy, mastery and purpose are useful choices within a workplace or group scene. Start by choosing the main driver and contrast a moment when it was fed with one when it was denied. Capture the resulting decision or change in effort. |
| **Icebreaker stories** | Photo and first/second prompts feel like disconnected notes. Offer a photo, memory or contrast as one starter. Preview a playable opening question and one follow-up that invites an actual story. |
| **Innovation curve** | Cohort labels and hopes/fears are difficult to connect in the one-question layout. Show readiness as a labelled spectrum. Let the user compare two audiences by concern, assurance and invitation to try. |
| **Pitch perfect** | Its strongest questions already cover problem, response and trust. Put them on one brief with a clear ask and a spoken preview. Make urgency and practical steps optional detail. |
| **Simple sales stories** | The questions repeat audience selection and assume customers and testimonials. Let the writer select an audience in the story, a relevant example that audience would trust and a concrete ask. Label the card around persuasion by example so its difference from Pitch perfect is clear. |
| **Story ish conversations** | Eighteen prompts repeat broad starts and smaller follow-ups. Show a conversation path from memory to event → feeling → conflict → change. Offer short follow-up cards that can be skipped as the exchange develops. Normalize the title and remove trailing whitespace. |
| **Trust me an expert** | The strongest idea is proving credibility through a witnessed action. Start with claim, witness, cost and proof. Keep social media, client and project examples optional. Review the line someone says alongside the action players can observe. |
| **What’s my motivation** | The acting checklist and relationship prompts feel like two separate workloads. Put immediate want, tactic, stakes and obstacle in one scene card. Add a second actor only when cooperation or conflict matters and preview their competing intentions. |
| **Which about** | The title does little to tell the user what the wizard produces. Its strongest thread is news that changes someone’s decision. Rename it around that output, such as “What changed and why it matters,” then write the new information, specific consequence and stake in one view. |

### Character archetype concepts

All 12 already open the dedicated Character Canvas and Archetype Mixer. They have scenario-specific starters and protected live prose. Keep that shared editor. Give it a short **Gift → Pressure → Scene** path, put the description within reach while writing, and put shadow comparison and mixing one level deeper. Preserve the existing writing prompts and blend information as optional depth. Each row identifies what the first scene should help the writer demonstrate.

| Concept | What the first pass should help the writer show |
| --- | --- |
| **Artist** | What detail they notice that others miss, what they make from it and when their need for recognition distorts the work. |
| **Sage** | What they know, who needs to hear it and what they do when their explanation fails. |
| **The caregiver** | Who needs help, what the caregiver offers and when that support interferes with someone else’s agency. |
| **The companion** | Which person risks being excluded, what creates belonging and the cost of going along with the group. |
| **The explorer** | What they set out to discover, who benefits from what they learn and what commitment gets tested by leaving. |
| **The innocent** | What fresh possibility they see, what invites their trust and what warning could make them reconsider. |
| **The Jester** | How humour changes a tense moment, who gets to join in and where the joke crosses a boundary. |
| **The lover** | What they make intimate or beautiful, how another person responds and how attachment can become possessive. |
| **The Magician** | What they transform, how they make change possible and a price or side effect the scene can expose. |
| **The Rebel** | Which rule they challenge, who benefits from keeping it and who bears the consequences of defiance. |
| **The ruler** | What makes their authority legitimate, which hard decision tests that legitimacy and how others can contest the decision. |
| **The Warrior** | What they commit to, who they protect and the moment restraint becomes as important as action. |

### Blank starting point

| Concept | Assessment and recommendation |
| --- | --- |
| **New concept** | This appears as a named catalogue entry with three generic prompts, plus the empty role step. Present it as a blank-start action. Let the user enter an idea and choose the desired output, with an obvious path straight to the canvas. |

## Suggested order of work

The attached visual guide adds specific design criteria to this audit. The [wizard creation guide](NARRATIVE_WIZARD_GUIDE.md#designing-new-and-revised-wizards) records how to apply its rules in Larpcraft.

1. **Fix entry and discovery first.** Skip empty role pages, defer naming, distinguish the duplicate-looking cards, clarify the blank option and repair broken prompt copy. A first-time user should be able to tell what a card creates before clicking it and reach the first meaningful question in one action.
2. **Build two pilots around different outputs.** Use Descent and Recovery for an ordered five-beat timeline. Show it horizontally where there is room and vertically on narrow screens. Use No easy way for a shared set of stakes and equal-sized path cards, each with a cost, a beneficiary and a visible consequence. Start both with decisions unset. Let the writer skip optional prompts, resume a draft, and jump from Review to an input and back with their work intact. Test at 390, 1132 and 1440 px, including keyboard operation and 200% text size. If the pilots read well, reuse their patterns across the arc and dilemma families while preserving each source’s own graph and role IDs.
3. **Target the specialist workflows.** The highest gains here are a paired exchange for NLP Meta Model, a two-party comparison for Haidt, a dedicated Jungian Feminine editor and a clue track for Secrets and puzzles. Polish Group Foundations, Human Values, Kolb, Jungian Masculine and the archetype editor in place.

## Review coverage

I opened all 60 relevant entries from the live local Story Wizard. For the 38 shared questionnaires I inspected the default purpose, question list and review using sample text. I compared representative dedicated flows and layouts at 1132 × 931 and 390 × 844, and compared selected desktop dialogs at 1440 × 1000. These are authoring-flow observations. Alternate-purpose combinations, persisted saves, and a full assistive-technology audit are outside this review. Counts are per catalogue card, including both copies of Curious tales. The review uses the current Polished badges as the scope marker.
