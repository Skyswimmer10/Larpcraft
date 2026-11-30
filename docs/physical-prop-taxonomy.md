# Physical prop taxonomy

Applies to Items & Gadgets game instances and Physical library item templates.
Narrative Story Items retain their separate fictional classifications.

Each physical item has one primary functional category in `type`:

| ID | Label | Examples |
| --- | --- | --- |
| `wearable` | Wearables & Costumes | Hats, coats, wigs, masks |
| `electronics` | Smart Tech & Electronics | Smartwatches, sensors, NFC/RFID tags, digital keys |
| `tool` | Tools & Active Gear | Flashlights, drills, swords, flares |
| `key` | Physical Keys | Mechanical door and padlock keys |
| `document` | Documents & Clues | Books, printed maps, notes, stickers |
| `currency` | Currency | Game tokens and real money |
| `consumable` | Consumables | Snacks, drinks, single-use supplies |
| `prop` | General Props | Boxes, ropes, planks, flags, balls, cones |

Choose the category by its main use in this game; for example, a smartwatch can
be Electronics while a flashlight is Active Gear. The independent optional
`interaction_type` is `active`, `passive`, or empty/absent (unspecified).

Currency can additionally store `currency: { kind, origin, name, denomination }`.
`kind` is `in-game` or `real`; `origin` is `local` or `foreign`. Both may be
unspecified. Name/issuing place and denomination are optional text. These fields
describe the prop; they do not implement balances, quantities or exchange rates.
Switching categories hides currency controls but retains their values.

Availability, build progress, placement, assignments and sensor battery readings
remain in their existing fields. They are independent of the category. Game
filters combine category, interaction, availability and placement; search also
matches holder names and currency details. The Physical library supports category
and interaction filters alongside search.

## Existing saves and interchange

`itemTaxonomyVersion: 1` marks the one-time migration in each store. Legacy
`artifact` and `status` become `prop`, `gadget` becomes `electronics`, and `clue`
becomes `document`. Mechanical keys retain `key`; legacy access items explicitly
described as NFC/RFID/magstripe/digital keys become Electronics. Known demo items
have specific corrections (e.g. the UV torch becomes Active Gear). An attached
pickup sensor alone does not classify an otherwise mechanical key as Electronics.

Custom category IDs remain supported. Existing item IDs, media, descriptions,
template references, assignments, sensor requirements and mechanics links are
retained. Deleted categories are not reintroduced on subsequent migrations.

Game CSV adds `interaction_type`, `currencyKind`, `currencyOrigin`, `currencyName`
and `currencyDenomination`. Importing older CSVs without these columns preserves
the new metadata on existing records. Saving an item as a template and importing
a template both copy classification metadata; currency objects are independent.

## Inspector and relations

The editable name leads, followed by category, display code/SKU, compact image,
build status and Description. The formatted code defaults to slash-separated
internal ID text; editing it never renames the internal record ID or breaks links.
Origin, crew prop notes, lore and placement are absent from the physical inspector.
Older stored values remain preserved for compatibility; new narrative writing
belongs to linked Story Items.

Optional construction/logistics details live in `physicalDetails[category]`.
Category changes preserve each category's existing details. Electronics alone
shows sensor requirements, alongside power, connectivity and payload fields.
Other categories expose fit/care, handling/reset, locks/copies, print assets,
currency counts, food stock/dietary information, or storage footprint/quantity.
CSV carries these details as JSON and templates copy them independently.

Story links update the existing narrative Story Item's `itemId`, including nested
Story Items, instead of creating a second source of truth. Multiple story items
may represent the same physical prop. Reusable mechanics retain `mechanicIds`;
game actions use located `mechanicalActionRefs`. Game-action references are not
copied into cross-game library templates. A floppy-disk button on each game item
card and the inspector footer both create a reusable Physical-library template.

Physical locations optionally carry `category` (`indoor`, `outdoor`, or custom).
The category remains independent of street-map/schematic view mode. Location CSV
uses `description` for the existing `notes` text and accepts legacy Notes imports.
Cover and schematic uploads are compact; sensors/items remain visible in the
inspector. Map marker colors distinguish narrative, groups, hardware and props;
their icons identify the linked entity subtype.

Street-map navigation uses arrow keys while the map has focus, middle-button
hold/drag, and wheel zoom around the cursor. Middle dragging previews the camera
locally and saves it once released. The compact Set Coordinates dialog accepts
decimal latitude/longitude, centers on Enter, and returns keyboard focus to the
map. Typing fields and room-schematic navigation retain their existing behavior.

Street-map markers, labels, zones and arrow endpoints store geographic anchors
and follow the camera by default. Existing overlays acquire anchors at their
current positions without adding an undo entry. Space toggles the selected
overlays between map-anchored and screen-fixed positions; repinning preserves
their visible positions. Direct left-button marker dragging remains available.

Box select works on both map modes. Shift extends the selection; Delete removes
selected overlays, and Ctrl C / Ctrl X / Ctrl V copies, cuts and pastes them with
fresh overlay IDs. The linked game entities remain intact. The info icon above
the map reveals the controls on hover or keyboard focus, hiding them on exit.
