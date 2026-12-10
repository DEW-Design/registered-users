# 2026-12-09 - The nomination quick action is hidden on Home

- **Dec 9 2026: The "Sensitive species nomination" quick action is hidden on Home.** The designer, in a Backstage note marking the button: "Let's hide this button". Only that button is gone from Quick actions (`app/pages/_shared/home-dashboard.tsx`). Nominations are still reached from the rail, the Add menu and "Your requests". The admin dashboard's Quick actions had no such button.
- Verified: `tsc`, `eslint` on the file, `check:contracts`, and a browser pass on `/pages/dashboard` (two quick actions left, no errors). Not committed.
