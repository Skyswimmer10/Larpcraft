# Outdoor Mechanic Library

Open **Mechanics Collection → Outdoor**, from either the Mechanics Weaver or
the library's mechanics builder. Outdoor shares Board Games' cards, favorites,
adaptive four/five-column preference, left category filters and right editor.
The standalone Outdoor tab and category-card browser have been removed.

The full 99-page *Outdoor Game Mechanics Catalog* (12 November 2026) supplies
575 mechanics in 22 action families. Core actions, props, tested skills,
difficulty levers, safety notes and related game names are imported, along with
524 entries' external source links. The catalogue itself labels some material
as design additions. No completion rules or success conditions were invented.

`scripts/import-outdoor-catalog.py` extracts the PDF's tables and hyperlinks to
`src/data/outdoorCatalog.json`, verifying unique IDs and every family's count.
Migration upgrades the initial six examples once, preserves user-edited text
and images, and retains custom records and existing saved/game copies.

Source buttons replace the dropdown: **My Saved**, **Board Games**, **Outdoor**,
custom sources, and **Add Source**. My Saved combines saved mechanic trees and
explicitly saved mechanism copies across sources. Automatic action templates
and untouched built-in example trees are excluded. Existing legacy saved trees
remain available; their provenance is preserved.

**Save to My Saved** creates a separate reusable `mechStructures` record without
inserting anything or overwriting the catalogue. **Add to canvas** explicitly
inserts the edited mechanism. Outdoor props, safety, variations and source
metadata travel with each detached game copy. Existing inspector **Save to
library** operations also place an explicit copy in My Saved.

All 575 catalogue entries include ink field-sketch illustrations. The first ten
are RT1, RT2, BG1, BG3, CC2, PR1, PR3, RD1, SB1 and WL1. The next twenty are
CP1, PR2, RD2, SB2, SB3, WL2, WL3, KU3, GR1, TT2, HO2, HO3, BS2, PW2, PL1,
PL2, BG2, BG4, TT6 and CL11. The third batch adds RT4, RT5, CL5, PR4, PR5,
RD4, SB4, SB5, WL4, WL5, KU4, GR4, GR5, TT5, HO5, TR2, TX1, BS5, PL6 and PL7.
The fourth batch adds fifty more, spanning retrieval, coordination, relays,
construction, water challenges, lawn games, hidden information, puzzles and
checkpoints. The fifth batch adds another hundred illustrations for rope activities, balance,
blind guidance, relays, knots, lawn games, timing, tag and construction. The sixth batch adds two hundred more across the remaining physical games,
puzzles, construction and group experiences. The seventh batch completes the remaining 175 activities, including the rest of
the puzzles, tag games, construction tasks and group experiences. All illustrated IDs and filenames are listed in `src/data/outdoorArtwork.js`.
WebP assets live in `public/images/outdoor`;
full-resolution originals and generation prompts are kept outside the project.
See `output/imagegen/README.md` for the archive location. Prepared card thumbnails
and inspector previews are built with `npm run images:previews`; see
`docs/image-performance.md` for storage and portable-export details.
Library revisions 42 through 48 add the corresponding batches to existing entries
without images, preserving uploaded artwork, deleted activities and earlier
image removals. Subsequent loads preserve removal or replacement of any image.
