# MMPI-2 Character Wizard v2

Replaces the former nine-domain reference with the fictional character framework in the user-supplied `MMPI2_Character_Creation_Wizard_Framework_v2.pdf` (47 pages, November 2026). The reference ID remains `mmpi2CharacterProfile` so existing framework placements still resolve. The old domain content and renderer are removed.

## Content and flow

- Ten scales with storytelling names, five bands, hidden strengths and stress tells. Scales 5 and 0 are flavour only.
- All 39 gallery choices: 23 two-point patterns, four triads, eight spikes, four special profiles. 7-9 is marked as a composite.
- Seven shared steps: Frame, Body & Heart, Rules & Trust, Inner World & People, Reveal & Mask, Details & Hooks, Review. Begin blank, from an archetype, or by randomising unset inputs. A one-page Quick form offers the same inputs. Ten direct dials remain available under Review; archetype intensity presets remain in Frame.
- Seven masks, thickness, insight, slipping, Buried Watcher, unreliable flavours and late unravelling.
- Five PSY-5 modifiers with persistent overrides, 15 content themes (up to three selected), 31 facets, three optional fears and hidden/admitted vice.
- Hooks, the symmetric 9×9 relationship table with per-type overrides, and editable personality, mask, stress, conflict, relationship, play-note and arc sections.
- JSON, printable PDF and a compact LARP sheet. These are character-writing outputs, never psychological assessments.

## Scoring and source ambiguities

The source's clinical weights, modifier weights, anger adjustments, state lift, ceiling rules, mask transforms and ordered classifier are encoded directly. Rounding uses Python's ties-to-even to reproduce both worked examples, including Aurel's 36.5→36 and 52.5→52. Clinical means are clamped only after card/state adjustments. Non-Extreme B22 is effectively capped at 60; stored original values remain intact.

Classifier order: FLOAT, WNL/LOW/PILLAR, spike, library triad, defined pair, blend. Exact ties use the strongest weighted input then the source's narrative priority. Pair keys are unordered; ranking order remains in `code`. Reality-loss wording and Sc6 require both the Extreme ceiling and a corresponding scale at least 80. Source card text is filtered accordingly. The Everyday ceiling caps clinical, public and modifier scores at 74.

The document mentions `CONTENT_DERIVE`, `resilience()` and `habit_risk()` but does not supply their coefficient table or implementation. The following explicit design adaptations fill those gaps; they are not official MMPI scoring:

`weighted(inputs, weights, gain) = 50 + gain × Σ(weight × (input−50)) / Σ|weight|`.

| Derived value | Input weights / calculation |
| --- | --- |
| ANX | B08 .7, B19 .3, B29 .3; gain .8 |
| DEP | B04 1, B10 .5, B23 .3; gain .8 |
| HEA | B01 1, B02 .5; gain .8 |
| WRK | B10 .5, B08 .5, B29 .7, B11 .2; gain .8 |
| TRT | B16 .4, B20 .6, B10 .4, B29 .4; gain .8 |
| FRS | 50 + .3 × (B08−50) + 7 per selected fear, up to three |
| Resilience | B10 −1, B19 −1, B29 −1, B08 −1; gain .8, clamp 0–100 |
| Habit risk | B13 1, B11 .6, B03 .4, B14 .4; gain .8; +10 for a selected vice |

Facet means use the source's input weights with gain .8. Where the source only says “+ anger card”, Hy5 receives +8 Even Keel/Slow Burn, +15 Pressure Cooker, −5 Short Fuse, zero Cold Steel; Sc5 uses the opposite adjustment. Facet explanations use behaviour wording instead of diagnostic labels. These optional outputs can differ from the PDF's illustrative facet and content numbers.

The PDF offers a Subtle triad preset without a third score, while its classifier requires the third score to be at least 65. Triads therefore start at Marked and disable the Subtle preset. Dials can still be edited independently. Selecting a card seeds modifier means from its constituent scales and at most three source-suggested chips.

Both paths retain a single profile. After selecting a card or directly editing dials, subsequent behavioural edits apply changes in the weighted profile to those retained scores. Signature edits in Path A are bounded at ±5 points per edit. Switching paths itself never recomputes or erases the profile. Changing the ceiling clamps the derived output without destroying higher stored dials. The JSON export includes dials, modifier baselines and overrides as well as inputs so that it reproduces the exact profile.

## Persistence and compatibility

Drafts use the existing local wizard-draft store, scoped by graph, target and saved session. Saved characters and library templates retain `narrativeWizard.mmpi2Draft` and `summaryFormat: mmpi2-prose`. Saving to an existing character uses the existing append/revise mechanisms so unrelated character inputs, story text, geometry and identity are preserved.

Old nine-domain sessions are not translated into invented slider values. Their original answers and summary remain in `legacyAnswers` and `legacySummary`, are available in the wizard, and remain in the saved output. Existing saves on disk are not migrated or deleted.

## Verification

Engine tests cover the two exact clinical worked profiles and Aurel's public-face transformation; all 39 prefill/classifier round trips; tie, blend, spike, triad and special rules; ceiling and wording gates; seeded mask noise; symmetric relationships; editable prose and modifier overrides; save/resume and library persistence.

Component tests cover gallery → mask → edited review → game/library save, closing and reopening drafts across paths, saving inside a nested graph, and retaining older notes. Browser checks use intercepted write requests so QA never changes the user's local game or library files.

Validation on 2026-11-17: all 116 scoped tests passed and the production build passed. The full suite passed 897 of 900 tests; its three failures are the older inline-image assertions in `characterProfilePersistence`, `groupProfilePersistence` and `researchPersistence`, which now receive `/api/local-assets/…` references after the earlier image-storage changes. No image-persistence code was changed for this task. Browser checks verified catalogue launch, both paths, narrow-screen layout, saving, JSON download, a two-page full PDF and a one-page compact LARP sheet. Downloaded PDFs were rendered and visually inspected.

## UX rework

The 2026-11-17 rework follows the user-supplied `mmpi2-wizard-ux-review.docx`. See [mmpi2-ux.md](mmpi2-ux.md) for control mappings, explicit unset/suggested state, keyboard behaviour, named drafts, protected review sections and verification. Scoring and the code library are unchanged.
