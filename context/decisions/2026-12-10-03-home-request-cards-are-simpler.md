# 2026-12-10 - Home request cards are simpler

- **Dec 10 2026: Home request cards are simpler.** The designer, on "Your requests": "Can we simplify this as well? Visually? /refine-prompt". Refined to: fewer marks, the same information.
- **What changed (`home-dashboard.tsx`):** a card with steps has no icon tile (the title says what it is, 2.12), no divider and no progress bars; its steps are one wrapping line, each with its date (tick done, semibold current, grey "Next:"). Each card went from about 166px to 86px at 1440. `TaskItem` without steps (the DLA, DSA and nomination list banners) is unchanged.
- **Copy:** the nomination's "Reviewed by the sensitive species panel." is gone (it repeated "Panel is currently reviewing"), its outcome line is "Accepted or returned for more information", and the DLA's date line lost its full stop.
- **Principles:** say less; tell the truth (every date kept). **Open:** the status badge and the "Approved by DEW" step still say the same thing twice; the badge was kept as the at-a-glance status.
- **Verified:** Home at 1440 and 390, no sideways overflow, zero console errors; `tsc`, `eslint`, `check:contracts` clean. Not committed.
