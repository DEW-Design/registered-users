# Agent patterns

How the coding agent approaches design work in this project, written by Backstage after each request.
The reasons are the agent's own account, summarised. Backstage rewrites this file, so keep your own notes elsewhere.

## Recurring

- Logs each design decision in a decision file and a sync table as it goes. (seen 20 times)
- Checks its result in a real browser, including other screens that share the same component. (seen 18 times)
- Measures pixel positions in the browser before and after a layout change. (seen 8 times)
- Applies a change to every screen that shares the field so the forms stay consistent. (seen 7 times)
- Leaves out unrequested changes that would affect other screens, and says so. (seen 7 times)
- Reuses an existing design system component instead of building a new one. (seen 5 times)
- Keeps older data and editors working rather than converting them, and flags the gap. (seen 4 times)
- Takes an ambiguous request literally, then flags the odd result and asks if it was meant. (seen 2 times)

## By request

### 2026-12-13, Redesign Home requests list using Mobbin

- Asked: Please look at patterns on /mobbin to come up with a better layout for this one.
- Screens: /pages/dla
- Looked up before changing: design system
- Loaded automatically: contracts-core.md, CONTEXT.md
- Looked for: Mobbin patterns for a list of requests with status and next step, searched as 'list of application requests with status badge and progress steps' and 'dashboard list of requests with status and next step'. It also looked for how the project's own table component is used.
- Found: Approval lists from Aboard and Workable with aligned status and approver columns, and Apollo's title-plus-action rows. The current card list had ragged step trails that did not line up from card to card. The card component is shared with three other lists. The project already has a basic Table component.
- Chose: Replace the stack of cards on Home with one bordered basic table. The columns are Request, Status, Where it has got to (current step with a quieter 'Next:' line under it), and an action link. It built a new table component and left the shared card alone. After seeing the next line wrap to three lines, it widened that column.
- Why: Aligned columns make a list easy to scan, which is what the Mobbin examples did well. A new component kept the other screens that use the card unchanged. The project's guidance says external references inform layout, not styling, and suits a basic table for a short list.
- Did not check: It did not run the two typography skills for the type check. It said so and relied on the existing 14px Barlow.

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
