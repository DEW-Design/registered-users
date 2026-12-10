# 2026-12-10 - Red alert weed is a concept and a tag

- **Dec 10 2026: Red alert weed is a concept and a tag.** The designer, on the BCM project's "Red alert weeds" section (REQ-21): "Can we add another concept / field for Is Red Alert Weed? Yes, No optionsets And can we also have a tag against this species to call it a "Red Alert Weed"?"
- **Concept:** "Is Red Alert Weed" (Yes or No), first in the observation's "Red alert weeds" section. Added to `bcm-concepts.ts` and marked there as the designer's addition, not a row of the business's sheet. The mock weeds answer Yes.
- **Tag:** a red `Badge`, "Red Alert Weed", beside the name on the species' occurrence and observation records (side panel and full view). It is worked out: it shows while an observation of that species in the project answers Yes.
- **Follows from it:** a weed answered No leaves the visit's Red alert weeds table (one not answered stays). The mock observations are named by their species, not "<species>, red alert weed", which repeated the tag.
- **Saved data (5.7):** the added-records store is version 4; a saved "Red alert weeds" section gains the concept, unanswered. Proved by loading a version 3 record into localStorage: it came back stored at version 4 with the row (an unanswered concept is not drawn in view mode). Observations a person had already named keep their names.
- **Open, for the designer:** whether the tag should also be on the records tree and Explore (it is only on the record now); whether the business's concept sheet should gain the row.
- **Verified:** on `/pages/bcm-site` at 1440: tag on an occurrence and its observation; answering No removed the tag and the table row; zero console errors; `tsc`, `eslint`, `check:contracts`. Not committed.
