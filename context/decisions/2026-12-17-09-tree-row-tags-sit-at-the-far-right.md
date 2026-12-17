# 2026-12-17 - Tree row tags sit at the far right

- **Dec 17 2026: Tree row tags sit at the far right.** Backstage note (REQ-19): "Names could be long, why not move the tags to the far right now? where the ids were originally?" Principles: 2 (one thing first: the name), 9 (craft: a column that lines up), 7 (a long name).
  - **What changed.** The type tag (and the BCM tag on the project row, and the flag marker where a record has flags) is in the tree item's `action` slot at the far right, where the ID was; the name takes the rest of the row and is cut with an ellipsis, its full text the tooltip. `rowLabel` and `rowAction` in `app/pages/project-detail/records-explorer.tsx`. This replaces the tag-beside-the-name arrangement of `2026-12-17-07` and `-08` (the ID stays off the row).
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: normal rows (tags right-aligned in one column) and a forced 90-character site name (cut, tag in place). Not exercised: flagged rows, occurrence and observation rows, narrow widths.
  - **Open.** On a short name the tag is far from it (a gap, as the ID was); that is the price of a column.
