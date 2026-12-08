import type { ReactNode } from "react";
import { datasetStatusMeta, type DatasetStatus } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { Frame, Pill } from "./lofi";
import { ProjectPage } from "./dataset-screens";

// LAB, not product (CONTRACTS 5.4). The project's Audit Log tab, in the low fidelity style (see lofi.tsx), in the states it has: a project just registered, after one edit with the change folded and then opened, and a project with a
// history of its own (saves of several changes, datasets and their moves, a nomination, an attachment and a record).
//
// The structure and the wording are the live tab's (`project-detail/project-audit-tab.tsx`: `describe`, `Save`, `Change`; the page is `AuditLog` and `Timeline`, `_shared/audit-log.tsx` and `audit-feed.tsx`): the Project ID, then the
// Created and Last modified milestones as "on" and "by" pairs, then a card of days, newest first, each day a heading over a connected list, a person's avatar at the left joined by a line to the next, what they did, when, and "Current"
// on the newest. A save of concept changes lists each as one line (what was done, what it is, a cut-off preview of what it changed to) that opens to its old and new value (From, To). The status labels are read from the app's
// (`datasetStatusMeta`); the sentences are written out from `describe`, so a change to one there is to be made here. The people, the project and the files are the build's placeholders (CONTRACTS 0.3); the entries are an
// illustration of what the log records, not a history the app holds. The "no changes recorded" state is not drawn: no project in this build can be in it (a project made here records its registration, and every mock project has a
// contributor and a start date).

const project = { code: "BD-5138", name: "Coorong Wetlands Bird Monitoring" };
const label = (s: DatasetStatus) => datasetStatusMeta[s].label;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

function Actor({ name }: { name: string }) {
  return name === "System" ? (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-gray-100 text-gray-700">
      <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 1.5L3 9h4l-1 5.5L13 7H9l0-5.5z" />
      </svg>
    </span>
  ) : (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-gray-100 text-[10px] font-semibold text-gray-700">{initials(name)}</span>
  );
}

/** "You": the signed-in person, told apart from another who shares the name (the designer, 1 Dec 2026). */
const You = () => <span className="rounded-full border border-gray-400 px-1.5 py-px text-[10px] font-semibold tracking-wide text-gray-700 uppercase">You</span>;
const B = ({ children }: { children: ReactNode }) => <span className="font-medium text-gray-950">{children}</span>;

type Change = { verb: "Set" | "Changed" | "Cleared"; what: string; from?: string; to?: string };
type Entry = { by: string; mine?: boolean; text: ReactNode; time: string; detail?: string; changes?: Change[]; open?: number; current?: boolean };
type Day = { heading: string; entries: Entry[] };

function ChangeLine({ c, open }: { c: Change; open: boolean }) {
  const glyph = c.verb === "Set" ? "+" : c.verb === "Cleared" ? "-" : "~";
  return (
    <div className="flex flex-col">
      <div className="-mx-2 flex items-center gap-2 px-2 py-1 text-sm">
        <span className="flex size-4 shrink-0 items-center justify-center text-gray-500">{glyph}</span>
        <span className="shrink-0 text-gray-700">
          {c.verb} <B>{c.what}</B>
        </span>
        {!open && c.to && <span className="min-w-0 flex-1 truncate text-gray-600">{c.to}</span>}
        <span className="ml-auto text-gray-500">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={open ? { transform: "rotate(180deg)" } : undefined}>
            <path d="M4 6l4 4 4-4" />
          </svg>
        </span>
      </div>
      {open && (
        <dl className="m-0 mt-1 grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 gap-y-1 pr-2 pb-1 pl-8 text-sm">
          {c.from && (
            <>
              <dt className="text-gray-600">From</dt>
              <dd className="m-0 text-gray-950">{c.from}</dd>
            </>
          )}
          {c.to && (
            <>
              <dt className="text-gray-600">To</dt>
              <dd className="m-0 text-gray-950">{c.to}</dd>
            </>
          )}
        </dl>
      )}
    </div>
  );
}

function Row({ e, last }: { e: Entry; last: boolean }) {
  return (
    <li className={"relative flex gap-3 " + (last ? "" : "pb-5")}>
      <Actor name={e.by} />
      {!last && <span aria-hidden="true" className="absolute top-7 bottom-1 left-3 w-0.5 -translate-x-1/2 rounded-full bg-gray-300" />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-4">
          <p className="m-0 flex min-h-6 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-gray-700">
            <span className="flex items-center gap-1.5 font-medium text-gray-950">
              {e.by}
              {e.mine && <You />}
            </span>
            {e.text}
            {e.current && <Pill strong>Current</Pill>}
          </p>
          <time className="shrink-0 text-sm whitespace-nowrap text-gray-600 tabular-nums">{e.time}</time>
        </div>
        {e.detail && <p className="m-0 truncate text-sm text-gray-600">{e.detail}</p>}
        {e.changes && (
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {e.changes.map((c, i) => (
              <li key={c.what}>
                <ChangeLine c={c} open={e.open === i} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/** The tab: the Project ID, the milestones, and the days. */
function AuditTab({ created, modified, days }: { created: { on: string; by: string; mine?: boolean }; modified: { on: string; by: string; mine?: boolean }; days: Day[] }) {
  const pair = (k: string, v: ReactNode) => (
    <div className="flex flex-col gap-1">
      <p className="m-0 text-sm text-gray-600">{k}</p>
      <p className="m-0 flex items-center gap-2 text-sm font-medium text-gray-950">{v}</p>
    </div>
  );
  const by = (m: { by: string; mine?: boolean }) => (
    <>
      {m.by}
      {m.mine && <You />}
    </>
  );
  return (
    <div className="flex flex-col gap-6">
      <p className="m-0 text-sm text-gray-700">
        Project ID: <span className="font-medium text-gray-950 tabular-nums">{project.code}</span>
      </p>
      <div className="rounded-lg border border-gray-300">
        <div className="grid grid-cols-2 gap-6 border-b border-gray-300 px-4 py-3">
          {pair("Created on", created.on)}
          {pair("Created by", by(created))}
        </div>
        <div className="grid grid-cols-2 gap-6 px-4 py-3">
          {pair("Last modified on", modified.on)}
          {pair("Last modified by", by(modified))}
        </div>
      </div>
      <div role="group" aria-label="Project audit log" className="flex flex-col gap-5 rounded-lg border border-gray-300 p-4">
        {days.map((d) => (
          <section key={d.heading} className="flex flex-col gap-3">
            <h3 className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{d.heading}</h3>
            <ol className="m-0 flex list-none flex-col p-0">
              {d.entries.map((e, i) => (
                <Row key={i} e={e} last={i === d.entries.length - 1} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

const OLIVIA = { by: "Olivia Wyatt", mine: true };
const created: Entry = { ...OLIVIA, text: "created this project", time: "3 Dec 2026, 2:05 pm" };
const titleChange: Change = { verb: "Changed", what: "Project title", from: "Test Wetlands Project", to: project.name };

const editedDay: Day = { heading: "4 Dec 2026", entries: [{ ...OLIVIA, text: "changed this project", time: "4 Dec 2026, 4:12 pm", current: true, changes: [titleChange] }] };
const createdDay: Day = { heading: "3 Dec 2026", entries: [created] };

const moved = (id: string, status: DatasetStatus) => <>moved dataset <B>{id}</B> to {label(status)}</>;
const uploaded = (id: string) => <>uploaded dataset <B>{id}</B></>;

const life: Day[] = [
  {
    heading: "4 Dec 2026",
    entries: [
      {
        ...OLIVIA,
        text: "changed this project",
        time: "4 Dec 2026, 4:12 pm",
        current: true,
        changes: [titleChange, { verb: "Set", what: "Project description", to: "Monitoring of wetland birds across the Coorong." }, { verb: "Changed", what: "End date", from: "Ongoing", to: "30 Jun 2028" }],
      },
      { by: "System", text: moved("DS-2026-00006", "validation_failed"), time: "4 Dec 2026, 3:44 pm" },
      { by: "System", text: moved("DS-2026-00006", "validation_in_progress"), time: "4 Dec 2026, 3:43 pm" },
      { ...OLIVIA, text: uploaded("DS-2026-00006"), time: "4 Dec 2026, 3:43 pm", detail: "coorong_roosts_2026.xlsx" },
      { by: "System", text: moved("DS-2026-00005", "under_review"), time: "4 Dec 2026, 3:20 pm" },
      { by: "System", text: moved("DS-2026-00005", "processing"), time: "4 Dec 2026, 3:20 pm" },
      { by: "System", text: moved("DS-2026-00005", "validation_in_progress"), time: "4 Dec 2026, 3:19 pm" },
      { ...OLIVIA, text: uploaded("DS-2026-00005"), time: "4 Dec 2026, 3:19 pm", detail: "coorong_shorebirds_2026.xlsx" },
      { by: "Phoenix Baker", text: <>nominated <B>Southern Brown Bandicoot</B> as a sensitive species (NM00012)</>, time: "4 Dec 2026" },
    ],
  },
  {
    heading: "3 Dec 2026",
    entries: [
      { by: "Lana Steiner", text: <>added attachment <B>Roost survey map.pdf</B></>, time: "3 Dec 2026, 4:30 pm", detail: "On Coorong north lagoon" },
      { by: "Maya Dewitt", text: <>added site <B>Coorong north lagoon</B></>, time: "3 Dec 2026, 3:10 pm" },
      created,
    ],
  },
];

export function AuditScreens({ start }: { start: number }): ReactNode {
  return (
    <>
      <Frame id="audit-new" number={start} title="Project audit log: Just registered" note="The project's Audit Log tab after Create project">
        <ProjectPage tab="Audit Log">
          <AuditTab created={{ on: "3 Dec 2026", ...OLIVIA }} modified={{ on: "3 Dec 2026", ...OLIVIA }} days={[{ ...createdDay, heading: "3 Dec 2026" }]} />
        </ProjectPage>
      </Frame>

      <Frame id="audit-edited" number={start + 1} title="Project audit log: After an edit" note="One save with one change, folded to a line">
        <ProjectPage tab="Audit Log">
          <AuditTab created={{ on: "3 Dec 2026", ...OLIVIA }} modified={{ on: "4 Dec 2026", ...OLIVIA }} days={[editedDay, createdDay]} />
        </ProjectPage>
      </Frame>

      <Frame id="audit-edited-open" number={start + 2} title="Project audit log: A change opened" note="The chevron shows the old and the new value in full">
        <ProjectPage tab="Audit Log">
          <AuditTab
            created={{ on: "3 Dec 2026", ...OLIVIA }}
            modified={{ on: "4 Dec 2026", ...OLIVIA }}
            days={[{ ...editedDay, entries: [{ ...editedDay.entries[0], open: 0 }] }, createdDay]}
          />
        </ProjectPage>
      </Frame>

      <Frame id="audit-life" number={start + 3} title="Project audit log: A project with a history" note="Saves, datasets and their moves, a nomination, an attachment and a record, by day">
        <ProjectPage tab="Audit Log">
          <AuditTab created={{ on: "3 Dec 2026", ...OLIVIA }} modified={{ on: "4 Dec 2026", ...OLIVIA }} days={[{ ...life[0], entries: life[0].entries.map((e, i) => (i === 0 ? { ...e, open: 2 } : e)) }, life[1]]} />
        </ProjectPage>
      </Frame>
    </>
  );
}
