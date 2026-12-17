# 2026-12-17 - Tree rows cut a long name and drop the ID

- **Dec 17 2026: Tree rows cut a long name and drop the ID.** Backstage note (REQ-18): "What if the names were really long? We can't control that. I think the ids on the right, we need to weigh the viability of whether it's important enough to be there." Principles: 1 (say less), 7 (every state: a long name).
  - **Decision: the ID leaves the tree row.** It is the first fact in the panel's header strip, the table's first column, and is found by the tree's search, so on the row it only took the room a name needs (4.3). The flag marker stays at the right where a record has flags.
  - **Long names.** A row is the name, cut with an ellipsis and its full text as the tooltip, then the type tag, which is never cut (`rowLabel`, `app/pages/project-detail/records-explorer.tsx`). Before, a long name pushed the tag and ID out of the row.
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: normal rows, and a site name forced to about 90 characters (cut with an ellipsis, the SITE tag in place). Not exercised: a flagged row, the add preview row with a long type, narrow tree widths, touch (no hover tooltip).
  - **Open.** Someone who knows a record by its ID only sees it by selecting it or by searching; if that is missed, show the ID on hover or on the selected row only (0.4).
