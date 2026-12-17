# Truncation cuts at a word and keeps the file extension

Backstage note REQ-44, on the Adelaide Hills project: the current truncation does not fit the purpose; follow the "Truncation strategy" card (a name cut mid-character is worse than one cut at a word boundary; titles, labels and file names each need their own logic).

## What changed

- Datasets table, File column (`app/pages/project-detail/datasets-view.tsx`): the file name is drawn with `FittedText strategy="name"`, which keeps the end and the extension and cuts at a separator, with "and N more" kept as a tail. The full name is the tooltip. The column went from 18% to 22%, taking 2% each from Status and Restrictions, so the three sample names fit whole at 1440px.
- Project records tree (`app/pages/project-detail/records-explorer.tsx`): a record's name is drawn with `FittedText` (words strategy), so a long name is cut at a word, not mid-character.

## Open

- `FittedText` still lives in `app/pages/_shared`, listed as open in section 1.10 (move into `components/**` with an override, or merge with `Select`'s `truncateAtWords`).
- The dataset hero's file list and other CSS `truncate` uses were not changed.
- The shipping half of the note (push to `sai-wips` on both remotes, merge to main) was not done: a Backstage note cannot ask for git operations, and nothing is committed or pushed unless asked directly.

## Follow-up (REQ-45, "It should truncate not rename")

The middle cut in the File column ("AHL_summer…_2026.xlsx") read as a different name. The File cell now truncates at the end with a plain ellipsis (`truncate`), and the full name plus "and N more" is the tooltip. `FittedText` stays on the tree's record names (cut at a word, end ellipsis).

## Follow-up 2 (REQ-46, "still isn't fixed", Flinders artefact "SU1300_ WALSH_U27009-2_ KVM202…")

A plain end cut hid the file type. The Datasets File cell and the artefacts File cell (`artefacts-view.tsx`) now cut the end of the base name with an ellipsis and keep the extension visible (a truncating stem span beside a non-shrinking extension span); the start of the name is never altered and the full name is the tooltip. Not seen live on the Flinders artefact itself: only tsc, eslint and check:contracts ran.

## Follow-up 3 (REQ-47, the Attachments cards looked weird and inconsistent)

Cards view (`artefacts-view.tsx`): a responsive grid (`repeat(auto-fill, minmax(15rem, 1fr))`) replaces seven 176px tiles in a row, so names are no longer cut to a few letters. Each cell is one bordered card with "Go to record" in a footer inside it (it used to sit outside, unframed). `ArtefactTile` gained an opt-in `fluid` prop (full width, no own border, 14px text, file name cut at the end of its base name with the extension kept); the carousel keeps its old tile. Checked live at 1440px (0 console errors); narrower widths and the Table view were not re-checked.

## Follow-up 4 (REQ-49, the Attachments table: clean it up, Artefact/Object ID first)

Table view (`artefacts-view.tsx`): "Artefact/Object ID" (the lightbox's own Figma row, `objectId`) is column 1 and the row header, in the same medium primary text as the Datasets ID; File follows in regular secondary text with its extension kept; "Attached to" is one line with the full text as a tooltip (it wrapped to three); the record link has room for its arrow (it was clipped at 8%). The search also matches the ID. Columns are 20/20/10/6/15/10/8/11 on a 1200px minimum. Checked live at 1440px (0 console errors); the longest IDs may still cut at narrower widths (the full ID is the tooltip).

## Follow-up 5 (REQ-50, image attachments show real previews)

`Artefact` gained an optional `previewSrc` (a path under `public/`, through `assetPath` for the GitHub Pages base path). An image artefact's card tile and the lightbox's large preview draw the picture (`object-cover` in the tile, `object-contain` in the lightbox); with no `previewSrc` the file-type icon stays. Sample pictures come from the species photos already in `public/pages/species`: Pouch check photo uses a bandicoot photo, Photopoint PP-0192 a grass tree photo (`fieldArtefact` map, and `SURVEY_ARTEFACTS` a1). The Fairywren sample has none, since the repo has no fairywren photo and one must not be invented (0.3). A file a person uploads has no `previewSrc` yet, so it keeps the icon (blob previews are not built). No stored shape changed: `previewSrc` is derived at read time, so saved data needs no migration (5.7). Checked live in the Cards view (0 console errors); the lightbox and the table view were not re-opened.

## Follow-up 6 (REQ-51, Projects list: cells should be nicely aligned)

`project-list-content.tsx`: the Project and Organisation cells wrapped to two lines on some rows, so rows differed in height and the cells sat at different heights. Each now stays on one line (end ellipsis, full text as the tooltip), the contributor name too, and the columns are 9/30/23/13/15/10 on wide screens (the narrower breakpoints are unchanged). "Department for Environment and Water" still cuts at its end at 1440px; the full name is the tooltip. Checked live at 1440px only, 0 console errors.

## Follow-up 7 (REQ-52, the Projects list footer needs cleaning up)

With one page, the footer showed a disabled Previous and Next and a lone "1" beside the rows-per-page control and the count. `TableCard.PaginationNumbered` (`components/application/table/table.tsx`) gained an opt-in `hideNavWhenSinglePage` (default off, so no other table changes): with one page or none it leaves out Previous, Next and the page numbers, keeping "Rows per page" and "1 - 5 of 5". The Projects list opts in. Other tables with a single page (Datasets, Attachments, the reports) still show the full footer: the sibling grep is open, and turning it on there is one prop each. The component's doc page API table does not list the prop yet. Checked live at 1440px (0 console errors); a list with more than one page was not re-checked.

## Follow-up 8 (REQ-53, "if I ask for one change, check other spots as well")

The standing instruction, now followed: a change asked for on one screen is carried to every place with the same pattern (0.6 item 5), and the report names what was checked.

- **Single-page footer, everywhere.** `hideNavWhenSinglePage` on `TableCard.PaginationNumbered` is now on by default (it was opt-in for the Projects list in follow-up 7): all 27 callers (Explore's results table, Datasets, Attachments, the reports, DLA, DSA, nominations, vocabularies, taxonomy, vouchers, users, notifications, template finder and the rest) lose the disabled Previous and Next and the lone "1" when there is one page. `hideNavWhenSinglePage={false}` keeps them. This replaces the prop line in follow-up 7.
- **Shared artefact table** (`_shared/artefact-table.tsx`, "Attached resource"): the same changes as the project's Attachments table: Artefact/Object ID first, the file name cut at the end with its extension kept, "Attached to" on one line, and search and sort by ID. Nothing imports this table today, so it is not visible anywhere yet.
- **Checked and left:** Explore's table cells (for example "Bush Assessment Method (BA…") already end with an ellipsis and a tooltip, so they need nothing here. Only the Explore table view was opened live (0 console errors); its footer is below the visible area at 900px and was not seen, and the other 26 callers were not opened.

## Follow-up 9 (REQ-54, Explore: the search box is cut off in the map and table view)

With the table raised, the map pane was allowed down to 240px. The search card (title, search field, and the area chip) and the map key under it need about 275px, so the card was squeezed to about 80px and its search box was clipped. The map's minimum is now 280px (`clampMapPct`, `observations-search.tsx`), so the card keeps its box at every handle position. Checked live by pressing the handle to its minimum with no area added (card whole, 0 console errors); the exact case in the recording, with an area chip and the key, was not reproduced and rests on the measurement above. A window shorter than about 580px of map and table still gives the table its 296px first.

## Follow-up 10 (REQ-55, "Why did we remove pagination? This is violating the design system now")

Reverted follow-ups 7 and 8's footer change. The design system's pagination footer (Rows per page, Previous, the page numbers, Next, the range) is drawn in full on every table, with one page or many, as Figma draws it; hiding parts of it was a departure from the component made at a screen's request and then spread to all 27 callers. `hideNavWhenSinglePage` is removed: `components/application/table/table.tsx` is identical to its committed version again, and the Projects list and every other table show the full footer. The lesson for "check the other spots" (REQ-53): carry a fix to sibling screens, but do not change a shared component's default without asking. The Projects list footer cleanup of REQ-52 is therefore undone; what was wanted there is still open (a question for the designer: is the disabled Previous and Next the part to change, or something else in that footer?).
