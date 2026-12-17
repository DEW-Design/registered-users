# Agent patterns

How the coding agent approaches design work in this project, written by Backstage after each request.
The reasons are the agent's own account, summarised. Backstage rewrites this file, so keep your own notes elsewhere.

## Recurring

- Logs each design decision in a decision file and a sync table as it goes. (seen 70 times)
- Checks its result in a real browser, including other screens that share the same component. (seen 59 times)
- Leaves out unrequested changes that would affect other screens, and says so. (seen 28 times)
- Reuses an existing design system component instead of building a new one. (seen 26 times)
- Measures pixel positions in the browser before and after a layout change. (seen 19 times)
- Applies a change to every screen that shares the field so the forms stay consistent. (seen 16 times)
- Keeps older data and editors working rather than converting them, and flags the gap. (seen 7 times)
- Takes an ambiguous request literally, then flags the odd result and asks if it was meant. (seen 5 times)

## By request

### 2026-12-17, Restore table pagination to design system version

- Asked: Why did we remove pagination? This is violating the design system now
- Screens: /pages/dla
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at the shared table component for the prop it had added to hide the pagination footer, named hideNavWhenSinglePage. It also checked a screenshot of the Projects list.
- Found: Earlier follow-ups had changed the shared design system table so the footer could be hidden when there was only one page. That change was on by default, so it reached all 27 tables.
- Chose: It restored the full pagination footer on every table and removed the prop. The table component is now identical to its committed version. It logged the revert in the decision file and added a sync row saying not to port that prop.
- Why: It agreed with the designer. It had changed a shared design system component to suit one screen and then spread that change to every table.

### 2026-12-17, Fix cut-off search box on Explore

- Asked: See the top left search box getting cut off? Please see this and fix.
- Screens: /pages/observations
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at screenshots, then searched the code for the map pane's minimum height and resize handle. Search terms included mapHeight, minMap, splitter, drag, max-h, clampMapPct, mapPct, and the text "Search the map".
- Found: The map pane could shrink to 240px when the table was dragged up. The search card (title, search box, area chip) plus the key needs about 275px, so the box got clipped.
- Chose: It raised the minimum map height from 240px to 280px in the Explore search page. It then pressed the map/table handle to its minimum in the browser and checked the card showed whole.
- Why: The card needs about 275px, so a 280px floor keeps it fully visible. It said this rests on its measurement, since it did not reproduce the exact case with an area added and the key showing.
- Did not check: It did not reproduce the designer's exact case, with an area added and the key showing. It said it had measured this but not seen it.
- Corrected afterwards: An earlier change hid the pagination footer on single-page tables in the shared table component. That broke the design system on all 27 tables. It is now reverted.

### 2026-12-17, Clean up the Projects list footer

- Asked: Needs needs to be cleaned up
- Screens: /pages/dla
- Looked up before changing: design system, contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked for the numbered pagination footer component, searching for PaginationNumbered, and checked the component rules file and the table code around the footer.
- Found: With only one page, the footer showed a disabled Previous button, a disabled Next button and a lone page number 1, next to the rows per page and the count.
- Chose: It added an opt-in option on the shared numbered pagination footer that hides the page navigation when there is one page. It turned the option on only for the Projects list. The footer now shows just Rows per page and the range count.
- Why: The buttons and the lone 1 do nothing with a single page. Making the option off by default meant no other table changed. The Datasets, Attachments and reports tables keep their full footer.
- Did not check: It did not check a Projects list with more than one page, so it did not see the footer when navigation should appear. It also said the component's doc page was not covered.

### 2026-12-17, Align cells in Projects list

- Asked: Cells should be nicely aligned. We ned to fix this.
- Screens: /pages/dashboard
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked for the Projects list table code, searching for 'Organisation', 'Search ID, name, organisation', 'Table.Head' and 'Table.Cell', and for the column width definitions (COL).
- Found: The Projects list lives in one shared content file. Its Project, Organisation and Contributor cells wrapped to two lines, so some rows were taller than others. Column widths were set as percentages per breakpoint.
- Chose: It kept the Project name, Organisation and Contributor cells to one line each, with the full text on hover. It also rebalanced the wide-screen column widths to 9/30/23/13/15/10 and left narrower breakpoints alone.
- Why: It read 'nicely aligned' as the uneven row heights caused by two-line wrapping. It said so and asked the designer to say if they meant something else, such as vertical alignment inside the cells.

### 2026-12-17, Clean up table, put ID first

- Asked: Let's clean up the design of the table as well - Also, artefact/object id should be column 1.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the Attachments table in the artefacts view defines its columns, and where the object ID lives. It searched for objectId, sort keys, and recordLabel.
- Found: The table is in the artefacts view. It had the title column first. An object ID field already existed in the data. Search only covered file, record and who added it.
- Chose: Made Artefact/Object ID column 1 as the row header, with File after it. Tidied the rows: File in regular weight with its extension kept, Attached to on one line with full text on hover, and Go to record no longer clipped. Search now matches the ID and the placeholder says so. It widened the ID column twice after checking screenshots, then logged the change.
- Why: The designer asked for the ID in column 1 and a cleaner table. It widened the ID column so the longest IDs fit.
- Did not check: It did not look at the final column widths after the last adjustment. The longest IDs may still cut off at narrower widths than 1440px, with the full ID shown on hover.

### 2026-12-17, Polish the Attachments cards view

- Asked: One more thing - this attachments bit looks very weird and inconsistent. can we please polish this? /refine-prompt.
- Screens: /pages/flagged-concepts
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the Attachments section, then searched the artefacts view for "Go to record", grid, Cards, aspect, truncate and line-clamp. It also looked for the ArtefactCard and ArtefactTile components.
- Found: The Cards view used seven cramped tiles. The tile was a shared ArtefactTile component that also serves the carousel. The "Go to record" link sat outside the card.
- Chose: It put the cards in a responsive grid and moved the "Go to record" link inside each card. File names show in full where they fit, and longer ones are cut at the end with the extension kept. It added an opt-in fluid option to ArtefactTile so the carousel tile stays the same. It logged a follow-up in the decision file and added a row to the sync table.
- Why: The cards looked weird and inconsistent because the tiles were cramped. A grid with the link inside each card fixes that. The opt-in fluid option avoids changing the carousel.
- Did not check: It checked only at 1440px. It did not check narrower widths, even though the new grid is responsive. It did not check the Table view either. It said both gaps in its summary.

### 2026-12-17, Keep file extension visible when truncating

- Asked: still isn't fixed.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: The File column cell on the artefacts list, using searches for "truncate", "File" labels, and the file name "SU1300" from the designer's example. It also looked at the FittedText component.
- Found: The File column on the artefacts list used a plain end cut that hid the file type. The Datasets File cell had the same issue.
- Chose: It cut the end of the base name with an ellipsis and kept the extension visible. It applied this to both the artefacts File cell and the Datasets File cell, and logged it as a follow-up in the decision file.
- Why: A plain end cut hid the file type, so the extension now stays visible. The start of the name is never changed. It said this sits between the designer's last two notes.
- Did not check: It did not see the fix live on the Flinders artefact itself. It checked the Adelaide Hills Datasets tab instead, and said the Flinders case is untested.

### 2026-12-17, Truncate file names instead of renaming

- Asked: It should truncate not rename.
- Screens: /pages/project-detail
- Looked up before changing: contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the shared FittedText component cuts text, using the terms strategy and tail. It wanted a mode that cuts a file name at the end rather than the middle.
- Found: The words mode only splits on spaces, so file names with no spaces would never cut. The existing file-name mode kept the end and extension, which was not what the designer wanted.
- Chose: It dropped FittedText in the Datasets File cell and used a plain CSS ellipsis at the end of the name. The full name and any 'and N more' files show on hover. It logged the change in the decision file.
- Why: It said the words mode splits only on spaces, so file names would never be cut. A plain end ellipsis does what was asked.
- Did not check: It never saw the ellipsis on screen. No sample file name is long enough to trigger it at 1440px, so the new truncation was not seen working in the browser.
- Corrected afterwards: The previous plain ellipsis at the end of the name hid the file extension, so the file type could no longer be seen.

### 2026-12-17, Fix the record pager count

- Asked: When I click a record under cleland stringybark it should show 1 of 4 no?
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the record page and the pager code, with the thing in mind that a record under Cleland Stringybark should read 1 of 4.
- Found: The pager only counted records of the same kind and type. A site holding a visit, a transect, a quadrat and a trap showed no count, because each was a different type.
- Chose: It changed the pager to count every record under the same parent, in tree order. It then checked on the Adelaide Hills project that Spring survey 2025 reads 1 of 4 and that the next chevron opens Ridge-top bird transect at 2 of 4. It logged the decision.
- Why: The designer expected 1 of 4. The old filter by type hid the siblings that sit under the same parent, so the count was wrong for mixed sites.

### 2026-12-17, Project switcher: grey ID beside name

- Asked: No need to add the hyphen between id and name of project. I liked the 60% black (use apt. token from the design system) and the name sitting side by side.
- Screens: /pages/auth/setup-profile
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the select item styles supporting text, using terms like supporting-text, text-tertiary, text-secondary, labelSuffix and trailingText. It wanted a way to put a grey ID before the name.
- Found: The select item only had grey supporting text after the label, not before it. The grey tertiary token (gray-600) was already available. In the first render the longest name wrapped to a second line.
- Chose: Added an optional labelPrefix to the select item, about 9 lines, so the ID shows first in the grey tertiary token with the name beside it and no hyphen. Kept each row on one line and cut long names with an ellipsis. Left the other lists unchanged and logged the decision.
- Why: The existing component could not put grey text before the name while keeping search by ID working. An opt-in prop kept other lists unaffected. The ellipsis stopped long names from making rows uneven.
- Did not check: It did not update the component's doc page, so the new prop is not listed there. The agent said so itself.

### 2026-12-17, Project switcher: ID before name

- Asked: Let's make this better: ID first, then name.
- Screens: /pages/bcm-site
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: The project switcher in the breadcrumb, found by searching for "Search projects" and the ProjectSwitcher component. It also checked how the select item handles supporting text and addons.
- Found: The switcher listed the name first, then the ID. The contracts already have a pattern for an ID before a name: the ID, a hyphen, then the name, as in "BD-5137 - Flinders Ranges Reptile Atlas".
- Chose: Rows now read "BD-5039 - Adelaide Hills Bushland Survey". It also sorted the list by ID, since the ID now leads. No component changed. It logged the decision and left the other switchers (nominations, vocabularies, users, roles, permissions, notifications) name first.
- Why: The contract already defines the hyphen form for an ID before its name. Sorting by ID follows from the ID leading.
- Corrected afterwards: The previous version joined the ID and name with a hyphen in one plain string. The designer wanted no hyphen, the ID in 60% black, and the name sitting side by side.

### 2026-12-17, Fix header layout with long record names

- Asked: Layout breaks, please fix.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the broken layout, then searched the record panel and full view for the header row class 'flex flex-wrap items-start justify-between gap-x-4 gap-y-3' and for where the RecordQuickActions component is used.
- Found: In the panel, a long record name pushed the Add, Edit and ⋯ actions onto their own line. The same header row pattern existed in the full view.
- Chose: It kept the actions beside the name at the top right and let the name wrap inside its own column. It then moved the shape icon onto the first line of the title, after seeing it sat alone above the wrapped title. It applied this to both the panel and the full view, and logged the decision.
- Why: The actions don't wrap, so the name should be the part that gives way. The shape icon was floating apart from the title after the first fix, so it went on the title's first line.
- Did not check: It did not check the project header with a very long name, narrow widths, or a long name on a record with a photo.

### 2026-12-17, Limit record breadcrumbs to three levels

- Asked: Breadcrumbs need to collapse sooner - not more than 3 levels deep.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Where the breadcrumb folding logic lived. It searched for the fold count and ancestor length in the record panel, and for where the full view passes its fold setting.
- Found: The path component in the record panel decided how many steps to fold. The full view passed its own fold setting, so both views needed changing.
- Chose: Show at most three levels: Project, then either the parent or a "…" menu holding every step in between, then the record. It applied this to both the full view and the side panel. The "…" menu keeps the same rows as before.
- Why: The designer asked that breadcrumbs collapse sooner and never go past three levels deep. The agent applied it in both views so they match.
- Did not check: It did not check a record one or two steps down, the side panel, or opening the "…" menu from the full view. It only checked an occurrence three steps down in the full view. For deep records the parent now sits behind the "…".

### 2026-12-17, Explain record types on hover in tree

- Asked: My question on this would be - how would i know what is population / individual etc.?
- Screens: /pages/project-detail
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Existing definitions of the record types, searching for "population" in the field help, record rules, survey data and shared record shapes files. It also looked for a tooltip component and any existing type hint.
- Found: Definitions for all five types already existed in the survey data, written in the business's own words. A tooltip component was also available.
- Chose: Hovering the quiet type text in the tree now shows what the type means. For example, "Population" on an observation shows "Observation-Population: Counts and structure of a group of one species". It reused the existing definitions and wrote nothing new.
- Why: The definitions already existed in the business's own words, so there was no need to write new ones. It checked the right note text on all five types in the live tree, with no console errors, and type checks, lint and contract checks passed.
- Did not check: It did not see the note rendered. It did not test touch or keyboard. It said a native hover note is only found by hovering and does not exist on touch.

### 2026-12-17, Calm down the pills in the records tree

- Asked: The pills on the right may get very overwhelming, are there better wasy of doing this?
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the records tree to see how crowded the pills on the right were. The record does not show search terms.
- Found: Every row carried a long coloured pill with its type. The pills crowded the names. The shape and colour of each row already say its kind, and the key above the tree explains them with counts.
- Chose: Occurrences and observations now show their type as quiet text at the right, such as "Population" and "Non-biotic". Only the project, sites and visits keep a pill. Names get more room.
- Why: It said the shape and colour already show the kind, so the pill repeated that. Quiet text is calmer and gives names space.
- Did not check: It did not measure the contrast of the new quiet text. The text is small and in the tertiary colour. It said this itself.
- Corrected afterwards: The previous change moved the type into quiet text at the right. That left the designer unable to tell what words like Population or Individual mean. This request adds the missing explanation.

### 2026-12-17, Turn tree key counts into number pills

- Asked: Number pills, please.
- Screens: /pages/reports/events-occurrences-observations
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the design system already shows small counts. It searched for "badge" in the tabs component and for the Badge component in the badges file, including BadgeWithDot and BadgeIcon.
- Found: The tab counts use the small gray Badge from the design system. The designer had to remind it to look at the design system, and it then searched the application tabs file and read how the tab badge is built.
- Chose: It swapped the plain bold numbers in the tree key for the design system Badge, near-round like the tab counts. It left the "129 records" total as plain text. It logged the decision and added a sync row.
- Why: The designer asked it to use the design system. The pills reuse Badge with no new component or custom classes. The total stays plain because a pill there would repeat the tab's 129.

### 2026-12-17, Improve the records tree key

- Asked: Can we improve this, please? thank you
- Screens: /pages/reports/events-occurrences-observations, /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot first. Then it searched the records explorer for the record count, KindShapeLegend, the expand and collapse all controls, and ExpandAllToggle. It was checking what sits around the tree and how the key is built.
- Found: The tree has a key, KindShapeLegend, that shows the shape for each record kind. It is shared and lives in the shared record shapes file. The key showed no numbers. The total of 129 records sits elsewhere, and a search or filter rewrites it as N of M match.
- Chose: It added an optional counts prop to KindShapeLegend. The key now reads like Event 3, Occurrence 53, Observation 73. The counts follow the search and filter. It kept the 129 records total. It logged the decision and updated the sync file.
- Why: The key now also tells you what the project holds. Making counts optional means no other place that uses the key changes. The total stays because a filter turns it into N of M match, though it noted this could go.

### 2026-12-17, Use the tree component for hierarchy

- Asked: Brilliant. Next: Let's please bring the tree component here. Thanks.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Where the records tree used its TreeView, and how its rows were built (TreeView, row label, type tag, row action). It wanted to match those rows in the full record view.
- Found: The full view had a hand-built list for 'Location in hierarchy'. The records tree already had a real TreeView with shape, name, type tag, connectors and chevrons.
- Chose: It replaced the hand-built list with the real TreeView, using the same row markup as the records tree. The tree opens down to the current record, which is highlighted like a selected row. The current row has no type tag, and pressing it does nothing. It logged the decision and updated the sync file.
- Why: The designer asked for the tree component here. The header already says what the current record is, so the tag was dropped. Its first try dimmed the current row and overflowed the narrow card, so it changed that.
- Did not check: It did not test pressing or folding a step, editing mode, or a very long project name. It checked only one occurrence at 1440 wide.

### 2026-12-17, Move the sibling pager to the path bar

- Asked: Need a better position for this, please.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the current screen to see where the pager sat. It had in mind a better home for the pager that was floating beside the facts strip.
- Found: The pager floated loose beside the strip. It was wayfinding, so it fit better with the path bar at the top, next to the full-screen control.
- Chose: It moved the '1 of 13' pager to the right end of the path bar, beside the full-screen control. It did this in both the full view and the side panel. It logged the decision and added a sync row.
- Why: The pager is wayfinding, so it belongs in the path bar and not next to the facts strip.
- Did not check: It did not click the chevrons. It did not check a narrow width. It checked only one occurrence in the full view at 1440 wide.

### 2026-12-17, Declutter the record header

- Asked: This is extremely messy. Let's /emil-design-foundations this bit.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the messy header. It loaded the emil-design-foundations skill. It searched for the species photo component and the occurrence and flex-wrap header markup it might remove or change.
- Found: The header had an empty grey photo tile and an eyebrow line above the name. The type showed in more than one place. The pager sat at the far edge, away from the strip.
- Chose: It removed the empty photo tile and the eyebrow line. The kind's shape now leads the name. The type shows once, in the strip's Type. The pager moved next to the strip. It made the same change in the full view and the side panel. It dropped an unused import and logged the decision.
- Why: A record header should say its type once. The agent logged this as the rule: a record's header says its type once. It kept the project header's eyebrow because a project has no Type fact.
- Did not check: It did not re-check the side panel after the change. It also did not check an event, a record with a photo, a new record or editing. It only checked an occurrence in the full view at 1440 wide.

### 2026-12-17, Tidy full record view, add pager

- Asked: The expanded view needs to be tidied up. once done, we'll need to look at a couple of things: 1. if a site, for example, has 3 visits, we should have a little < 1 of 3 >. Clicking on the chevron shoul
- Screens: /pages/project-detail
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at screenshots of the current full view. Then it searched the record view code for "Location in hierarchy", "Observers", "RecordHeaderMeta", "RecordQuickActions" and "siblings". It also looked for a utility button to use for the chevrons, and for how the tree finds children.
- Found: It found the full view code with its header, summary rows and hierarchy block. It found an existing utility button it could use for the chevrons. After the first build, it saw the current row in the hierarchy was cut off as "Geni…" because its type tag was long.
- Chose: It added a small "1 of N" pager with chevrons that steps through records of the same type under the same parent. It moved Add, Edit and the menu to the right of the name, with the ID, Type and Start date strip below. It dropped the type tag on the current hierarchy row. It did not settle point 4, the overall redesign, and asked the designer for a direction.
- Why: The header already says what the record is, so the tag on the current row was repeating it and causing the cut-off. The pager hides when a record is alone, new or being edited. It left the whole-screen redesign open because it needs a direction from the designer.
- Did not check: It said it had not yet clicked the chevrons to test stepping between records. The record does not show whether the hierarchy component matches the tree's one or whether all observers are shown, so those are not confirmed here.
- Corrected afterwards: The previous header was still too busy. It had a grey photo tile, an eyebrow line, and the type repeated. The pager was also too far from the strip.

### 2026-12-17, Make record headers show ID and Type

- Asked: There needs to be a level of consistency, should have id and type = observation
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the header strip differed between record kinds. It looked at a screenshot and the record header meta component for the ID and Type facts.
- Found: Observations and occurrences showed only an ID. Events showed both ID and Type.
- Chose: Give every record kind a Type fact in the header strip, worded the same as the tree's tag. It checked the result live on an observation, then logged a decision and a sync row.
- Why: The designer asked for consistency across records. It reused the tree's tag wording so the two match.
- Did not check: It did not check an occurrence, a new record's strip or the full view. The eyebrow above the name now repeats the Type, so the same words show twice.

### 2026-12-17, Add Edit button to project header

- Asked: Also, I should be able to edit project from here as well - no?
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Where a project gets edited today. It searched for terms like edit-project, EditProject, onEditProject, Edit details, startEdit and editingSection, and looked at how the Overview tab opens its card editors.
- Found: The project header in the records panel only had Add, while a record's header had both. Editing a project happens per section on the Overview tab, through its own Edit details button. The existing add restriction flow already switches tabs and calls into the project tab, so it could be copied.
- Chose: Add an Edit button beside Add in the project header. It switches to the Overview tab and opens the Overview chapter editor (Project details and Data owner), the same one the chapter's own Edit details button opens.
- Why: It matches how a record's header works. It reuses the existing editor and the existing tab switch pattern instead of building a new project edit screen.
- Did not check: It did not test a role that cannot edit a project. It only checked as the registered user, so whether the button hides or disables for other roles is unknown.

### 2026-12-17, Move panel header facts right, actions below

- Asked: Also, metadata sitting on the right and add, edit and three dots sitting below would work better? /mobbin please :)
- Screens: /pages/project-detail
- Looked up before changing: contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Mobbin reference screens for a record detail header with the title on the left, metadata on the right and action buttons below. It also looked in the code for the record actions, the facts strip and the header row.
- Found: Mobbin had no screen with that exact layout. The common pattern was metadata in a right-hand block with actions in a top bar. In the code, the metadata sat in a separate column under the title row. At 1440 wide, the project's four-fact strip was too wide to fit beside the long project name.
- Chose: It put the facts strip on the right of the name, with Add, Edit and the three dots beneath it, right-aligned. It used a wrapping row so the right column drops under the title when space runs out. It right-aligned the project header's column too, and accepted the wrap there.
- Why: The designer's note asked for this arrangement. It took only the structure from Mobbin, not the styling. It judged the wrapped project header acceptable because the project name is simply longer than the record names, which fit fine.

### 2026-12-17, Match path menu type labels to tree badges

- Asked: Needs to be consistent with badges
- Screens: /pages/project-detail
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the tree draws its type badges, and whether the dropdown item's addon slot could show a Badge. It looked at the Dropdown.Item addon prop and searched for other uses of addon.
- Found: The tree already had a type tag. Dropdown.Item's addon only accepts a string, so a badge could not go there without changing the component.
- Chose: It moved the tree's type tag into one shared component, RecordTypeTag, and used it in both the tree and the path menu rows. It passed the row content as children and left Dropdown.Item unchanged. It then logged the decision and the parent sync row.
- Why: Using one shared tag means the tree and the menu cannot drift apart. Passing children avoided changing a design system component. It first considered widening addon to accept a node, then dropped that once children worked.
- Did not check: The record cuts off as it says it did not check keyboard use, so that was left unchecked. The visible check was one menu opened on an observation under a visit at 1440 wide.

### 2026-12-17, Clean up the three dot path menu

- Asked: The three dot popup needs to be cleaned up, please look into this
- Screens: /pages/project-detail
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at a screenshot of the "..." menu in the path bar. It then checked the Dropdown.Item props for an addon or supporting-text slot that could hold a type label. It also had in mind the menu width, placement, indentation by depth, and whether the trigger tooltip should stay.
- Found: The menu showed only a square icon and a name for each folded step. Its width followed the longest name. The first screenshot scrolled the page, so it captured the popover by its own element. In the final capture the menu sat a little left of the "..." button.
- Chose: It gave each folded step a shape icon, its name, and its type label on the right, such as "Site" or "Visit". It set the popup to a fixed 288px width. It left the slight left offset alone. It skipped indenting items by depth. It logged the decision.
- Why: It wanted the menu to match the type labels the tree already uses. It also wanted a width that suits long names. It judged the left offset close enough to leave. It read "the three dot popup" as the path fold menu, since that is the three-dot control in the marked area.
- Did not check: It did not test keyboard navigation or a very long step name. It also did not touch or look at the record's "More actions" menu, which the designer could have meant.
- Corrected afterwards: The previous popup showed the type as plain text on the right, such as Site or Visit. That did not match the badges used in the tree.

### 2026-12-17, Fix the inaccurate record breadcrumb

- Asked: So the breadcrumb on the right top - this is weird, can we please make sure it's accurate?
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at the path bar in the record panel, and at the Path component's fold logic (the "…" menu) and the ProjectCrumb. It wanted to know why the path read as wrong and where the "..." came from.
- Found: The path read "Stringybark Woodland Condition ... > ... > Landform & Soil". The fold menu hid only one step, the site. The project name was cut off at 192px, so it ended in a second "..." that looked like the fold button. The panel had about 805px of room.
- Chose: It made the path always show the record's parent. Steps above the parent fold into "…" only when there are two or more. It widened the project crumb from 192px to 288px. It checked a site's child and an occurrence under a visit in the browser. They read Project > Site > Record and Project > Site > Visit > Occurrence. It logged the decision.
- Why: A "…" standing in for a single step is not worth it. The truncation mark and the fold button looked alike, which was confusing. It kept the width change small because the narrow crumb was not the main problem.

### 2026-12-17, Make tree tags name their record kind

- Asked: Also, what's non-biotic? is it a observation or occurrence? how would i know? Think about this from a users' perspective.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the tree tag for "Non-biotic" could tell a user whether the row is an observation or an occurrence. It checked the badge component's colour options (success, blue) and looked at the tag in the browser.
- Found: The tag only showed the type, so a user could not tell if "Non-biotic" was an observation or an occurrence. The badge component already had blue and green colours that could carry the difference.
- Chose: Tags on occurrences and observations now name the kind, for example "Observation-Non-biotic". Observations are blue, to match the triangle shape. Occurrences are green. Events stay "Site" and "Visit" in grey. It logged the decision and added a sync row.
- Why: The user asked how someone would know what kind of record it is. The agent treated its earlier type-only tag as the ambiguity it had flagged before, and reversed it. Matching the colour to the shape gives a second cue.
- Did not check: It did not look at occurrence rows (green) or narrow widths. It noted that a long tag will squeeze the name first. The legend was also left as it was.

### 2026-12-17, Handle long names in tree rows

- Asked: What if the names were really long? We can't control that. I think the ids on the right, we need to weigh the viability of whether it's important enough to be there.
- Screens: /pages/project-detail
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the tree row component lays out its content, looking at ItemContent, children, action, truncate and flex, so it could see how a long name and a tag share the row.
- Found: The tree view component and the records explorer page that builds each row. The record does not show the full details of what it found in them.
- Chose: Cut a long name with an ellipsis, show the full name on hover, keep the type tag always visible, and remove the ID from the row.
- Why: It said the ID is already in the panel header, the table's first column and the search. So the row does not need it.
- Did not check: It did not check a flagged row, the add-preview row with a long type, narrow tree widths or touch. It also said you can no longer read a record's ID from the tree row.

### 2026-12-17, Simplify type labels in records tree

- Asked: We'll also need to look at improving labels in general "Event-Site" - similar to BCM is there a better way to show how we show Sites, visits, obs, occurrence?
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the records tree labels each row, such as 'Event-Site', and how the BCM tag shows its kind. It looked for a clearer way to show site, visit, observation and occurrence.
- Found: The tree showed type as text like 'Event-Site'. The BCM tag already used a small grey tag. The panel eyebrow, breadcrumb and table column also carry the full 'Event-Site' name.
- Chose: Show each tree row's type as a small grey tag with only the type: Site, Visit, Individual, Project. Keep the full 'Event-Site' name in the panel eyebrow, breadcrumb and table column.
- Why: It matches the BCM tag style. The row shape already says the kind, so the long label was not needed in the tree. This reverses an earlier 23 Oct decision to show the kind on the row.
- Did not check: It did not look at occurrence or observation rows, or narrow tree widths. It checked only the project and site rows live.

### 2026-12-17, Fix record edit bar and its copy

- Asked: The edit bar at the bottom falls out of place, we'll need to fix this, also, of course you're editing the entire section, UX copy is poor, can we look into this? Thanks!
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: The sticky bar with 'Editing every section', Cancel and Save changes in the record panel. It searched for that wording and for where the bar is positioned, to see why it looked out of place.
- Found: The bar was fixed to the window's bottom edge, but the panel ends 11px above that. So the bar overhung the panel's rounded corners. The 'Editing every section' text also told the person nothing, since the whole record is being edited anyway.
- Chose: It made the bar stick to the bottom of the panel's own scroller. It replaced the left text with 'Unsaved changes', shown only once there are edits. It removed the extra bottom padding that made room for the old fixed bar. It updated the written contract for this pattern and logged the decision.
- Why: A bar in the panel's scroller sits flush with the panel's bottom edge and stays inside the rounded container. A sticky bar sits in the flow, so it no longer covers content and the padding is not needed. Scope text adds nothing when the whole record is being edited.
- Did not check: The record shows it considered trying a full view outside the panel, but it only measured the panel case. It also noted that at short window heights the panel could extend below the viewport, and it did not test a short window.

### 2026-12-17, Move visit ID into header metadata boxes

- Asked: Visit ID should also come into the metadata boxes below no? ID, Type, Start date. Thinking if "parent" might be relevant here? I mean, the tree has it and the little breadcrumb also has it. so we'll n
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: It looked at the record header strip and at how the eyebrow, the full view side card, and the project header show the ID, type and parent. It also checked whether anything depended on the eyebrow format with the comma and code.
- Found: The strip showed type and a parent reference. The ID sat in the eyebrow. The full view side card already shows Type, ID, Date and hierarchy, so the strip repeats some of it. The path bar collapses its middle segments, so the site name can hide behind an ellipsis. Nothing in tests depended on the eyebrow ID.
- Chose: It made the strip read ID, Type, Start date and removed the ID from the eyebrow. Parent now shows only when a record is being added. The project header strip also leads with its ID, and its eyebrow reads just Project. It did not build a new way to show provenance. It logged the decision and noted that this replaces an earlier request to show parent in saved records.
- Why: The tree and the path bar already show where a saved record sits, so Parent in the strip repeated them. A new record has no ID yet, so Parent is the only anchor for where it will be filed.
- Did not check: It did not check the full view in the browser, only with the type check. It also left the ID repeated between the strip and the side card. The collapsed path bar means provenance is only partly visible, and it did not fix that.

### 2026-12-17, Add methodology badge to records tree

- Asked: We'll also need to clean this up as well - can we have a tag if it's a methodology? Like BCM Badge. Maybe we'll need to find a way to better show Project, Site, Visit, Occurrence, Obs in general. I th
- Screens: /pages/project-detail
- Looked up before changing: design system, decision log
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Where a project's methodology comes from, such as the BCM id in the project's methodologies list. It also looked at the tree row code, the Badge component, and an earlier decision about type names like Event-Site.
- Found: The project's methodology list holds ids like BCM, and the edit store already detects BCM. Tree rows show a name, a grey type label and an ID. The tree is only 38% wide, so a project row cannot fit the title, the type text and a badge together. Badges are heavy uppercase pills, too loud for 129 rows. An earlier decision had settled on full type names like Event-Site.
- Chose: It added a small methodology badge component. The badge shows in the panel header beside the project name. On the tree's project row it replaces the grey Project text when a methodology exists. A project without one keeps the Project text. It left the type labels for Site, Visit, Occurrence and Observation as they were, and logged the decision.
- Why: The tree row was too narrow for both, and the first try cut off the badge. Swapping it in for the type text fixed that. It kept type labels as quiet text and used a badge only for methodology. It did not reopen the type-name question because that was already decided. It also dropped a tooltip because a button inside a tree row nests controls.

### 2026-12-16, Pre-select the user's organisation on DLA form

- Asked: Let's also pre-select the organisation the logged in user is part of :)
- Screens: /pages/dla/new, /proto/lo-fi-screens
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: Where the app stores the signed-in user's organisation. It searched for terms like userOrganisation, currentOrganisation, CURRENT_USER_ORG, org pill, and checked the user management data, the auth pages and the setup-profile page.
- Found: The app holds no organisation on a registered user's account. The setup-profile page only offers Birds SA and BirdLife as choices. Olivia Wyatt's own earlier requests in the seed data name the South Australian Museum.
- Chose: A new DLA request opens with the organisation taken from the person's most recently updated request. If they have none, the field stays empty. The field can still be changed. Prefilling does not mark the form as edited, so closing it straight away shows no discard prompt. It also updated the lo-fi frames so the organisation is filled in, and logged a decision.
- Why: There was no real account organisation to use, so the person's own request history was the best real source in the app's data. It called this a stand-in until the account or sign-up profile stores an organisation.

### 2026-12-16, Merge key contact fields into one picker

- Asked: Can we convert the key contact name and key contact email fields into one. Similar to the organisation search. When the user clicks on this new consolidated field, they should see users that currently
- Screens: /, /pages/dla/new, /proto/lo-fi-screens
- Looked up before changing: design system, contracts
- Loaded automatically: contracts-core.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, contracts-shell.md, contracts-governance.md, CONTEXT.md
- Looked for: How the organisation search field is built, and where the user list lives. It searched for the key contact fields, the combo box and select item components, the user management data and store, and the trailingText prop for putting the email on the right.
- Found: The system's seeded users belong to DEW and made-up organisations, so they don't match the partner organisations in the DLA list. Picking a partner like South Australian Museum would show nobody. The species picker already uses a stacked item with trailing text, which can place the email on the right. The popover also closed itself on first open, and it turned out the field sat under the sticky footer, so the earlier clicks hit the footer rather than the field.
- Chose: It replaced the two inputs with one Key contact combo box. The field stays off until an organisation is chosen. It lists active users from User Management plus people already on a DLA request at that organisation, with the requestor left out. Each row shows the name on the left and the email on the right. After a pick, the email shows as a hint under the field. Saved data keeps the same name and email shape. It also added a new lo-fi frame for the open list, taking the lo-fi page from 103 to 104 screens, and logged a decision.
- Why: It reused the existing combo box and the species picker's row layout, so no new component was needed. Merging in people from DLA data gives partner organisations someone to pick without adding seed users, which would have needed a store migration nobody asked for. Keeping the saved shape means older requests still work.
- Did not check: It did not test the sample content switch live, because that control isn't in this edition of the prototype tools bar. It relied on the hook logic for that path instead. It also noted that keyboard focus scrolling could close the popover the same way, and that the organisation field shares this, but it did not test that.

### 2026-12-15, Fix field row that won't collapse

- Asked: Can't collapse accordion when clicking accordion, can you please fix. See video
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, CONTEXT.md
- Looked for: It looked at the video frames first. Then it searched for the text "A concept has one comment" and for open, expanded, composer and aria-expanded handling in the field notes code, to find the accordion on each field row.
- Found: Only rows that already had notes worked as a toggle. When a row was open for writing a first comment, clicking the row did nothing.
- Chose: It made the row a toggle while its first comment is being written too. Clicking the row now closes the comment box and discards the unsent comment, the same as Cancel. It logged the change in a decision file and a sync row.
- Why: The row only toggled when notes existed, so the open comment box ignored clicks on the row. It treated that as the cause of the stuck accordion.
- Did not check: It did not check the fix in a browser. Its browser check failed, and it said Playwright's Chromium isn't installed here. Only type checking and linting passed. It also did not look at other screens that use the same field row, as the record shows no such check.

### 2026-12-15, List field concept mappings for all record types

- Asked: Can you create a list of fields and it's relevant concept mappings for all event types, all occurrence types and all observation types? (from the form) Can we also get the same for BCM as well, please
- Screens: /pages/tmpmapping
- Looked up before changing: decision log
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, CONTEXT.md
- Looked for: It read the reference docx first to see what a field to concept mapping looks like. Then it searched the code for the data model schema, the BDBSA crosswalk, Darwin Core terms, BCM_CONCEPTS, and the section builders and createRecord that build a blank form.
- Found: Concept mappings are spread across three places: Darwin Core terms on the form rows, a crosswalk to legacy BDBSA columns, and a BCM concept sheet. The crosswalk only covers Site, Visit and the observation types. Event types and occurrences have no legacy column. It found 16 record types and 161 BCM concepts.
- Chose: It wrote a throwaway page that reads the form's own blank records. It exported that data and built an Excel workbook and a Word document laid out like the reference. It then deleted the throwaway page.
- Why: Generating the lists from the live form keeps them matching what the form shows. The schema it first looked at comes from the wireframes and may not match the live form.
- Did not check: It could not open the Word file in Word or LibreOffice, so it only confirmed the XML is valid and the text reads correctly. It also skipped the domain reference file that a hook pointed to, since it judged the work was not in that area.

### 2026-12-14, Align search button with search field

- Asked: Button and search box not aligned, please fix.
- Screens: /pages/biodata-home
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: It measured the pixel edges of the button and the search field, using guide lines at y=524.9 and y=570.4. It checked the field's outer ring as well as its box.
- Found: The boxes were already level. The white field has a 1px ring drawn outside its box, so it looks 46px tall while the button was 44px. The button ended about 1.4px below the guide.
- Chose: It made the button grow 1px at each edge beside the field, and set it to 46px tall when the two stack on a phone. The button now spans y=524 to 570, matching the field's outer ring and the guides.
- Why: The ring made the field look taller than its box, so matching the boxes was not enough. The button had to match the visible edges.
- Did not check: It did not look at the 1024 and 390 layouts in a screenshot. It only checked them by measurements. It said so in its summary.

### 2026-12-14, Align search button with search box

- Asked: Button (1) isn't aligned to Search box (2). Please fix.
- Screens: /pages/biodata-home
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: The 'Search in BioData SA' button and the search box beside it on the guest home page, to see why their heights differed.
- Found: The button was 42.5px tall because it would not stretch to fill the row. The search box was 44px. The Button component's large size set a height that blocked stretching.
- Chose: Added a class so the button fills the row height, plus a 44px minimum so it also matches when the two stack on a phone. Then logged it as a decision file and a sync row. Nothing was committed or pushed.
- Why: It wanted the button to be the same 44px height as the search box. At 1440 and 1024 wide they now share top and bottom (525 to 569). At 390 wide the button is also 44px.
- Did not check: The parent's guest home is a different page. The record shows the agent noting this, but it did not check whether the same class change is needed there.
- Corrected afterwards: The earlier fix matched the button to the field's box height, with a 44px minimum. That left the button 2px short of the field's visible edges, because the field's 1px outer ring was not counted.

### 2026-12-14, Switch tag and badge fonts to Aptos

- Asked: the tag component needs to be aptos as well, btw.
- Screens: /pages/dla
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: Where the "ACTIVE" tag was styled. It searched for the Barlow font class (font-barlow) in the badge and tag components, and checked tags.tsx for the chip styles.
- Found: The "ACTIVE" pill is the Badge component, and badge groups also used Barlow. Chips in tags.tsx already used the body font. The remaining Barlow uses were table headers, avatar initials and the select group header.
- Chose: It changed the Badge and badge groups from Barlow to the body font, Aptos. Size, weight and uppercase stayed the same. It then updated the font rule, the reference notes and the decision log to match.
- Why: It read the designer's note about the tag as meaning the ACTIVE pill should be Aptos too. That went against its earlier rule that badges use Barlow, so it changed the rule instead of leaving the two in conflict.

### 2026-12-14, Switch Aptos bold to semibold

- Asked: Instead of Aptos bold, can we go aptos semibold?
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: Every place Aptos Bold could be drawn, including the font-bold class and the font-face rules. It also looked for where font-bold is used outside the prototype.
- Found: Only two Aptos faces are needed, Regular and SemiBold. There are 16 font-bold uses outside the prototype. Those on Barlow elements like badges keep Barlow Bold.
- Chose: It changed the font-face rules so weights from 500 up all draw Aptos SemiBold, and it removed the Bold face. It updated the weight rule in the contracts files, logged the decision and added a sync row.
- Why: One change in the font-face rules covers every screen and component without touching any class. It said Aptos will no longer draw Bold anywhere.
- Did not check: It did not open the Activity feed lab itself. It treated the global change as enough. It also did not look at the 16 font-bold spots directly.

### 2026-12-14, Apply Aptos across all components

- Asked: Alright, now let's update Aptos across all components + keep barlow the way I asked you to!
- Screens: /pages/project-list, /pages/auth/setup-profile, /pages/dashboard, /pages/biodata-home
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: Every use of font-barlow in the component files and pages, to see which should move to Aptos. It also looked at a screenshot of column 2 to check the eyebrow labels like PROJECTS and ACTIONS.
- Found: Buttons, tabs, menus, inputs, selects, the header and the rail were still set in Barlow because it had read the earlier 'etc.' too widely. The screenshot showed the eyebrows were correctly Barlow. The PDF export looked up the product font from the first Barlow element, which would now be an eyebrow. Lint showed 25 errors, and the same 25 were there before its changes.
- Chose: It switched 57 places across 48 component files to Aptos. Barlow stays only on eyebrows and small uppercase labels, table column headers, badges, select group headings and avatar initials. It also pointed the PDF export at the screen's root font and rewrote the typeface rule in the contracts file. It logged the decision and marked the older all-pages row as replaced.
- Why: Your wording pointed to components generally, so the earlier Barlow on controls was its own over-reading. Barlow is kept for the eyebrow and small-label voice, as you asked. Aptos is wider than Barlow, so it checked for clipped buttons and fields.
- Did not check: It did not confirm that the PDF export picks up the local Aptos font rules. It marked that as unverified. It also left the map tooltip text in Barlow without checking whether that should change.

### 2026-12-14, Switch body text to Barlow

- Asked: Let's make sure all body text instances are changed to Barlow.
- Screens: /pages/auth/setup-profile
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: Where body text still used a different font than the designer asked for. It searched for font classes, text sizes, popovers and the stacked select rows used by global search.
- Found: The note asked for Barlow, but the search results in the screenshot were already Barlow. The earlier hour of work had been moving body text to Aptos. Global search results (name and description) and the ingestion progress popover were body text still in Barlow, because they render in popovers the earlier pass skipped. Global search was the only user of the stacked select rows.
- Chose: It read the note as a slip for Aptos and changed the search result names, descriptions and scientific names, plus the ingestion progress popover text, to Aptos. Group headings, the 'Show 10 more results' link, menus and other controls stayed Barlow. It told the designer to say so if Barlow was really meant, and it would revert.
- Why: Doing what the note literally said would change nothing, since the text was already Barlow, and it would undo the Aptos work. The stacked row is opt-in, so the change reached only global search. Menus and controls count as controls, not body text.
- Did not check: It had planned to check the profile and create menus, tooltips, date picker, tree labels, and the audit and activity feed text, which it called body-like. The record does not show it checking them before it finished. It did not ask the designer which font they meant before editing.
- Corrected afterwards: The previous pass kept buttons, tabs, menus, fields, header, rail and column 2 in Barlow. That read the word 'etc.' too widely. Those now use Aptos, and only eyebrows and small labels stay Barlow.

### 2026-12-14, Align header Add button with search

- Asked: Add button and the global search field aren't aligned, can you please fix? Thanks!
- Screens: /pages/dashboard
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: It looked at a screenshot of the header and measured the search field and the Add button against the guide lines. It also looked at how the Add button gets its size, searching the button component for size values like sm and md.
- Found: The search field is 40px tall (12 to 52). The Add button was 36px (14 to 50). They shared a centre line but not top and bottom edges. The Add button was using the default small size.
- Chose: It set the Add button to size md, which makes it 40px. It then checked the result at 1440 and 900 wide and looked at a new screenshot. It also ran type checks, lint and the contract check, wrote a decision file and added a row to the parent sync notes.
- Why: The centres already matched, so the mismatch was only height. The md size gives 40px, the same as the search field. The header is one shared component, so one change fixes every screen and role.
- Did not check: It did not test the signed-out Log in and Sign up buttons, so their alignment with the search field is unconfirmed. It also chose not to look at other add-style buttons elsewhere.

### 2026-12-14, Change dashboard base font to 15px

- Asked: Maybe let's do 15px as the base font size.
- Screens: /pages/dla, /pages/auth/setup-profile
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: It looked at the earlier screenshot and checked how Tailwind makes a custom size from a theme variable. It also looked for any dashboard body text still showing the wrong size, and why one line stayed small.
- Found: The dashboard body text used the 16px base-size class. After the change, the "Approved by DEW" step line still measured 14px. The class merge helper treated the new text-body size as a text colour and dropped it.
- Chose: It added a 15px text-body size with a 1.5 line height and used it on the dashboard's Aptos body text. It registered text-body as a font size in the class merge helper. It kept captions at 14px and left the heading titles alone. It updated the contract and rule files to 15px and wrote a new decision file instead of rewriting the old 16px one. It added a sync note.
- Why: You asked only for the base size change, so it kept captions and headings as they were. It noted that the gap between body and caption is now smaller, and said captions now differ mostly by their lighter colour. It treated the old 16px decision as superseded and logged a new one.

### 2026-12-14, Raise body font to 16px Aptos, accessibly

- Asked: Contract 2.2 is approved for override. This becomes the new contract 2.2. Document this change in context. Also thinking of making component level changes to this as well. It feels like the base font,
- Screens: /pages/dla
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: It checked the current base font size, the type scale tokens, which Aptos weights are installed, and font-synthesis settings. It then measured text contrast against the dashboard gradient in a browser. It also searched the contract and rule files for Barlow references that conflicted with the new rule.
- Found: The base was 14px, as the designer thought. Some lines used a text-md class that does not exist in this build, so they fell back to 14px. Aptos has no real Medium weight, so font-medium showed as Regular. Most text passed contrast. The white subtitle on the light top of the gradient measured 4.48:1, just under the 4.5:1 needed. Table headers and the Today caption also failed.
- Chose: It rewrote contract 2.2 as the approved rule and regenerated the rule files. It moved the dashboard body text to 16px Aptos and used real SemiBold for emphasis. It darkened the table headers and Today caption with the tertiary text colour. It left the root font at 14px, left the gradient alone, and flagged the 4.48 subtitle with the exact figure. It logged the decision and the sync note, and wrote down the component-level plan.
- Why: The font guidance it loaded called for a 16px body, a line height near 1.5 to 1.6, and no faked weights. It judged a site-wide bump risky for other pages. It would not change the gradient because the designer owns it and other screens share it. It rejected text shadows and overlays as workarounds.

### 2026-12-14, Switch dashboard body text to Aptos

- Asked: This is going to be a pretty big change - We need to change body text from Barlow to Aptos. For small Eyebrow text like "Home" and column headers, etc.leave them as Barlow. Mostly body text needs to b
- Screens: /pages/dla
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: It searched the repo for 'aptos' and for font files (woff2, woff, ttf) to see if Aptos was already in the project. It then searched the Mac's font folders, and read the dashboard file for paragraph, span, heading and list elements to find body text.
- Found: Aptos is installed on the Mac but not in the repo. It is a proprietary Microsoft font and the site is public. Components set Barlow on their root elements, including table cells. Some dashboard parts, like the task item, are shared with other pages.
- Chose: It added a font-body token with Aptos first and Barlow as fallback, and applied it only to descriptive text on the dashboard: subtitles, KPI labels and notes, card descriptions, org lines and request title text. Headings, eyebrows, column headers, badges, buttons and big numbers stay Barlow. The font is named, not bundled. After Aptos made some request titles wrap, it adjusted the request table column widths several times and checked at 1440, 1280 and 1100 pixels.
- Why: It did not want to copy a proprietary font into a public repo, so it relied on machines that already have Aptos and kept Barlow as the fallback so other machines look the same. It kept the change scoped to the dashboard, as the designer asked, and left the shared task item alone so other pages do not change. It said the explicit request overrides the contract rule that product UI uses Barlow, and logged that.

### 2026-12-13, Redesign Home requests list using Mobbin

- Asked: Please look at patterns on /mobbin to come up with a better layout for this one.
- Screens: /pages/dla
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: Mobbin patterns for a list of requests with status badges, progress steps and a next step, searched as 'list of application requests with status badge and progress steps' and 'dashboard list of requests with status and next step'.
- Found: Approval lists from Aboard and Workable with aligned status and approver columns, and Apollo's title-plus-action rows. The project contracts say outside references inform interaction and structure, not styling. They also say a short list suits a basic bordered table. The existing request card was shared with other lists (DLA, nomination, DSA).
- Chose: It replaced the stack of cards with one bordered basic table in a new shared component. The columns are Request, Status, Where it has got to (current step with a 'Next:' line under it), and an action link. The old card stays untouched for the other lists.
- Why: Aligned columns stop the uneven step trails from drifting between cards. Aboard and Workable showed that works for approvals. A table fits the project's own rule for short lists. Leaving the shared card alone protected the other screens.
- Did not check: It did not run the two typography skills for the type check. It said so and relied on the existing 14px Barlow. It also did not offer the designer alternative layouts, and went with one design.

### 2026-12-10, Fix odd Privacy and restrictions accordion

- Asked: privacy and restriction accordion feels really weird. Can you please look into this?
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: Why the Privacy and restrictions accordion felt wrong. It read screenshots of the closed and open states, then searched the project tab code for the chapter, the Add restriction button, and the open and close state.
- Found: Opening the accordion showed the same sentence, only shifted about 15px. It revealed nothing new, so the arrow had nothing to open when there were no restrictions.
- Chose: When there are no restrictions and nobody is adding one, the section is a plain heading with the sentence and no arrow. Add restriction stays on the title row, shown on hover. Pressing it makes the section foldable and open with the form. Cancel returns it to the plain state. Once restrictions exist, it folds as before and the closed view lists them.
- Why: With only one sentence to hold, the section had nothing to expand, so an arrow and a press target were misleading. Editors still need the Add restriction button, so it stays visible.

### 2026-12-10, Add Red alert weeds section to BCM observations

- Asked: If methodology = BCM, then we should include this section in all observations.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: Where the methodology is set (searched 'methodolog' and the id "BCM"). Also how sections and rows get hidden when nothing is answered, using terms like sectionHasContent, rowHasValue and isRowShown.
- Found: New observations are built in one place. The product hides any section with no answers, and individual rows with no value. So a section made only of unanswered rows would vanish in view mode. In edit mode, unanswered fields start unticked, so it could vanish there too.
- Chose: It added an always-show flag on the section, so Red alert weeds appears on every BCM observation with 'Not provided' until answered. It applies this where records are read, so saved records need no rewrite. It also covers new drafts. The visit table still lists only weeds. Non-BCM projects are unchanged. It took 'all observations' literally, so Landform & Soil and fauna observations get it too, and it asked if plants only was meant. It also fixed the section order on records with no details block, so it goes after the record's own sections.
- Why: It wanted the section visible on every BCM observation, even when empty. Applying it at read time kept existing data untouched. It followed the wording literally and flagged the odd result instead of narrowing it on its own.

### 2026-12-10, Update gradient ramp and simplify request cards

- Asked: Btw, the gradient card ramp colours needs to be updated. Marine Teal 700 (bottom) to Seagrass Green 600 (top). · Can we simplify this as well? Visually? /refine-prompt
- Screens: /pages/dashboard, /pages/dla
- Looked up before changing: design system, contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It searched the stylesheet for teal, seagrass, marine and brand and accent colour tokens. It also looked for every place the old gradient was used, and for where the task card component (TaskItem) was used.
- Found: The same gradient was repeated on Home, the record page header, the signed-out Home card and the notification email header. TaskItem was used in the DLA, nomination and DSA lists, but only the Home cards used the progress bars. White text at 70 and 80 percent opacity would fall to about 2.6 to 2.95 to 1 contrast on the lighter top of the new ramp.
- Chose: It put the ramp in one shared constant, Marine Teal 700 at the bottom to Seagrass Green 600 at the top, and applied it to every gradient card. It switched the translucent white text on those cards to solid white. For the Your requests card, it removed the icon tile, the divider and the progress bars. It put the title and status badge on one row, with the steps as one line of dates below. It dropped two repeated nomination steps and shortened a third. It checked the result in the browser at 1440 and 390 wide and logged two decisions.
- Why: It wanted every card to share one ramp so they stay consistent. Solid white keeps the text as readable as it can be on the lighter top. The icon tile repeated the title, and the bars were the heaviest part of the card. The dates were the information worth keeping. Card height dropped from about 166px to 86px.
- Did not check: It could not reach the signed-out Home, DSA, user management, voucher pages or the notification email header, so it did not check contrast there. Even with solid white, a few labels on the gradient came out just under 4.5 to 1, such as the project eyebrow at 4.12 and one heading at 4.49.

### 2026-12-09, Improve spacing in the ToC

- Asked: Let's improve the spacing for this ToC bit here.
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It searched the pages, prototype tools and components for "on this page" to find the table of contents. It then read the project tab file that holds the nav.
- Found: Every link in the list was at least 40px tall with the same rhythm throughout. Nothing set a section apart from its child links.
- Chose: It made rows 32px tall inside a section and put a 12px gap between sections. On touch screens it kept rows at 44px. It measured the result in the browser at 1440 wide, and at 1366 wide with touch on. It logged the decision and did not commit.
- Why: It spaced by relationship, so sections read as groups and children sit tighter. It judged that 32px rows were allowed because the spec has a precedent for controls that touch edge to edge. The list only shows at the xl size, so it added a larger touch override for devices like an iPad in landscape.

### 2026-12-09, Tidy the Data collection chapter layout

- Asked: This entire layout is a bit all over the place. can we please sort this out? /refine-prompt
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It looked for why the two columns felt uneven. It searched the chapter code for the block pieces (ExtentBlock, TaxonBlock, MethodologyBlock, PermitNumbersBlock, Head) and for hideTitle and editFromSection. It also measured label positions in a real browser.
- Found: The map label 'Geographic extent' sat 8px lower than 'Targeted taxon' (684 against 676 at 1440 wide). The map's label row had extra height left over for an edit icon that is no longer there. Label-to-content gaps differed, with 12px in one block and 8px in others. The Methodology answer text was medium weight while other answers were regular. The broken image in the screenshot looked like a map tile failing in the capture setup, not a layout fault.
- Chose: It removed the extra height on the map label row so both first labels share one line. It set every label-to-content gap to 8px. It made the Methodology answer regular weight. It checked at 1440 and 1280 wide and logged the decision.
- Why: It read 'all over the place' as misaligned labels, uneven gaps and one heavier answer. The edit button now comes from the section, so the old offset was no longer needed. The Details needed badge sits at the card's top right, so it does not collide with the label.
- Did not check: It did not check the 'Details needed' state in a browser after the change, although it planned to. It also did not fix the bottom edges, which end at 928 on the left and 912 on the right, and it called that close enough.

### 2026-12-09, Reorder buttons in Privacy and restrictions

- Asked: i want add restriction button first then edit details, thanks!
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It looked at the screenshot the designer shared. It then searched the project tab for the add restriction button and the edit button for the privacy section, using the terms addRestrictionButton and editChapterButton("privacy".
- Found: The Privacy and restrictions header showed the Edit details button first and the Add restriction button after it. Other sections have only a single Edit details button.
- Chose: It swapped the two buttons so Add restriction comes first, then Edit details. Other sections were left with just their Edit details button. It checked the result on the Adelaide Hills page and logged the decision. It did not commit or push.
- Why: The designer asked for the restriction button first and then edit details. It limited the change to this header because only this section has two buttons.
- Did not check: It noticed that a project with an empty list might show no edit button, since there may be no restrictions or cards. It called this an existing issue, skipped it, and only logged it. It did not look into whether the new order affects that case.

### 2026-12-09, Make header search find datasets

- Asked: Dataset search should work too - we've got dataset uploads in. :)
- Screens: /pages/project-detail/created/upload, /pages/dashboard, /pages/observations
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: How the header search is built and how datasets are stored. It looked at the search component, the dataset store, sample datasets, and the datasets tab. It had in mind a Datasets group matching file name, ID and project name, limited to roles that can see datasets.
- Found: The header search still showed "Datasets, Coming soon". Datasets come from two places: sample datasets and browser uploads. The project list already filters by what a role can see. Checking the result, it also found that the longer DLA wording from the last request had cut off the title of the Explore banner.
- Chose: It added one Datasets group to the header search. It covers sample and uploaded datasets and matches on file name, ID, and project name or number. Only roles with dataset access see it. Picking a result opens the project page. It also shortened the Explore banner text and button label so the title no longer truncates. It logged the change and did not commit or push.
- Why: It said the search should use the file name as the label because that is what people search by. The ID and project name go in the supporting text. It said the banner cut-off came from its own longer DLA wording, so it fixed it and said so, correcting an earlier note that this role does not see that banner.

### 2026-12-09, Rename data licence request to new name

- Asked: "Data licence request" text to be updated based on new name.
- Screens: /pages/dashboard, /pages/observations
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: Every place the old wording appeared: "Data licence request", "DLA request", "New DLA", "Request new DLA", and similar phrases in pages, config and components.
- Found: The old name showed in the Add menu, the dashboard quick action, the observations search, the map record card, project details, the DLA shell and the reports. The agreement report title and the dataset "Data licence" field are about the agreement, not the request. After the rename, the Add menu cut off the longer name.
- Chose: It renamed the request to "Restricted data access request (DLA)" everywhere it is offered or described. It kept the "Data Licence Agreement" name and the dataset field as they were. It widened only the Add menu to 288px so the full name fits on one line. It logged the change in a decision file and the sync table, and did not push.
- Why: The request is what got renamed, not the agreement. The new name was too long for the default menu width, so it widened the menu at that one spot and left the shared dropdown component alone.
- Corrected afterwards: The longer DLA wording from the previous request made the Explore banner title cut off. The agent shortened the banner text and button label to fix it.

### 2026-12-09, Make header logo link to home

- Asked: Clicking this logo should take me back to home.
- Screens: /pages/dashboard
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It looked at the screenshot and the shared header code for the logo. It searched for AppLogo, GovLogo and logo in the shared pages. It also looked at the breadcrumb Home link to see where Home points.
- Found: The government logo sits in the shared header. The breadcrumb Home link goes to the dashboard. Marketing and auth pages have their own logos.
- Chose: It made the government logo in the shared header a link to the dashboard, the same place the Home breadcrumb goes. It gave the link a 40px hit area and a focus ring, and checked the focus look in a screenshot. It logged the change in a decision file, the index and the sync table. It did not commit or push.
- Why: The shared header covers every screen, so one change makes the logo go home everywhere. Matching the breadcrumb keeps Home consistent. The hit area and focus ring match how other links in the app are styled.
- Did not check: It did not decide whether the marketing and auth page logos should link home. It left them alone. It also did not link the BioData SA wordmark, because the request only named the government logo.

### 2026-12-09, Hide a dashboard quick action button

- Asked: Let's hide this button
- Screens: /pages/dla
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It opened the screenshot attached to the note. Then it searched the dashboard file for "quick action", "Sensitive species nomination", "QuickAction" and "quickActions".
- Found: The "Sensitive species nomination" button sat in the Quick actions group on the registered-user dashboard. The nominations link also appears in the left rail, the Add menu and the "Your requests" card.
- Chose: It removed only that one button from Quick actions and left a comment in the code. It checked types, lint and contracts, then tested in a browser. It logged the change in a decision file, the decision index and the sync table. It did not commit or push.
- Why: The note marked just the button. So it kept the nominations entry in the rail, the Add menu and "Your requests". It told the designer the live site still shows the button until the change is pushed.

### 2026-12-08, Add BCM project to projects list

- Asked: Can you bring in the BCM project sitting at /pages/bcm-site into the projects list? Add it to the top of the list, please and thank you! :)
- Screens: /pages/bcm-site, /pages/project-list/[id]/upload, /pages/observations, /
- Looked up before changing: design system, decision log
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It looked for the BCM project at /pages/bcm-site, using searches for "bcm", "bcm-site" and "BCM" in the app, config and decision files. It then checked the Biodata sibling repo and the mohan-wips branch.
- Found: The page did not exist in this app and returned a 404. An earlier decision had left it out of the mohan-wips merge on purpose. It lived on the teammate's branch. The port was about 9,000 lines, with about 6,000 lines of BCM seed data and about 20 project page files. The patch applied cleanly. It also carried three unrelated record changes (canopy type, voucher, tree health) and a Reviewer view switch that this app does not have.
- Chose: It ported the BCM page and the files it needs, and left out the three record changes and the Reviewer view switch. It added the project as the top row of the list, using facts from the BCM seed. It also fixed the routes and upload page so the row does not lead to a dead link. It added the page to the screens index and logged it in a decision file, the decision index and the sync table. It did not commit.
- Why: It said the three record changes would change every project and were not asked for. The Reviewer view switch has no reviewer in this testing edition. The list row only used facts the BCM page states.
- Did not check: It had no timestamp for the "updated" column, so it showed "Today" without a source. The record does not show it checking whether other projects' saved records are affected by the field-schema changes that it did keep.

### 2026-12-08, Add (IIA) to Indigenous Information Authority label

- Asked: Indigenous Information Authority (IIA) *
- Screens: /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: Every place the exact label "Indigenous Information Authority" appears as a label, so it could add "(IIA)" to it. It searched the pages folder with a pattern that skips descriptive sentences. It also checked whether any logic matches on that label text.
- Found: The label appears in the project page overview, the project tab, the audit diff field name, the registration privacy step, and the option 2 sections. It is used in the form label, hint, missing-details lists and read rows.
- Chose: It renamed the label to "Indigenous Information Authority (IIA)" in those five files. It kept the descriptive sentences that mention the data as they were. It logged the decision in a new decision file, the decision index and the sync table.
- Why: The change only concerns the label. The same name is shared by the group and the named field, so the error, the missing-details lists and the saved restriction row should match. The agent said the missing-list and restriction text were safe to change.

### 2026-12-08, Hide the IIA contact details field

- Asked: This needs to be hidden
- Screens: /pages/project-registration, /pages/project-detail
- Looked up before changing: none of design system, decision log or contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It searched for 'IIA contact', 'iiaContact' and 'IIA' in the pages and prototype tools. It suspected the field sat in a shared restriction component that the Add Project form also uses.
- Found: The field sits in the cultural restriction fields on the project page add card. The Add Project privacy step uses the same field. The field was also shown in read views, required before saving, and present in the sample data.
- Chose: It hid the field on both the project page and Add Project so the two stay matched. The field is no longer asked for, required or shown. It also removed it from the read views and the sample data. Values already saved are kept in the data. It logged the decision in a new decision file and the sync table.
- Why: Hiding it in only one place would leave the two forms inconsistent. Nothing on screen should show it. Keeping the stored value avoids losing saved data.
- Did not check: It checked the result in the browser on the project page only. It did not check the Add Project screen in the browser, even though it changed that form too. The change was also not committed.

### 2026-12-08, Match project page restrictions to form

- Asked: (attachment) inconsistent with the form, please check and update this against the current project form, please update this.
- Screens: /pages/project-registration/option-2, /pages/project-detail, /pages/project-registration
- Looked up before changing: decision log
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: It compared the project page's Add a restriction card with the current Add Project form. It searched for terms like restriction kinds, Add a restriction, otherRestriction, firstNations, speciesOfConcern and enabledTypes to see how each side lists and saves restrictions.
- Found: The project page still showed the old five kinds. The form now offers Embargo, Species, Other restrictions and a separate First Nations question, with fields under each tick. A First Nations choice made in Add Project was never shown on the project page. The sample project's species rules use an older editor. The reused species notice said 'After you create the project', which is wrong on an existing project.
- Chose: It rebuilt the card from the form's own parts, so it offers the same options, fields and required details. Existing restrictions stay locked. It kept the old species editor for older detailed rules. Removing Species or First Nations now clears the data that added them. It added a project-page wording option so the notice says 'After you save'. It tested adding, editing and removing in the browser and logged the decision.
- Why: The designer asked for the project page to match the current form. Reusing the form's parts keeps the two in step. It kept the old species editor because converting it would hide existing data. It fixed the notice wording because it came from reusing the form and was not true on the project page.
- Did not check: It did not look at whether the older species editor's clipped Restrict buttons were a problem to fix. It saw them and left them. It also left embargo values that come back pre-filled after removal, and the 'authorised' First Nations choice still shows nothing on the project page.

### 2026-12-08, Swap custom numbers for design system badge

- Asked: (attachment) these numbers component aren't part of the design system, please check.
- Screens: /pages/project-registration/option-2
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: A number component that belongs to the design system. It searched the badges, avatar, progress steps and foundations folders, and for CountBadge, NumberBubble and any existing numbered list pattern.
- Found: NumberBubble was a custom component made for the map, added under a designer override. CountBadge in the base badges file takes a number and uses solid brand color. The shared numbered steps already used CountBadge in brand solid to number a list.
- Chose: It replaced NumberBubble with CountBadge in solid brand on the methodology form. The badge is 20px and sits in the gutter before the fields. It rechecked the screen in the browser, updated the decision log and added a row to the parent sync table.
- Why: It said the numbered steps already used CountBadge for this, so that is the design system's own pattern. It admitted it had missed that and wrongly called NumberBubble an existing neutral component.
- Did not check: It did not check CountBadge against Figma. It said so in its final note. It also considered whether the map's own drawing UI should change, since that still uses NumberBubble, but the record does not show it was looked at.

### 2026-12-08, Add numbering to methodology selection

- Asked: (attachment) Can we add numbering on the methodlogy selection screen - to make it nice and clean?
- Screens: /pages/project-registration/option-2
- Looked up before changing: design system, decision log, contracts
- Loaded automatically: contracts-core.md, contracts-shell.md, contracts-prototyping.md, contracts-build.md, contracts-components.md, CONTEXT.md
- Looked for: An existing number bubble component in the design system, using terms like NumberBubble, StepNumber and step-number. It also searched for the methodology list, using 'Add another methodology' and 'methodolog'.
- Found: An existing NumberBubble component in the draw-map components. It also found a shared methodology list used by the Systematic and Analysis/Reporting sections, and by the project page editor. A 40px gutter to the left of each label had room for a number.
- Chose: It put a numbered bubble beside each methodology entry's first label, using the existing neutral NumberBubble. Both lists start at 1, and removing an entry renumbers the rest. It checked the result in the browser, including the project page editor, and logged a decision file.
- Why: It read the red circles in the screenshot as the designer's mark-up, not styling to copy, and red would read as an error. It reused the existing bubble instead of building a new one. It placed the bubble in the existing gutter so no field moved or got narrower.
- Corrected afterwards: The previous change used NumberBubble, a custom map component, and called it part of the product's existing design. It was not part of the design system. The numbered steps pattern with CountBadge was the right one to reuse.
