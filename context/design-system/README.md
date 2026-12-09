# Design system changes made in this edition

Changes made here to a design system component (or to what a component draws) that the design system's doc site (in the parent, `sai-wips`) and Figma do not have yet. One file per change, in the doc page's template order, so it can be copied across; the row says where it stands. The dated history is `context/decisions/`; the port of the code is `context/parent-sync.md`. This file is the one place to see what the design system still owes a doc page or a Figma frame for.

| Change | Component | Spec | Doc page | Figma |
| --- | --- | --- | --- | --- |
| Chevron hover: the chevron has its own hover and the row does not light up | `TreeView` `chevronHover` | [tree-view-chevron-hover.md](tree-view-chevron-hover.md) | to write in the parent | no frame |

## Changes made on 1 Dec 2026 that have no spec yet

Each is in its decision file with what changed and how it was measured; they need the same write-up (states, measurements, API, usage, Figma) before they go to the doc site.

- A warning and an error alert read in their own colour (title 800, text 700; four `--ui-text-alert-*` tokens), and a link action in a warning or error alert takes the alert's colour: `AlertFullWidth` (`2026-12-01-07-*`). The brand alert's own text colour is `2026-12-01-01-*`.
- A pill at the far right of a list row: `SelectItem` `pill` (`2026-12-01-06-*`).
- Tighter table cells: `EmbeddedTable` `compact` (`2026-12-01-03-*`; a shared page component, not a design system one).
- Leave out the radius of a coordinate point: `GeoExtentPicker` `hideRadius` (`2026-12-01-15-*`; a product component).
- The "here it is" highlight is a rounded panel behind the content: `flashElement`, a pattern more than a component (`2026-12-01-12-*`).
- The connected list of an audit log: `Timeline` and `TimelineRow` (`2026-12-01-20-*`; a shared page component).
