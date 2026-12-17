# 2026-12-17 - Every record's header strip has a Type, not only events

- **Dec 17 2026: Every record's header strip has a Type, not only events.** Backstage note (REQ-28), with a picture of an observation's header strip showing the ID alone: "There needs to be a level of consistency, should have id and type = observation". Principle: 3 (one system: every record's strip carries the same facts).
  - **What changed.** `RecordHeaderMeta` shows Type for every kind, worded as the tree's tag is: an event its type ("Site"), an occurrence or observation its kind first ("Observation-Non-biotic", `typeLabel`). `app/pages/project-detail/record-header-meta.tsx`.
  - **Verified.** `tsc`, `eslint` clean; live: OB00601 shows "ID OB00601 | TYPE Observation-Non-biotic", 0 errors. Not exercised: an occurrence, a new record's strip (Type, then Parent), the full view.
  - **Open.** The eyebrow also says "Observation-Non-biotic", so the same words appear twice in the header; whether the eyebrow should drop its type is the designer's call (4.3).
