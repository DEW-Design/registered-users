# 2026-12-17 - The sibling pager moves to the path bar

- **Dec 17 2026: The sibling pager moves to the path bar.** Backstage note (REQ-31), a picture of the "< 1 of 13 >" pager floating beside the facts strip: "Need a better position for this, please." Principles: 5 (it is wayfinding: where am I among these, how do I step), 1 (it was a fourth thing in the header).
  - **What changed.** The pager is at the right of the path bar, beside the full-screen control, in the full view and in the side panel (`record-full-view.tsx`, `record-panel.tsx`; `sibling-pager.tsx` comment). The header is the name, the actions and the facts strip.
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: an occurrence in the full view, "1 of 13" at the top right. Not exercised: stepping with the chevrons, the panel on its own, a narrow width.
