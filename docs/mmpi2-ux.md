# MMPI-2 wizard UX rework

Source: the user-supplied `mmpi2-wizard-ux-review.docx`, prepared 17 November 2026. Its screenshots were proposals and its observations about the prior build were partly second-hand. The implementation keeps the scoring engine and existing character content intact while applying the review's control, navigation, feedback and persistence recommendations.

## Shared seven-step flow

1. Frame: name, role, medium, Gentle / Dramatic / Dark ceiling; blank, archetype or random start; named draft selection.
2. Body & Heart: body/health pad, tempo and mood segments, decision and problem-talk cards, one self-regard slider. Self-belief, approval and order sit in a closed fine-tune drawer.
3. Rules & Trust: authority/family/conscience scenes, impulse and moral-stance choices with strength, first-impression and criticism segments, trust/grievance pad.
4. Inner World & People: anger cards, social pad, belonging/thought/emotion controls, competitive style, and a separate current-state strip. Reality and cultural-role controls sit in a gated drawer.
5. Reveal & Mask: derived archetype with defining dimensions and source links; equally sized close-call choices; order-sensitive anger choice; seven equal mask cards. Selected mask children contain a labelled thickness/insight pad. Open Book hides inapplicable controls.
6. Details & Hooks: optional modifiers, facets, signature themes, fears, vice, wants, wounds and relationship tendencies. Every limited set has a count and explains its limit. Selected themes and stressors can be reordered with keyboard-accessible buttons.
7. Review: full generated text appears here, once. Each section has a source jump, regeneration action and Keep my text control. Direct dials and reset-to-derived remain in a disclosure. PDF, LARP and JSON exports are available here.

Quick form puts the same frame, all 29 behaviour rows, mask, optional detail and review on a single page. Up/down moves between behaviour rows, left/right chooses an anchor and U/Delete clears. Guided and quick modes share the exact draft. Named cast relationships continue to use the character canvas; type-chemistry overrides remain in Details & Hooks.

## Value semantics

The UX is an adapter around `mmpi2Wizard.js`. It does not change scale weights, classification, mask transforms, ceiling caps or original prompts.

- New drafts have no recorded behavioural inputs. Missing values score at 50, as the original engine already supports. Zero remains a valid chosen value.
- Three-way segments use 15/50/85; five-way segments use 10/30/50/70/90. Scene cards use their documented anchor values. Binary strength uses 35/20/5 or 65/80/95.
- The three behaviour pads each write two original inputs, snapping to fives. Named corners are buttons; arrows move the pad, Enter selects the midpoint and U clears both axes.
- `answerState` distinguishes chosen and suggested values. Unset is the absence of a value. Preset values are dashed suggestions; touching one confirms it. Counters show chosen, suggested and unset separately.
- Randomise unset only never changes chosen, suggested or protected values. It reports when no eligible values remain. Locks also preserve protected answers when applying a new preset.
- Fine-tuning and old saved values retain full numeric precision. A cap affects the derived result, with the original value retained. Quick-form options obey the reality cap too.
- Original direct-dial overrides remain supported. Review explicitly labels their presence and offers reset to behaviour-derived scoring.

Old drafts and character records are hydrated without changing any numeric inputs, custom text or profile scores. Their old step keys map to the nearest new step. Existing recorded values remain chosen because the prior version did not record whether a midpoint was touched; new drafts have explicit unset state. Earlier nine-domain notes remain available.

## Feedback and hierarchy

The side panel contains a leaning archetype, dimension bars, public-face markers and the last change. It contains no repeated personality summary. Before ten inputs are chosen or suggested, a blank-state explanation replaces the neutral chart. Reveal can still interpret a partially answered character, with remaining answers treated as typical.

Changes mark affected dimensions with arrows for two seconds. Mask-only changes explain movement in the public face. Storytelling names lead throughout; clinical names are available in focus/hover reference tooltips. The toggle reads Show numbers.

Group colours and symbols follow the review's families. Selected peers keep their fill and gain a white outline plus check mark. Archetype-to-dimension and mask-to-setting relationships receive the actual nesting. Sections remain peers. Only the main content area scrolls vertically; controls have no nested scrolling panels. All three closed-drawer behaviour layouts were checked at 1366×768 and on a narrow viewport. Expanded optional drawers and long authored content use the same main scroll area.

## Persistence and review protection

Drafts stay in the existing game-level local draft store, with names, timestamps, session/graph scope and resume steps. The footer shows the save time and remaining unset count. Starting a new draft first retains the previous one. Game file exports already include this store; these drafts are not confined to a temporary UI session.

`sectionLocks` protects text independently of behaviour locks. Typing into a section automatically keeps it; checking Keep on derived text snapshots it. Regenerate is disabled for kept sections, and the model helper also refuses to overwrite them. Unlocking permits explicit regeneration. Undo retains the last twenty in-session changes. Saving to an existing character uses the established append/revise mechanism.

## Verification

- Engine regression: both worked examples and all 39 archetype round trips remain unchanged.
- UX/component tests: initial unsets, old-draft hydration, chosen midpoints and zero, suggestions, locks, randomising, pad keyboard controls, seven-step navigation, close-call selection, conditional mask settings, counters/limits, protected text, named drafts, quick form and nested-character saving.
- Browser checks: library launch, all three behaviour layouts, mask keyboard control, review editing, save status, quick form, mobile layout and actual export downloads. Browser writes are intercepted during QA to preserve local user files.
- Contrast: every family hue exceeds 5:1 against both page and panel backgrounds (lowest measured: 5.29:1). Protanopia and deuteranopia simulations check all three behaviour screens; selection remains distinguishable by check and outline.

Final validation on 2026-11-17: 129 focused tests and the production build pass. Actual JSON and LARP-PDF downloads retain the kept summary; the printable card was rendered and visually checked. An isolated browser session verified the 29-row quick form, saving, visible draft time and the absence of horizontal overflow at 390px width. User game/library writes were intercepted throughout browser QA.
