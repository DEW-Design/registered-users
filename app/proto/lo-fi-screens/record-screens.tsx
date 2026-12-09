import type { ReactNode } from "react";
import { displayValue, fieldTypeOf, type FieldType } from "@/app/pages/project-detail/field-schema";
import { emptyFieldKeys, isSectionShown, sectionFieldEntries, sectionHasContent, sectionShownInEdit } from "@/app/pages/project-detail/field-visibility-store";
import { autoName, createRecord } from "@/app/pages/project-detail/record-rules";
import { SURVEY_RECORDS, type MetaRow, type MetaSection, type SurveyRecord } from "@/app/pages/project-detail/survey-data";
import { Area, Btn, Check, Field, Frame, Link, Placeholder, Radio, Table } from "./lofi";

// LAB, not product (CONTRACTS 5.4). Every kind and type of record, in the three states the record page has, in the low fidelity style (see lofi.tsx): View, Edit, and Edit with every card's Manage concepts open. Ten event types, two
// occurrence types and four observation types: sixteen records, forty-eight frames.
//
// Nothing here is written out by hand: the records are the project's own sample records (`SURVEY_RECORDS`), and a type the sample has no record of is a new record as Add creates it (`createRecord`, with the essentials filled in).
// What each state shows follows the app's own rules, read from `field-visibility-store.ts` and `field-schema.ts`: a view leaves out a concept with no value and a card with nothing in it; an edit card shows the same concepts,
// each as the control its type has, with "Manage concepts" (shown over total) and a remove; Manage concepts lists every concept of the card, an identifier or a required concept ticked and "Always shown", an empty one unticked.
// So the frames cannot disagree with the screen, and a concept added to a type shows up here by itself.

export const RECORD_TYPES = {
  event: ["Site", "Visit", "Transect", "Quadrat", "Block", "Ramble", "Trap", "Opportune", "Point intercept", "Custom event"],
  occurrence: ["Individual", "Population"],
  observation: ["Individual", "Population", "Non-biotic", "Community"],
} as const;
type Kind = keyof typeof RECORD_TYPES;
const KIND_LABEL: Record<Kind, string> = { event: "Event", occurrence: "Occurrence", observation: "Observation" };
const MODES = [
  { id: "view", label: "View" },
  { id: "edit", label: "Edit" },
  { id: "manage", label: "Manage concepts" },
] as const;
type Mode = (typeof MODES)[number]["id"];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const recordFrameId = (kind: Kind, type: string, mode: Mode) => `${kind}-${slug(type)}-${mode}`;

/** Every frame of this set, in order, for the page's index. */
export function recordFrames(): { group: string; id: string; title: string }[] {
  const out: { group: string; id: string; title: string }[] = [];
  for (const kind of Object.keys(RECORD_TYPES) as Kind[])
    for (const type of RECORD_TYPES[kind]) for (const m of MODES) out.push({ group: `${KIND_LABEL[kind]} types`, id: recordFrameId(kind, type, m.id), title: `${KIND_LABEL[kind]}: ${type}, ${m.label.toLowerCase()}` });
  return out;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function niceDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
}

const PROJECT = { name: "Adelaide Hills Bushland Survey", code: "BD-5039" };
const SITE = SURVEY_RECORDS.find((r) => r.kind === "event" && r.type === "Site") ?? null;

/** The project's own sample record of this kind and type, or a new one as Add creates it. */
function recordFor(kind: Kind, type: string): { record: SurveyRecord; sample: boolean } {
  const found = SURVEY_RECORDS.find((r) => r.kind === kind && r.type === type);
  if (found) return { record: found, sample: true };
  const parentEvent = kind === "event" && (type === "Visit" || type === "Point intercept") ? SURVEY_RECORDS.find((r) => r.kind === "event" && r.type === "Visit") ?? SITE : SITE;
  // Saved without a name, a record is named as the app names it (`autoName`: "Opportune OP00501").
  const made = createRecord({ kind, type, parent: parentEvent, name: "", date: "2026-12-04", recordedBy: "Olivia Wyatt", records: SURVEY_RECORDS });
  return { record: { ...made, name: autoName(made) }, sample: false };
}

const kindType = (r: SurveyRecord) => `${KIND_LABEL[r.kind]}-${r.type}`;

/** Where the record sits: the project, then each event down to its parent. */
function hierarchyOf(record: SurveyRecord): { name: string; line: string }[] {
  const chain: SurveyRecord[] = [];
  let at: SurveyRecord | undefined = record.parentId ? SURVEY_RECORDS.find((r) => r.id === record.parentId) : undefined;
  while (at) {
    chain.unshift(at);
    at = at.parentId ? SURVEY_RECORDS.find((r) => r.id === at!.parentId) : undefined;
  }
  return [{ name: PROJECT.name, line: `Project, ${PROJECT.code}` }, ...chain.map((r) => ({ name: r.name, line: `${kindType(r)}, ${r.code}` })), { name: record.name || "New record", line: `${kindType(record)}, ${record.code}` }];
}

// ---- the values, and the control each concept is edited with -------------------------------------------------------------

const view = (row: MetaRow, rows: MetaRow[]) => displayValue(row, rows).replaceAll(" | ", ", ");

function Control({ row, rows, type }: { row: MetaRow; rows: MetaRow[]; type: FieldType }) {
  const v = view(row, rows);
  switch (type) {
    case "system":
    case "derived":
    case "score":
      return (
        <p className="m-0 flex items-center gap-2 text-sm text-gray-700">
          <span className="rounded border border-gray-300 px-1 text-[10px] text-gray-500 uppercase">Set by the system</span>
          {v}
        </p>
      );
    case "textarea":
      return <Area value={v} rows={2} />;
    case "yesno":
      return (
        <div className="flex gap-6">
          <Radio on={v === "Yes"} label="Yes" />
          <Radio on={v === "No"} label="No" />
        </div>
      );
    case "date":
      return <Field value={v} icon="calendar" wide />;
    case "select":
    case "vocab":
    case "codes":
    case "species":
    case "multi":
    case "people":
      return <Field value={v} icon="chevron" wide />;
    case "images":
      return (
        <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-gray-400 text-sm text-gray-600">
          {v === "Not provided" ? "No images yet" : v} <span className="ml-2">
            <Link>Add images</Link>
          </span>
        </div>
      );
    default:
      return <Field value={v} wide />;
  }
}

/** A card's rows that are on the record: those with a value, as the app leaves the empty ones out until they are ticked in Manage concepts. */
function shownRows(section: MetaSection, empty: Set<string>): MetaRow[] {
  return (section.rows ?? []).filter((r) => r.label !== "Custom properties" && !empty.has(`${section.id}:${r.label}`));
}

/** What a card holds besides its rows: a map, a table of measurements, trap types, scores. */
function Extras({ section }: { section: MetaSection }) {
  return (
    <>
      {section.withMap && <Placeholder label="Map of the record's location" height={130} />}
      {section.measurements && section.measurements.length > 0 && (
        <Table heads={["Measurement", "Value", "Unit"]} rows={section.measurements.map((m) => [m.type, m.value, m.unit])} />
      )}
      {section.trapEffort && <p className="m-0 text-sm text-gray-700">{section.trapEffort.length === 0 ? "No trap types yet." : `${section.trapEffort.length} trap types, each with its effort and specs.`}</p>}
      {section.landscape && <p className="m-0 text-sm text-gray-700">Landscape context scores, worked out from the location.</p>}
      {section.overstorey && <p className="m-0 text-sm text-gray-700">Overstorey: canopy type, projected foliage cover and readings.</p>}
      {section.siteScores && <p className="m-0 text-sm text-gray-700">Site scores, from the Bushland Assessment scoresheet.</p>}
    </>
  );
}

function ViewCard({ section, empty }: { section: MetaSection; empty: Set<string> }) {
  const rows = shownRows(section, empty);
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-300 p-5">
      <p className="m-0 text-sm font-semibold text-gray-950">{section.title}</p>
      <Extras section={section} />
      {rows.length > 0 && (
        <div className="flex flex-col">
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[200px_minmax(0,1fr)] gap-6 border-t border-gray-300 py-2.5 first:border-t-0">
              <p className="m-0 text-sm text-gray-600">{r.label}</p>
              <p className="m-0 text-sm text-gray-950">{view(r, section.rows ?? [])}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** The checklist the Manage concepts button opens: under the button, at the card's right, as the app's popover is. */
function ManageList({ section, empty }: { section: MetaSection; empty: Set<string> }) {
  const fields = sectionFieldEntries(section);
  if (fields.length === 0) return null;
  return (
    <div className="absolute top-[68px] right-5 z-10 w-[264px] rounded-lg border border-gray-950 bg-primary p-2 shadow-sm">
      {fields.map((f) => (
        <div key={f.key} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5">
          <Check on={f.locked || !empty.has(f.key)} label={f.label} />
          {f.locked && <span className="text-xs whitespace-nowrap text-gray-500">Always shown</span>}
        </div>
      ))}
    </div>
  );
}

function EditCard({ section, empty, open }: { section: MetaSection; empty: Set<string>; open: boolean }) {
  const rows = shownRows(section, empty);
  const fields = sectionFieldEntries(section);
  const shown = fields.filter((f) => f.locked || !empty.has(f.key)).length;
  return (
    // Tall enough for the open checklist, which hangs from the button over the card (the app's popover scrolls past eight rows; a drawing shows every concept).
    <div className="relative flex flex-col gap-4 rounded-lg border-2 border-gray-950 p-5" style={open ? { minHeight: 90 + fields.length * 34 } : undefined}>
      <div className="flex items-center justify-between">
        <p className="m-0 text-sm font-semibold text-gray-950">{section.title}</p>
        <span className="flex items-center gap-3">
          <span className={"inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium text-gray-950 " + (open ? "border-gray-950 bg-gray-100" : "border-gray-300 bg-primary")}>
            Manage concepts <span className="font-normal text-gray-600">{shown}/{fields.length}</span>
          </span>
          <span className="text-xs text-gray-500">Remove</span>
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Extras section={section} />
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[200px_minmax(0,1fr)] items-start gap-6 border-t border-gray-300 pt-3 first:border-t-0 first:pt-0">
            <p className="m-0 pt-2 text-sm text-gray-600">{r.label}</p>
            <div className="max-w-[400px]">
              <Control row={r} rows={section.rows ?? []} type={fieldTypeOf(r)} />
            </div>
          </div>
        ))}
      </div>
      {open && <ManageList section={section} empty={empty} />}
    </div>
  );
}

function RecordPage({ record, mode }: { record: SurveyRecord; mode: Mode }) {
  const empty = emptyFieldKeys(record);
  const sections = record.sections.filter((s) => (mode === "view" ? isSectionShown(s, new Set()) && sectionHasContent(s) : sectionShownInEdit(s, empty)));
  const off = record.sections.filter((s) => !sections.includes(s) && s.id !== "custom");
  const parent = record.parentId ? SURVEY_RECORDS.find((r) => r.id === record.parentId) : undefined;
  const hierarchy = hierarchyOf(record);
  const name = record.name;
  return (
    <div className="flex flex-col gap-5 rounded-xl bg-primary p-6">
      <p className="m-0 border-b border-gray-300 pb-3 text-sm text-gray-600">
        {PROJECT.name} <span className="px-1">&gt;</span> <span className="text-gray-950">{name}</span>
      </p>
      <div className="flex gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-col gap-1">
            <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{kindType(record)}</p>
            <p className="m-0 text-2xl font-semibold text-gray-950">{name}</p>
            <p className="m-0 flex flex-wrap gap-x-6 text-sm text-gray-600">
              <span>
                Type <span className="text-gray-950">{record.type}</span>
              </span>
              <span>
                Parent <span className="text-gray-950">{parent ? `${parent.code} - ${parent.name}` : `${PROJECT.code} - ${PROJECT.name}`}</span>
              </span>
              <span>
                Start date <span className="text-gray-950">{niceDate(record.date)}</span>
              </span>
            </p>
          </div>
          {mode === "view" && (
            <div className="flex gap-2">
              <Btn>Add</Btn>
              <Btn>Edit</Btn>
              <Btn>More</Btn>
            </div>
          )}
          <p className="m-0 text-xs text-gray-600">{sections.length} sections</p>
          {sections.map((s) => (mode === "view" ? <ViewCard key={s.id} section={s} empty={empty} /> : <EditCard key={s.id} section={s} empty={empty} open={mode === "manage"} />))}
          {mode !== "view" && (
            <>
              <p className="m-0 text-sm text-gray-700">
                <Link>+ Add section</Link>
                {off.length > 0 && <span className="text-gray-500"> {off.map((s) => s.title).join(", ")}</span>}
              </p>
              <div className="flex items-center justify-between border-t border-gray-300 pt-4">
                <span className="text-sm text-gray-600">
                  Editing <span className="font-semibold text-gray-950">every section</span>
                </span>
                <span className="flex gap-3">
                  <Btn>Cancel</Btn>
                  <Btn kind="primary">Save changes</Btn>
                </span>
              </div>
            </>
          )}
        </div>
        <div className="flex w-[300px] shrink-0 flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-lg border border-gray-300 p-4">
            <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">Record</p>
            {[
              ["Type", kindType(record)],
              ["ID", record.code],
              ["Date", niceDate(record.date)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-gray-600">{k}</span>
                <span className="text-gray-950">{v}</span>
              </div>
            ))}
            <p className="m-0 mt-2 border-t border-gray-300 pt-3 text-sm text-gray-600">Location in hierarchy</p>
            {hierarchy.map((h, i) => (
              <div key={h.name + i} className="flex flex-col" style={{ paddingLeft: i * 10 }}>
                <span className={"text-sm " + (i === hierarchy.length - 1 ? "font-semibold text-gray-950" : "text-gray-700")}>{h.name}</span>
                <span className="text-xs text-gray-500">{h.line}</span>
              </div>
            ))}
          </div>
          {mode === "view" && (
            <div className="flex flex-col gap-2 rounded-lg border border-gray-300 p-4">
              <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">Location</p>
              <Placeholder label="Map" height={110} />
              <p className="m-0 text-xs text-gray-600">
                {record.lat.toFixed(3)}, {record.lon.toFixed(3)} (GDA2020)
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function RecordScreens({ start }: { start: number }): ReactNode {
  let n = start;
  const frames: ReactNode[] = [];
  for (const kind of Object.keys(RECORD_TYPES) as Kind[]) {
    for (const type of RECORD_TYPES[kind]) {
      const { record, sample } = recordFor(kind, type);
      for (const m of MODES) {
        frames.push(
          <Frame key={recordFrameId(kind, type, m.id)} id={recordFrameId(kind, type, m.id)} number={n} title={`${KIND_LABEL[kind]}: ${type}, ${m.label.toLowerCase()}`} note={sample ? `Sample record ${record.code}` : "A new record, as Add creates it"}>
            <RecordPage record={record} mode={m.id} />
          </Frame>,
        );
        n += 1;
      }
    }
  }
  return <>{frames}</>;
}
