# 2026-12-08 - IIA contact details is hidden

- **Dec 8 2026: IIA contact details is hidden.** The designer, in a Backstage note pointing at the field on the project page: "This needs to be hidden." The field is no longer asked or required for an IIA approved restriction, and its row is gone from the project page's read views. Applied to Add Project too, because both screens use the same fields (0.9). The dataset upload's missing-details list no longer names it.
- **Saved data (5.7).** The stored `cultural.contact` stays in the shape and any value already saved is kept, just not shown, so there is no migration. The Add Project sample now leaves it empty. The audit log is unchanged (history).
- Verified: `tsc`, `eslint` on the seven files, `check:contracts`, and a browser run on the project page (field absent, only the authority and justification asked, saved, no contact row), no page errors. Add Project itself was not run again. Not committed.
