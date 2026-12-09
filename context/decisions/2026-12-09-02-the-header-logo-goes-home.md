# 2026-12-09 - The header logo goes Home

- **Dec 9 2026: The header logo goes Home.** The designer, in a Backstage note marking the Government of South Australia lockup: "Clicking this logo should take me back to home." The lockup in the shared header (`app/pages/_shared/app-header.tsx`) is now a link to `/pages/dashboard`, as the "Home" crumb is, keeping the role, with the product's focus ring and hit area. It is on every screen that has the header. The "BioData SA" wordmark is not a link (not marked), and the marketing page's own logo is unchanged.
- Verified: `tsc`, `eslint` on the file, `check:contracts`, and a browser pass (click goes Home from the DLA list, a project page and the BCM page; first Tab stop; no errors). Not committed.
