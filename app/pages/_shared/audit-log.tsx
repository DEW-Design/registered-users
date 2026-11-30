"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/base/badges/badges";
import { formatShortDate } from "@/app/pages/_shared/dsa/dsa-data";

// The audit log every record's Audit Log tab opens with, from the Figma "Notification
// Management" audit log (YMproGZfrFB5jUqPHPxMhk, node 1584:22819): who created the record and when, who
// made it live and when, and who changed it last and when, as "on" and "by" pairs side by side. The
// designer, 1 Oct 2026: "do the same everywhere we show the history tab". The full list of changes is under
// the milestones, always (the designer, 1 Dec 2026: "why have this at all?" of the "Hide all changes" toggle that had been the Figma's "Hide Logs").
//
// Each record says which of its own events is the middle milestone (a DLA becoming Active, a
// nomination being decided, a dataset being approved) and passes its full event list as children.
// A milestone that hasn't happened yet reads "Not yet". Type: the label is RecordRow's, the value the
// list name cell's.

export interface AuditEvent {
  /** ISO date or date and time. */
  at: string;
  by: string;
  /** The signed-in person made this change and it was recorded here (not read from sample data), so it is shown with a "You" tag: there can be more than one person of the same name (the designer, 1 Dec 2026). */
  mine?: boolean;
}

/** A person's name as an audit log shows it: the name and, where the signed-in person made the change, a "You" tag after it (the designer, 1 Dec 2026: "the you would be a dynamic tag"). Dynamic: it is there for the signed-in person's own changes and for no one else's, whoever that is. */
export function ByLine({ by, mine }: { by: string; mine?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {by}
      {mine && (
        <Badge size="sm" color="gray">
          You
        </Badge>
      )}
    </span>
  );
}

export interface AuditMilestone {
  /** "Created", "Activated", "Decided", "Last modified". */
  label: string;
  event?: AuditEvent;
}

const dateOf = (at: string) => formatShortDate(at.slice(0, 10));

function Pair({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="m-0 text-sm text-secondary">{label}</p>
      <p className="m-0 text-sm font-medium text-primary">{value}</p>
    </div>
  );
}

/**
 * The created, middle and last-modified milestones of a chronological event list. `dates` is the
 * record's own created and updated dates: a record kept from before its events were logged still
 * says when it was created and last changed, by "Not recorded", never "Not yet".
 */
export function milestones<E extends AuditEvent>(events: E[], middle: { label: string; is: (e: E) => boolean }, dates?: { created?: string; updated?: string }): AuditMilestone[] {
  const known = (at?: string) => (at ? { at, by: "Not recorded" } : undefined);
  return [
    { label: "Created", event: events[0] ?? known(dates?.created) },
    { label: middle.label, event: events.find(middle.is) },
    { label: "Last modified", event: events[events.length - 1] ?? known(dates?.updated ?? dates?.created) },
  ];
}

export function AuditLog({ id, idLabel = "ID", items, children }: { id?: string; idLabel?: string; items: AuditMilestone[]; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      {id && (
        <p className="m-0 text-sm text-secondary">
          {idLabel}: <span className="font-medium text-primary tabular-nums">{id}</span>
        </p>
      )}
      <div className="rounded-lg border border-secondary">
        {items.map((m) => (
          <div key={m.label} className="grid grid-cols-2 gap-6 border-b border-secondary px-4 py-3 last:border-b-0">
            <Pair label={`${m.label} on`} value={m.event ? dateOf(m.event.at) : "Not yet"} />
            <Pair label={`${m.label} by`} value={m.event ? <ByLine by={m.event.by} mine={m.event.mine} /> : "Not yet"} />
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
