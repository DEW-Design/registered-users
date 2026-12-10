# 2026-12-10 - On this page is spaced by section

- **Dec 10 2026: On this page is spaced by section.** The designer, marking the project page's "On this page" list: "Let's improve the spacing for this ToC bit here." Every link was a 40px row, sections and the cards under them alike, so nothing but the indent said which cards belonged to which section.
- **What changed (`project-tab.tsx`):** rows are 32px and touch within a section; 12px stands between one section's group and the next (the groups' pitch is 44px against 32px inside). A touch screen keeps 44px rows (`pointer-coarse:min-h-11`). A label long enough to wrap has 4px above and below. Type, colour, indent and the active bar are unchanged.
- **Hit area (2.16):** the rows are stacked edge to edge, so with a mouse they are capped at 32px, as column 2's tabs are; they are not extended over each other.
- **Verified:** measured at 1440 with a mouse (all nine rows 32px, 44px pitch between groups) and at 1366 with touch emulated (all 44px), no sideways scroll in the list, zero console errors; `tsc`, `eslint`, `check:contracts` clean. Not committed.
