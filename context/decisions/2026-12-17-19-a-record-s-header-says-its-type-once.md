# 2026-12-17 - A record's header says its type once and drops the empty photo tile

- **Dec 17 2026: A record's header says its type once and drops the empty photo tile.** Backstage note (REQ-30), a picture of the full view's header: "This is extremely messy. Let's /emil-design-foundations this bit." Principles: 1 (say less), 2 (one thing first).
  - **Findings.** A grey tile holding one dot (the species photo's fallback) said nothing; the type was written twice ("Occurrence-Population" in the eyebrow and in the strip's Type); the pager was squeezed into the eyebrow; the eyebrow, the name, the strip and the actions made four competing lines.
  - **What changed.** The photo shows only where there is a real one (`speciesImage`), no fallback tile. The eyebrow is gone: the kind's shape leads the name, as in the tree, and the type is the strip's Type, once. The pager moved to the strip's row, beside it. The side panel's record header has the same change (the sibling grep, 0.6 item 5). `record-full-view.tsx`, `record-panel.tsx`.
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: an occurrence in the full view. Not exercised: the panel header after the change, an event, a record with a photo, a new record, editing.
  - **Open.** The project's header still has its "Project" eyebrow (it has no Type fact); whether it should lose it too.
