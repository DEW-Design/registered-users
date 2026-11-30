"use client";

// The project's Audit Log tab (the designer, 1 Dec 2026, on a dataset's audit log: "we'll need audit log on the project level as well, to track changes made on the project"). It is the same page as every record's
// Audit Log (`AuditLog`: the Project ID, then who created it and when, and who last changed it and when, as "on" and "by" pairs), with the changes under it as the connected list the other audit logs use
// (`Timeline`, `audit-feed.tsx`): who changed which concept, from what to what, newest first, a save's changes together under the person who made them. The rows are the project audit log's own
// (`project-audit-log-store.ts`, the same that the Project Audit Log Report reads): the log starts when a change is made in this browser, so a project that has not been registered or edited here since
// has none, and says so (CONTRACTS 0.3), rather than showing a history that was made up.

import { useMemo, useState } from "react";
import { ChevronDown, Edit05, Plus, Trash01 } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { AuditLog, type AuditMilestone } from "@/app/pages/_shared/audit-log";
import { Timeline, TimelineDay, TimelineRow } from "@/app/pages/_shared/audit-feed";
import { localIsoDate } from "@/app/pages/_shared/agreement-status";
import { useProjectAuditLog, type ProjectAuditEntry } from "@/app/pages/_shared/project-audit-log-store";
import { cx } from "@/utils/cx";

const isoOf = (at: number) => localIsoDate(new Date(at));
const timeOf = (at: number) => new Date(at).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });

/** What one change was, and the icon of that action (CONTRACTS 3.12: add Plus, edit Edit05, remove Trash01). */
function kindOf(entry: ProjectAuditEntry) {
  if (entry.action === "CREATE" || !entry.previous) return { verb: "Set", icon: Plus };
  if (!entry.current) return { verb: "Cleared", icon: Trash01 };
  return { verb: "Changed", icon: Edit05 };
}

/** One change as one line, with what it changed to as a cut-off preview; the chevron opens the old and the new value in full (the designer, 1 Dec 2026, from Customer.io's and Google Ads' logs: the detail is folded, so a long value does not run through the list). */
function Change({ entry }: { entry: ProjectAuditEntry }) {
  const [open, setOpen] = useState(false);
  const { verb, icon: Icon } = kindOf(entry);
  const detail = (label: string, value: string) => (
    <>
      <dt className="text-tertiary">{label}</dt>
      <dd className="m-0 min-w-0 text-primary">{value}</dd>
    </>
  );
  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="-mx-2 flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left outline-focus-ring hover:bg-primary_hover focus-visible:outline-2"
      >
        <Icon aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
        <span className="shrink-0 text-sm text-secondary">
          {verb} <span className="font-medium text-primary">{entry.modifiedEntity}</span>
        </span>
        {entry.current && !open && <span className="min-w-0 flex-1 truncate text-sm text-tertiary">{entry.current}</span>}
        <ChevronDown aria-hidden="true" className={cx("ml-auto size-4 shrink-0 text-fg-quaternary transition-transform duration-150", open && "rotate-180")} />
      </button>
      {open && (
        <dl className="m-0 mt-1 grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 gap-y-1 pr-2 pb-1 pl-8 text-sm">
          {entry.previous && detail("From", entry.previous)}
          {entry.current && detail("To", entry.current)}
        </dl>
      )}
    </div>
  );
}

/** One save: the person, what they did (or that they created the project), the time, and "Current" on the newest. */
function Save({ entries, current }: { entries: ProjectAuditEntry[]; current: boolean }) {
  const first = entries[0];
  const created = first.action === "CREATE";
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex items-baseline justify-between gap-4">
        <p className="m-0 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-secondary">
          <span className="font-medium text-primary">{first.user}</span>
          {created ? "created this project" : entries.length === 1 ? "changed this project" : `changed ${entries.length} things`}
          {current && (
            <Badge size="sm" color="brand">
              Current
            </Badge>
          )}
        </p>
        <time dateTime={new Date(first.at).toISOString()} className="shrink-0 text-sm text-tertiary tabular-nums">
          {timeOf(first.at)}
        </time>
      </div>
      {!created && (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {entries.map((e) => (
            <li key={e.id}>
              <Change entry={e} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProjectAuditTab({ code }: { code: string }) {
  const all = useProjectAuditLog();
  const entries = useMemo(() => all.filter((e) => e.projectCode === code).sort((a, b) => b.at - a.at), [all, code]);
  // A save writes every change with the one time, so entries that share a person and a time are one save; saves are then grouped by day, newest first.
  const days = useMemo(() => {
    const out: { iso: string; saves: ProjectAuditEntry[][] }[] = [];
    for (const e of entries) {
      const iso = isoOf(e.at);
      let day = out[out.length - 1];
      if (!day || day.iso !== iso) {
        day = { iso, saves: [] };
        out.push(day);
      }
      const last = day.saves[day.saves.length - 1];
      if (last && last[0].at === e.at && last[0].user === e.user) last.push(e);
      else day.saves.push([e]);
    }
    return out;
  }, [entries]);

  const created = [...entries].reverse().find((e) => e.action === "CREATE");
  const newest = entries[0];
  const milestones: AuditMilestone[] = [
    ...(created ? [{ label: "Created", event: { at: isoOf(created.at), by: created.user } }] : []),
    ...(newest ? [{ label: "Last modified", event: { at: isoOf(newest.at), by: newest.user } }] : []),
  ];

  return (
    <AuditLog id={code} idLabel="Project ID" items={milestones}>
      {days.length === 0 ? (
        <div className="rounded-lg border border-secondary">
          <p className="m-0 p-6 text-sm text-tertiary">No changes have been recorded for this project yet. Changes made to it from now on are listed here.</p>
        </div>
      ) : (
        <Timeline label="Project audit log">
          {days.map((day, d) => (
            <TimelineDay key={day.iso} iso={day.iso}>
              {day.saves.map((save, i) => (
                <TimelineRow key={save[0].id} actor={save[0].user} last={i === day.saves.length - 1}>
                  <Save entries={save} current={d === 0 && i === 0} />
                </TimelineRow>
              ))}
            </TimelineDay>
          ))}
        </Timeline>
      )}
    </AuditLog>
  );
}
