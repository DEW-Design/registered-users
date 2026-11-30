"use client";

// The project's Audit Log tab (the designer, 1 Dec 2026, on a dataset's audit log: "we'll need audit log on the project level as well, to track changes made on the project"). It is the same page as every record's
// Audit Log (`AuditLog`: the Project ID, then who created it and when, and who last changed it and when, as "on" and "by" pairs), with the changes under it as the connected list the other audit logs use
// (`Timeline`, `audit-feed.tsx`): who changed which concept, from what to what, newest first, a save's changes together under the person who made them. The rows are the project audit log's own
// (`project-audit-log-store.ts`, the same that the Project Audit Log Report reads): the log starts when a change is made in this browser, so a project that has not been registered or edited here since
// has none of its own, and says so (CONTRACTS 0.3), rather than showing a history that was made up.
//
// It is the whole life of the project, from its creation (the designer, 1 Dec 2026: "everything from creation till archive", and "audit log changes to flow through all screens"): what was recorded here (the registration,
// each field changed, a record or an attachment added, edited or deleted) with the datasets' own histories, read where this is shown (an upload, each move of its status, its approval), so the dataset's page and
// this one tell the same story. A mock project shows the same general things: the datasets' histories, and its creation, by its contributor on its start date (sample data, not a recorded event). Every row was recorded here by the signed-in person, so every name carries a "You" tag (the designer,
// 1 Dec 2026: "there could potentially be multiple Olivia Wyatts", then "the you would be a dynamic tag").

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Edit05, Plus, Trash01 } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { AuditLog, ByLine, type AuditMilestone } from "@/app/pages/_shared/audit-log";
import { Timeline, TimelineDay, TimelineRow } from "@/app/pages/_shared/audit-feed";
import { localIsoDate } from "@/app/pages/_shared/agreement-status";
import { formatShortDate } from "@/app/pages/_shared/dsa/dsa-data";
import { useProjectAuditLog, type ProjectAuditEntry } from "@/app/pages/_shared/project-audit-log-store";
import { CURRENT_USER_NAME } from "@/app/pages/_shared/agreement-scope";
import { datasetStatusMeta, type Dataset, type DatasetStatus } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { SAMPLE_DATASETS } from "@/app/pages/_shared/dataset-upload/sample-datasets";
import { nominationStatusMeta, speciesFor, type Nomination } from "@/app/pages/_shared/nominations/nomination-data";
import { useNominations } from "@/app/pages/_shared/nominations/nomination-store";
import { useEditStore } from "./edit-store";
import { useProjectDatasets } from "./datasets-view";
import { cx } from "@/utils/cx";

const isoOf = (at: number) => localIsoDate(new Date(at));
const timeOf = (at: number) => new Date(at).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
const midnight = (iso: string) => new Date(`${iso}T00:00:00`).getTime();

/** An entry as the log shows it: the recorded or derived entry, whether its time is known (a dataset's moves are dated, not timed, unless it was uploaded in this browser), and whether the signed-in person made it. */
type LogEntry = ProjectAuditEntry & { timed: boolean; mine: boolean };

const asLogEntry = (e: ProjectAuditEntry): LogEntry => ({ ...e, timed: true, mine: true });

/** A dataset's own history as entries: the upload, then every move of its status (its approval included) with who and when. Dates only, so each takes the start of its day (or, for an upload from this browser, the real time of the upload), in the order they happened. */
function datasetEntries(dataset: Dataset, project: { code: string; title: string }): LogEntry[] {
  const sample = SAMPLE_DATASETS.some((d) => d.id === dataset.id);
  const started = dataset.ingestion?.startedAt;
  return dataset.history.map((h, i) => {
    const base = started && isoOf(started) === h.at ? started : midnight(h.at);
    return {
      id: `dataset-${dataset.id}-${i}`,
      at: base + i,
      projectCode: project.code,
      projectTitle: project.title,
      entityType: "Dataset",
      modifiedEntity: dataset.id,
      previous: i === 0 ? "" : dataset.history[i - 1].status,
      current: h.status,
      action: i === 0 ? "CREATE" : "UPDATE",
      sourceType: "Web Portal",
      source: "",
      user: h.by,
      timed: !!started && isoOf(started) === h.at,
      mine: !sample && h.by === CURRENT_USER_NAME,
    } satisfies LogEntry;
  });
}

/** A nomination made from this project, move by move (submitted, under review, returned, accepted, rejected), as its own history has it: the nomination's page and this log tell one story. */
function nominationEntries(n: Nomination, project: { code: string; title: string }): LogEntry[] {
  return n.history.map((h, i) => ({
    id: `nomination-${n.id}-${i}`,
    at: midnight(h.at) + i,
    projectCode: project.code,
    projectTitle: project.title,
    entityType: "Nomination",
    modifiedEntity: n.id,
    previous: speciesFor(n.speciesId)?.commonName ?? n.speciesId,
    current: h.status,
    action: i === 0 ? "CREATE" : "UPDATE",
    sourceType: "Web Portal",
    source: "",
    user: h.by,
    timed: false,
    mine: h.by === CURRENT_USER_NAME,
  } satisfies LogEntry));
}

const statusLabel = (status: string) => datasetStatusMeta[status as DatasetStatus]?.label ?? status;

/** Recorded concept changes made together are one save; anything else (a record, an attachment, a dataset, the registration) is an entry of its own. */
function saveGroups(entries: LogEntry[]): LogEntry[][] {
  const groups: LogEntry[][] = [];
  for (const e of entries) {
    const last = groups[groups.length - 1];
    if (last && e.entityType === "Concept" && last[0].entityType === "Concept" && last[0].at === e.at && last[0].user === e.user) last.push(e);
    else groups.push([e]);
  }
  return groups;
}

/** What one change was, and the icon of that action (CONTRACTS 3.12: add Plus, edit Edit05, remove Trash01). */
function kindOf(entry: LogEntry) {
  if (entry.action === "CREATE" || !entry.previous) return { verb: "Set", icon: Plus };
  if (!entry.current) return { verb: "Cleared", icon: Trash01 };
  return { verb: "Changed", icon: Edit05 };
}

/** One change as one line, with what it changed to as a cut-off preview; the chevron opens the old and the new value in full (the designer, 1 Dec 2026, from Customer.io's and Google Ads' logs: the detail is folded, so a long value does not run through the list). */
function Change({ entry }: { entry: LogEntry }) {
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

const em = (text: string) => <span className="font-medium text-primary">{text}</span>;

/** What a person did, as the rest of the sentence after their name, and a line of detail under it where there is one. */
function describe(entries: LogEntry[], files: Map<string, string>): { text: ReactNode; detail?: string } {
  const e = entries[0];
  switch (e.entityType) {
    case "Record":
      return { text: "created this project" };
    case "Dataset":
      if (e.action === "CREATE") return { text: <>uploaded dataset {em(e.modifiedEntity)}</>, detail: files.get(e.modifiedEntity) };
      return { text: e.current === "approved" || e.current === "auto_approved" ? <>approved dataset {em(e.modifiedEntity)}</> : <>moved dataset {em(e.modifiedEntity)} to {statusLabel(e.current)}</> };
    case "Nomination":
      if (e.current === "draft") return { text: <>saved a draft nomination {em(e.modifiedEntity)} for {e.previous}</> };
      if (e.current === "submitted") return { text: <>nominated {em(e.previous)} as a sensitive species ({e.modifiedEntity})</> };
      return { text: <>moved the nomination for {em(e.previous)} to {nominationStatusMeta[e.current as keyof typeof nominationStatusMeta]?.label ?? e.current}</> };
    case "Survey record":
      if (e.action === "CREATE") return { text: <>added {e.current.toLowerCase()} {em(e.modifiedEntity)}</> };
      if (e.action === "DELETE") return { text: <>deleted {em(e.modifiedEntity)}</> };
      return { text: e.previous ? <>changed the type of {em(e.modifiedEntity)} from {e.previous} to {e.current}</> : <>edited {em(e.modifiedEntity)}</> };
    case "Attachment":
      return { text: <>added attachment {em(e.modifiedEntity)}</>, detail: e.current ? `On ${e.current}` : undefined };
    default:
      return { text: entries.length === 1 ? "changed this project" : `changed ${entries.length} things` };
  }
}

/** One entry of the log: the person, what they did, when, and "Current" on the newest. A save of concept changes lists them, each folded. */
function Save({ entries, current, files }: { entries: LogEntry[]; current: boolean; files: Map<string, string> }) {
  const first = entries[0];
  const { text, detail } = describe(entries, files);
  const changes = first.entityType === "Concept";
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex items-center justify-between gap-4">
        <p className="m-0 flex min-h-6 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-secondary">
          <span className="font-medium text-primary">
            <ByLine by={first.user} mine={first.mine} />
          </span>
          {text}
          {current && (
            <Badge size="sm" color="brand">
              Current
            </Badge>
          )}
        </p>
        <time dateTime={new Date(first.at).toISOString()} className="shrink-0 text-sm text-tertiary tabular-nums">
          {formatShortDate(isoOf(first.at))}
          {first.timed ? `, ${timeOf(first.at)}` : ""}
        </time>
      </div>
      {detail && <p className="m-0 truncate text-sm text-tertiary">{detail}</p>}
      {changes && (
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

export function ProjectAuditTab() {
  const { meta, project } = useEditStore();
  const code = meta.code;
  const title = project.details.shortTitle;
  const recorded = useProjectAuditLog();
  const datasets = useProjectDatasets(meta.id);
  const nominations = useNominations();
  const startDate = project.details.startDate;
  const entries = useMemo(() => {
    const own = recorded.filter((e) => e.projectCode === code).map(asLogEntry);
    const fromDatasets = datasets.flatMap((r) => datasetEntries(r.dataset, { code, title }));
    const fromNominations = nominations.filter((n) => n.project?.id === meta.id).flatMap((n) => nominationEntries(n, { code, title }));
    // A project registered in this browser has its registration recorded; a mock project does not, so its creation is its contributor's, on its start date.
    const created: LogEntry[] =
      own.some((e) => e.action === "CREATE" && e.entityType === "Record") || !meta.contributor || !startDate
        ? []
        : [{ id: "created", at: midnight(startDate.toString()), projectCode: code, projectTitle: title, entityType: "Record", modifiedEntity: "Record", previous: "", current: "", action: "CREATE", sourceType: "Web Portal", source: "", user: meta.contributor, timed: false, mine: false }];
    return [...own, ...fromDatasets, ...fromNominations, ...created].sort((a, b) => b.at - a.at);
  }, [recorded, datasets, nominations, meta.id, code, title, meta.contributor, startDate]);
  // The files of each upload, for the line under it.
  const files = useMemo(() => new Map(datasets.map((r) => [r.dataset.id, r.dataset.files.map((f) => f.name).join(", ")])), [datasets]);

  const days = useMemo(() => {
    const out: { iso: string; saves: LogEntry[][] }[] = [];
    for (const group of saveGroups(entries)) {
      const iso = isoOf(group[0].at);
      let day = out[out.length - 1];
      if (!day || day.iso !== iso) {
        day = { iso, saves: [] };
        out.push(day);
      }
      day.saves.push(group);
    }
    return out;
  }, [entries]);

  const created = [...entries].reverse().find((e) => e.action === "CREATE" && e.entityType === "Record");
  const newest = entries[0];
  const milestones: AuditMilestone[] = [
    ...(created ? [{ label: "Created", event: { at: isoOf(created.at), by: created.user, mine: created.mine } }] : []),
    ...(newest ? [{ label: "Last modified", event: { at: isoOf(newest.at), by: newest.user, mine: newest.mine } }] : []),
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
                  <Save entries={save} current={d === 0 && i === 0} files={files} />
                </TimelineRow>
              ))}
            </TimelineDay>
          ))}
        </Timeline>
      )}
    </AuditLog>
  );
}
