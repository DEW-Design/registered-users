"use client";

// Under a record's name, in the full view's and the side panel's header (designer, 9 Nov 2026: "On all the header, somehow show
// the parent ID, Name and Date and time"; changed on 17 Dec 2026, below): what the record is, and when it started. A site has no date of its
// own, so it shows no date. The time is the record's Start time (Temporal details), shown when it has one.
//
// An identifier before its name takes a hyphen (CONTRACTS 2.3).

import type { ReactNode } from "react";
import { cx } from "@/utils/cx";
import { useEditStore } from "./edit-store";
import { typeLabel } from "@/app/pages/_shared/record-shapes";
import { hasDateField } from "./field-schema";
import { formatDate, formatTime, startTimeOf, type SurveyRecord } from "./survey-data";

// The facts as one bordered strip (designer, 17 Dec 2026, a picture of the record header: "clean up the UX"): each fact a small uppercase
// label over its value, side by side with a line between, so the header reads as a title and one block of facts. The project's own
// header takes the same strip (`HeaderFacts`), so a project and a record look alike (0.9). The label is Barlow (2.2) in the tertiary
// colour, since a caption in quaternary falls under the contrast the text needs.
export function HeaderFacts({ facts }: { facts: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="flex w-fit max-w-full rounded-lg border border-secondary bg-primary">
      {facts.map((fact, i) => (
        <div key={fact.label} className={cx("flex min-w-0 flex-col gap-0.5 px-3 py-2", i > 0 && "border-l border-secondary")}>
          <dt className="font-barlow text-xs font-semibold tracking-wide text-tertiary uppercase">{fact.label}</dt>
          <dd className="min-w-0 text-sm text-balance text-primary tabular-nums">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// The facts are the record's ID, its type and its start date (designer, 17 Dec 2026, a note on a visit's header: "Visit ID should also come
// into the metadata boxes ... Thinking if 'parent' might be relevant here? ... the tree has it and the little breadcrumb also has it"). The ID
// moved here from the eyebrow so the eyebrow says only the kind and type and the ID is read as a fact, first, as every list leads with it (4.2i).
// The parent is left out of a saved record: the path bar above the header names every step down to it and the tree shows it, so a third
// treatment of the same fact is noise (4.3). A record being added has no ID yet and has no path of its own to the parent that matters, so it
// keeps the Parent fact: it says what the record will be added under (designer, 18 Nov 2026).
export function RecordHeaderMeta({ record, isNew = false }: { record: SurveyRecord; isNew?: boolean }) {
  const store = useEditStore();
  const parent = store.recordById(record.parentId);
  const parentText = parent ? `${parent.code} - ${parent.name}` : `${store.meta.code} - ${store.project.details.shortTitle}`;
  const time = startTimeOf(record);
  const dated = !isNew && hasDateField(record) && !!record.date;
  return (
    <HeaderFacts
      facts={[
        ...(isNew ? [] : [{ label: "ID", value: record.code }]),
        // An event's type, as a fact in its own right: it sets the fields the record has, and a saved event can change it (record-quick-actions.tsx).
        // Every kind has one, worded as the tree's tag is (REQ-28, "should have id and type"): an event its type, an occurrence or observation its kind first.
        { label: "Type", value: record.kind === "event" ? record.type : typeLabel(record) },
        ...(isNew ? [{ label: "Parent", value: parentText }] : []),
        ...(dated
          ? [{ label: time ? "Start date and time" : "Start date", value: `${formatDate(record.date)}${time ? `, ${formatTime(time)}` : ""}` }]
          : []),
      ]}
    />
  );
}
