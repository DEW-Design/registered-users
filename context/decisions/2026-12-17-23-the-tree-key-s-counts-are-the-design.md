# 2026-12-17 - The tree key's counts are the design system's number pills

- **Dec 17 2026: The tree key's counts are the design system's number pills.** Backstage notes (REQ-34, a picture of the key with plain bold numbers: "Number pills, please."; REQ-35: "Make sure you look at the design system"). Principle: 3 (one system). Continues `2026-12-17-22`.
  - **What changed.** Each count in `KindShapeLegend` is a `Badge` (size sm, gray) with the same near-round shape as a tab's count (`min-w-5 justify-center py-1 tabular-nums`, copied from `Tab badge`, `components/application/tabs/tabs.tsx`), not bare text. No component under `components/**` changed. `app/pages/_shared/record-shapes.tsx`.
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: pills "3", "53", "73".
  - **Open.** The "129 records" total at the left is still text; a pill there would repeat the tab's "129".
