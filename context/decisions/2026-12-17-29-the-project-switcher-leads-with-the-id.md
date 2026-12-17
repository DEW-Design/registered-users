# 2026-12-17 - The project switcher leads with the ID

- **Dec 17 2026: The project switcher leads with the ID.** Backstage note (REQ-41), a picture of the "Projects" switcher in the breadcrumb, each row "Name BD-5039" with the ID after the name in grey: "Let's make this better: ID first, then name." Principles: 3 (every list leads with the ID, `CONTRACTS 4.2i`; an identifier before its name takes a hyphen, 2.3).
  - **What changed.** Each row reads "BD-5039 - Adelaide Hills Bushland Survey" (the contract's own example form), the ID no longer a grey tail, and the list is in ID order since the ID leads. Search finds by ID or name. `app/pages/_shared/project-switcher.tsx`; no component changed.
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: the open switcher on the BCM project (five rows, the current one ticked, the long name cut with an ellipsis), and typing "5137" leaves one row.
  - **Open.** The other record switchers still lead with the name and put the ID after it (nominations, controlled vocabularies, users, roles, permissions, notifications). Not changed, since the note was about the project switcher; say if they should follow (0.9).
