# 2026-12-10 - Privacy does not fold with no restrictions

- **Privacy does not fold with no restrictions.** The designer, with a recording (REQ-24): "privacy and restriction accordion feels really weird. Can you please look into this?" With no restrictions the chapter opened to the sentence it already showed closed, which only moved about 15px down and back.
- **What changed:** `FoldedChapter` takes `foldable` (default true). Privacy and restrictions is not foldable while it has no restrictions and nothing is being added: title, "Add restriction" on its row, and the sentence, with no toggle or chevron. Adding a restriction makes it a folding chapter, open on the form; Cancel returns it.
- **Principles:** make it obvious (a control that reveals nothing is not offered).
- **Verified:** `/pages/bcm-site`: no toggle, 121px; Add restriction opens the form (643px); Cancel returns to 121px. A project with restrictions still folds. Zero console errors; `tsc`, `eslint`, `check:contracts`. Not committed.
