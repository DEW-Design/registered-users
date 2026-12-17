# 2026-12-15 - A field row closes its comment composer when its row is clicked

- **Dec 15 2026: A field row closes its comment composer when its row is clicked.** What changed, what was decided, what is still open. Verified: ... Not committed.

The designer (REQ-21, a recording of the project page's Site details): "Can't collapse accordion when clicking accordion."

A field with no notes yet has no toggle, so while its first comment was being written (the composer open) clicking the row did nothing. In `FieldRow` (`field-notes.tsx`) the row is now a toggle while it has notes or an open composer (`toggleable`), shows the chevron then, and a click closes the area and discards the unsent draft (Cancel does the same). No stored data changes.

tsc and eslint pass.

- **Measured in a browser (second Backstage note, REQ-5: "Clicking on accordion when a comment is added doesn't work", the same day).** Headless Chromium, 1440 by 900, Adelaide Hills, Project records, the Cleland Stringybark Woodland site, its Site name row. On the committed code a click on the row while the comment composer is open leaves the composer open (1 textarea before and after). With this change the same click closes it (1 textarea, then 0). After a comment is saved the row is open, and a click closes it and a second click opens it, on both the committed code and this change (`aria-expanded` true, false, true), so saving a comment was never the broken step; writing one was. No console errors or warnings. Not measured: a flag or link composer, a row that already has a comment (its menu offers no Add comment), the keyboard.
