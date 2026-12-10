# 2026-12-10 - BCM observations all have Red alert weeds

- **Dec 10 2026: BCM observations all have Red alert weeds.** The designer, on the section (REQ-23): "If methodology = BCM, then we should include this section in all observations."
- **What changed:** where the project's methodology includes BCM (Systematic), every observation has the "Red alert weeds" section: existing, saved in this browser, and newly added. It is added where records are read (`withRedAlertWeeds`, applied once in the edit store), so no stored data is rewritten (5.7: a version 3 or 4 payload reads with the section). Its concepts show "Not provided" until answered and start ticked in edit (`MetaSection.always`).
- **Follows from it:** the visit's Red alert weeds table lists an observation by its answer (Yes, or unanswered with a place given), not by having the section. Projects without BCM are unchanged.
- **Open, for the designer:** "all observations" was taken literally, so non-biotic (Landform & Soil) and fauna observations have the section too. If it should be plant observations only, that is one condition in `withRedAlertWeeds`.
- **Verified:** `/pages/bcm-site`: the section on a non-biotic observation (view and edit), the field on a new observation, the visit table still listing only its six weeds; another project's observation has no such section. Not committed.
