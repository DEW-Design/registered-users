# 2026-12-17 - The tree's key carries the count of each kind

- **Dec 17 2026: The tree's key carries the count of each kind.** Backstage note (REQ-33), a picture of the records tree's toolbar ("129 records", the Event / Occurrence / Observation key, the expand toggle): "Can we improve this, please?". Principles: 1 (say less: a key that only names shapes the tags already name earns nothing), 6 (the first look says what the project holds).
  - **What changed.** The key's entries carry their count ("Event 3, Occurrence 53, Observation 73"), so it is a key and a summary in one line. The counts follow the search and filter (a search for "Genista" reads 0, 1, 1, with "2 of 129 records match" at the left). `KindShapeLegend` gets an opt-in `counts` prop (`_shared/record-shapes.tsx`, 1.6: no other caller changes); the tree passes the matched records' counts (`records-explorer.tsx`).
  - **Verified.** `tsc`, `eslint` clean; live at 1440 wide, 0 console errors: with nothing searched and with a search.
  - **Open.** The "N records" total is the sum of the three and could go; kept because it is the line a filter rewrites ("N of M match"). The project row is in none of the counts, as before.
