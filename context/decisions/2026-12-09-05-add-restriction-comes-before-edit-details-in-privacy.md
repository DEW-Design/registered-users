# 2026-12-09 - Add restriction comes before Edit details in Privacy and restrictions

- **Dec 9 2026: "Add restriction" comes before "Edit details" in Privacy and restrictions.** The designer, in a Backstage note on the section header: "i want add restriction button first then edit details". The two buttons in that header (`project-tab.tsx`) are swapped. Only this section has two; the others keep their one "Edit details". The section's own order in the header menu and the Add menu is unchanged.
- Verified: `tsc`, `eslint`, `check:contracts`, and a browser read of the Adelaide Hills page (buttons read "Add restriction", "Edit details", no errors). The spacing between the two is unchanged. Not committed.
