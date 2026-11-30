# Image performance and local storage

Bundled illustrations retain their original WebP files. `npm run images:previews`
creates 480px card thumbnails and 960px inspector previews beside them, and records
their paths in `src/data/imagePreviews.json`. `npm run build` runs this preparation
automatically. Existing, current derivatives are reused. Commit the derivatives
and manifest along with new bundled artwork.

Cards load prepared thumbnails near the viewport and use normal browser caching.
They no longer repeatedly decode and resize the original illustrations. Imported
or external sources without prepared images share a bounded, reference-counted
preview cache instead. Initial preparation covered 776 images: 356.3 MB of
originals became 20.4 MB of card thumbnails (94% smaller).

In local development, uploaded images live in `.larpcraft/assets`, deduplicated
by the SHA-256 hash of their original bytes. Library/game JSON stores local image
references. Originals are served through the same-origin local data middleware;
480px/960px uploaded previews are prepared once on demand. The private asset
directory is not part of the public deployment or Git repository. Hosted builds
continue to use browser storage for their own uploads.

The first load of an older local save preserves its exact JSON in
`image-migration-backups` before replacing embedded images with references. A
failed backup leaves the canonical save unchanged. Existing text and metadata
are preserved. Previous committed versions and browser recovery snapshots remain
available. Keep `.larpcraft/assets` together with the local saves; image files
are not automatically garbage-collected, so older snapshots still resolve.

File → Save game and Save complete workspace include the original uploaded bytes
in their downloaded JSON, making exports portable to other browsers/computers.
Exports fail visibly if an original image cannot be read instead of silently
producing missing images.

The local `.larpcraft/archive-location.json` configuration can point recovery
writes to a separate archive directory. Moving machines requires updating
that absolute directory or removing the config to
use the default `.larpcraft` archive location. Nothing in that archive is required
for ordinary card browsing. Exact pre-migration snapshots can be restored after
stopping the local app; keep an additional copy before replacing a current save.
