# Tree view: chevron hover

**Status:** built in this edition (user testing, `registered-users`), not yet in the design system's doc site or Figma. This file is the spec to take to both: the doc page (template order: Playground, Variants, API, Usage, Figma, CONTRACTS 5.3) and the Figma component. **Component:** `components/application/tree-view/tree-view.tsx`. **Asked for by the designer, 1 Dec 2026:** "on hover, if we can get the hover only on the icon, that would be better - no?"; "this icon hover change needs to be documented to be added to the design system."

## What it is

The expand and collapse chevron of a tree row has a hover of its own. While the pointer is on the chevron the **row does not light up**: the chevron shows a soft rounded fill, which says what pressing it does (open or close the branch). Pointing at the rest of the row lights the row, as it always did, which says that pressing it chooses the record. Before this, the row lit as a whole when the pointer was on the chevron, so the two actions looked like one.

It is opt-in: `<TreeView chevronHover>`. Off by default, so every existing tree is as it was (CONTRACTS 1.6).

## States (the Variants section of the doc page)

| State | Row | Chevron |
| --- | --- | --- |
| Rest | no fill (selected: gray-50 fill) | no fill, gray-500 icon |
| Pointer on the row, not on the chevron | gray-50 fill (selected: gray-50 stays) | no fill |
| Pointer on the chevron | **keeps its resting fill** (none; selected: gray-50) | **gray-50 fill**, 28 by 28, 6px radius |
| Keyboard focus on the row | focus ring on the row, as before | unchanged (the chevron is not a tab stop of its own: the row's arrow keys open and close it) |
| Disabled row | 50% opacity, as before | no hover |
| Drop target while dragging | secondary fill and 2px ring, as before | no hover change |

Measured live (registered user, 1440 wide), over a row's label then over its chevron: row fill rgb(248, 248, 247) then none; chevron fill none then rgb(248, 248, 247); chevron box 28 by 28.

## Anatomy and measurements

- **The chevron's box:** the 16px icon with 6px of padding all round, 28 by 28 (the ghost control of CONTRACTS 2.16: `ghost-fill`, 6px of padding and an equal negative margin, so the icon sits exactly where it sat and nothing moves). Radius 6px (`--radius-md`, `rounded-md`).
- **Its colour:** `bg-secondary` (`--ui-bg-secondary`, gray-50, #F8F8F7), the same as the row's own hover, so the chevron's fill is the row's hover shrunk to the icon. Icon `text-fg-quaternary` (gray-500), unchanged. 150ms colour transition.
- **Target:** unchanged, 40px with a mouse and 44px on touch (`hit-area`, 2.16); the 28px fill is what is drawn, the target is larger and invisible.
- **The row while the chevron is hovered:** it keeps the fill it has at rest. Written as `has-[[data-tree-chevron]:hover]`, so it needs no state in React and works with pointer, not with touch (there is no hover on touch).

## API (from the real interface)

| Prop | On | Type | Default | What it does |
| --- | --- | --- | --- | --- |
| `chevronHover` | `TreeView` (root) | `boolean` | `false` | The chevron has its own hover fill and the row does not light up while the pointer is on it. |

Nothing else changes: `TreeView.Item`, `TreeView.ItemContent` and every other prop are as they were. The chevron button carries `data-tree-chevron` (what the row's rule keys on).

## Usage

- **Use it** where a row has two different presses: the chevron opens a branch, the row chooses a record (the project's records tree). A tree where pressing the row also opens it has no second action to tell apart and does not need it.
- **Do not** add a hover to a chevron without it (the row would light too and say two things at once), and do not give the chevron a colour of its own: it is the row's hover colour.
- **Used by:** the project's records tree (`app/pages/project-detail/records-explorer.tsx`). **Not used by:** the taxonomy list (`tx-v2-list.tsx`) and the role form's department tree (`um-forms.tsx`); they were not asked. Say if they should.

## Figma

Not linked. The component's hover states need a frame in the Tree view component set: add a "Chevron hover" variant (row at rest, chevron filled gray-50, 28 by 28, 6px radius) beside the existing row-hover variant, and the same on a selected row. Nothing is drawn or linked here (CONTRACTS 0.3); the node is for the designer to give.

## Found while writing this (not changed)

The tree's drop-target state uses `bg-secondary_hover`, which `app/globals.css` does not define, so the class draws nothing (a no-op, CONTRACTS 0.2 / 2.1). The drop target still has its 2px ring. Needs either the utility to exist or the class to change.

## Port to the parent (`sai-wips`)

Files: `components/application/tree-view/tree-view.tsx` (the `chevronHover` prop, the chevron's classes, the two `has-[...]` row rules) and `app/pages/project-detail/records-explorer.tsx` (one prop on the records tree). Decision: `context/decisions/2026-12-01-19-the-records-tree-hovering-the-chevron-lights-only.md`.
