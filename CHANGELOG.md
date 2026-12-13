# Changelog

## 0.5.0 (2026-12-13)

### What changes

- Home's "Your requests" changed from separate cards to one table with columns for status, current step, next step and action.
- Project descriptions no longer appear under project names in the project list.
- On smaller screens the project list now hides Contributor, Updated and Organisation columns in turn, so they can no longer be seen there.
- Page controls on narrow tables lose the words Previous, Next and Rows per page, and on a phone the other page numbers go.
- On large screens the project list stops widening at a set width.

### Decided

- Projects table: name without a description, and it fits small and large screens
- Your requests on Home is one table, laid out from Mobbin patterns

### Asked for

- Table display on smaller screens and on larger screens in general needs to be better. also, remove the description under the project name. it's an antipattern.
- Please look at patterns on /mobbin to come up with a better layout for this one.

## 0.4.0 (2026-12-10)

### What changes

- The audit log no longer has a 'Show all changes' button; the full list of changes is always shown under the milestones.
- Changes are now grouped by day under headings like Today and Yesterday, joined by a solid line between each person's avatar, with the dates moved into those headings.
- Changes made by the signed-in person now carry a 'You' tag next to their name.
- The logo in the page header now links back to Home.
- A sample Bushland Condition Monitoring project, with sites, assessments, photopoints, scores and a coordinate entry control (latitude and longitude or easting and northing), is added, along with new map point labels and 

### Decided

- Names are optional, an occurrence defaults to its species, help icon on every field
- Mark a point: a third drawing tool on every map you draw on
- Event allowed children from the business sheet, and the parent shown when adding
- Transect starts with sample site dimensions and no IBRA, dimensions field fixed, a Save shows what it changed
- Adding an occurrence folds the cards the parent event answers (lab)
- Adding an occurrence on the project page has an option 2 inherited
- Voucher prefix is free text and Population occurrences have a Voucher section
- An event's type can be changed after it is saved, and its type is shown as a fact in the header
- Project Overview rethought in a lab: people made lighter, officers marked current or not active
- Project Overview redesigned as a reflection of Add Project, three whole-page options in a lab
- Data owners and project officers at scale: four ways in a lab, accordion kept
- Overview on the project page: the Folded identification block, data owners as a line each

### Asked for

- Error: Creating Pages deployment failed Error: HttpError: Not Found at /home/runner/work/_actions/actions/deploy-pages/v4/node_modules/@octokit/request/dist-no…
- Can we add another concept / field for Is Red Alert Weed? Yes, No optionsets And can we also have a tag against this species to call it a "Red Alert Weed"?
- ALignment needs to be fixed.
- If methodology = BCM, then we should include this section in all observations.
- privacy and restriction accordion feels really weird. Can you please look into this?
- Build failed, can you look into this?

## 0.3.0 (2026-12-10)

### What changes

- Every observation in a BCM project now has a Red alert weeds section with a new Yes/No question, Is Red Alert Weed.
- Species flagged as red alert weeds now show a red Red Alert Weed tag beside their name on occurrence and observation records.
- The red alert weeds table now lists only observations answered Yes, or older ones that say where the weed was found.
- Home's task cards show steps as one simple line with ticks instead of three columns with bars.
- Gradient cards change colour and their small white text becomes solid white, so it is easier to read.

### Decided

- The gradient cards take the new ramp
- Home request cards are simpler
- Red alert weed is a concept and a tag
- The weed tag sits on the title baseline
- BCM observations all have Red alert weeds

### Asked for

- Can we simplify this as well? Visually? /refine-prompt
- You are generating a short conversation title. Return only the title. Do not include backticks, explanations, quotes, markdown, or `git branch -m`. If the user…
- Error: Creating Pages deployment failed Error: HttpError: Not Found at /home/runner/work/_actions/actions/deploy-pages/v4/node_modules/@octokit/request/dist-no…
- Can we add another concept / field for Is Red Alert Weed? Yes, No optionsets And can we also have a tag against this species to call it a "Red Alert Weed"?
- ALignment needs to be fixed.
- If methodology = BCM, then we should include this section in all observations.

## 0.2.0 (2026-12-09)

### What changes

- The audit log's "Show all changes" button is gone, so the full list of changes now always shows under the milestones.
- Changes in the audit log are now grouped by day under date headings, with a connected line joining each person's avatar to the next.
- Changes made by the signed-in person now carry a "You" tag, and each entry's date moved from the right edge to the day heading.
- A sample Bushland Condition Monitoring project with sites, assessments, photopoints, weeds, tree health and scores can now be viewed.
- The header logo now links Home, and a new coordinate entry lets people give a place as latitude and longitude or easting and northing.

### Decided

- Names are optional, an occurrence defaults to its species, help icon on every field
- Mark a point: a third drawing tool on every map you draw on
- Event allowed children from the business sheet, and the parent shown when adding
- Transect starts with sample site dimensions and no IBRA, dimensions field fixed, a Save shows what it changed
- Adding an occurrence folds the cards the parent event answers (lab)
- Adding an occurrence on the project page has an option 2 inherited
- Voucher prefix is free text and Population occurrences have a Voucher section
- An event's type can be changed after it is saved, and its type is shown as a fact in the header
- Project Overview rethought in a lab: people made lighter, officers marked current or not active
- Project Overview redesigned as a reflection of Add Project, three whole-page options in a lab
- Data owners and project officers at scale: four ways in a lab, accordion kept
- Overview on the project page: the Folded identification block, data owners as a line each

### Asked for

- Clicking this logo should take me back to home.
- "Data licence request" text to be updated based on new name.
- Dataset search should work too - we've got dataset uploads in. :)
- i want add restriction button first then edit details, thanks!
- This entire layout is a bit all over the place. can we please sort this out? /refine-prompt
- Let's improve the spacing for this ToC bit here.
