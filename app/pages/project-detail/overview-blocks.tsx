"use client";

// The blocks of the Overview, one per kind of answer Add Project takes (the designer, 19 Nov 2026, from the Folded option of /proto/project-overview): a place (the extent), a short list (focus
// areas), a list with a note each (methodologies), facts (permit numbers), and a state with a row per kind (restrictions), in chapters that fold. What a person typed is shown the way it was typed: a
// list is a list. Each chapter is Add Project's own step title and says its answer while it is closed; the whole closed chapter is the thing to press, not its title alone.
//
// Type is the page's own: a chapter is the Section heading (18px 600), a label is "Targeted taxon" (12px 600, uppercase, tracked, quaternary), a value is 14px primary, a note 14px tertiary.

import { useState, type ReactNode } from "react";
import { ChevronDown } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { EmbeddedTable } from "@/app/pages/_shared/embedded-table";
import { SpeciesStatusTable, type SpeciesStatusRow } from "@/app/pages/project-registration/species-restriction";
import { projectNomination, projectNominationState, type Nomination } from "@/app/pages/_shared/nominations/nomination-data";
import { useNominations } from "@/app/pages/_shared/nominations/nomination-store";
import { LocationDetailsTable } from "@/app/pages/_shared/location-details-table";
import { ExpandableMap } from "@/app/pages/_shared/map-search/expandable-map";
import { cx } from "@/utils/cx";
import { useEditStore } from "./edit-store";
import type { Content, RestrictionItem } from "./overview-content";
import { Label, SECTION_LABEL } from "./people-summary";

// ── A chapter that folds ──

/** A chapter of the Overview. Closed it is one pressable block, its title and the answer it holds (`peek`) together, so the whole of it opens the chapter; open, its title is the toggle and what is in it follows. `mounted` is
 *  whether it has been opened once: its content is drawn from then on and only hidden while closed, so a card being edited in it keeps its draft. */
export function FoldedChapter({
  id,
  title,
  peek,
  note,
  action,
  open,
  mounted,
  onToggle,
  foldable = true,
  children,
}: {
  id: string;
  title: string;
  /** What the chapter holds, in a line or three, shown while it is closed. Text only: it sits inside the button that opens the chapter. */
  peek?: ReactNode;
  /** Beside the title while it is closed (a card that needs details). */
  note?: ReactNode;
  /** The chapter's own buttons ("Edit details", "Add restriction"), on its title row beside the chevron: shown while the chapter is pointed at or one has focus, and always where there is no hover. They sit beside the toggle, not inside it (a button cannot hold a button). */
  action?: ReactNode;
  open: boolean;
  mounted: boolean;
  onToggle: () => void;
  /** False where `peek` is the whole of what the chapter holds: opening it would only move the same words, so it has no toggle and no chevron, and shows its title, its buttons and that line (the designer, 10 Dec 2026: "privacy and restriction accordion feels really weird"). */
  foldable?: boolean;
  children: ReactNode;
}) {
  const titleId = `${id}-title`;
  const peekId = `${id}-peek`;
  return (
    <section id={id} aria-labelledby={titleId} className="group/chapter relative scroll-mt-4 border-t border-secondary px-6 py-5 first:border-t-0">
      <div className="relative">
      {!foldable ? (
        <div className="flex flex-col gap-3 py-2">
          <h2 id={titleId} className="m-0 flex min-h-8 items-center gap-2 text-lg font-semibold text-primary">
            {title}
            {note}
          </h2>
          {peek}
        </div>
      ) : (
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-labelledby={titleId}
          aria-describedby={!open && peek ? peekId : undefined}
          onClick={onToggle}
          className={cx(
            "-mx-3 flex w-[calc(100%+1.5rem)] cursor-pointer flex-col gap-3 group/toggle rounded-lg px-3 py-2 text-left outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2",
          )}
        >
          <span className="flex min-h-8 w-full items-center justify-between gap-4">
            <span id={titleId} className="flex items-center gap-2 text-lg font-semibold text-primary">
              {title}
              {!open && note}
            </span>
            {/* The only thing that answers a pointer: the chevron takes the ghost fill (32px box, 6px radius, CONTRACTS 2.16) while the block is pointed at, and the 20px glyph stays where it was (-m-1.5). The block is still pressable all over; the title row and the buttons beside it do not change. */}
            <span className="-m-1.5 flex size-8 shrink-0 items-center justify-center rounded-md transition-colors duration-100 group-hover/toggle:bg-primary_hover">
              <ChevronDown className={cx("size-5 text-fg-quaternary transition-transform duration-150", open && "rotate-180")} />
            </span>
          </span>
          {!open && peek && (
            <span id={peekId} className="block w-full">
              {peek}
            </span>
          )}
        </button>
      </h2>
      )}
      {action && (
        // The title row is 32px (`min-h-8`) inside the toggle's 8px of padding, so a 32px button has the same 8px above and below it; and it ends 12px before the chevron's hover box (32px, the 20px glyph centred in it), not touching it.
        <div className={cx("absolute top-2 flex items-center gap-2 transition-opacity focus-within:opacity-100 group-focus-within/chapter:opacity-100", "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/chapter:opacity-100", foldable ? "right-[2.375rem]" : "right-0")}>{action}</div>
      )}
      </div>
      {foldable && mounted && (
        <div inert={!open} className={cx("flex flex-col gap-6 pt-5", !open && "hidden")}>
          {children}
        </div>
      )}
    </section>
  );
}

/** One answer in a closed chapter's line: its label, then the value. Spans, because it sits inside a button. */
export function Peek({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <span className={SECTION_LABEL}>{label}</span>
      <span className="text-sm text-primary">{children}</span>
    </span>
  );
}

/** The label above the map: the same label row as the other blocks, so the first label of each column of a chapter sits on one line (the card's edit is the section's "Edit details" button, so nothing sits beside the label to make this row taller). */
const Head = ({ children }: { children: ReactNode }) => <Label>{children}</Label>;

/** A short answer as a chip: the page's own (12px 500, a rounded outline). */
export const Chip = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center rounded-full border border-secondary bg-secondary px-2.5 py-1 text-xs font-medium text-secondary">{children}</span>
);

/** A link-style fold: "Show coordinates". */
function FoldButton({ open, onToggle, show, hide }: { open: boolean; onToggle: () => void; show: string; hide: string }) {
  return (
    <Button color="link-gray" size="sm" iconTrailing={ChevronDown} aria-expanded={open} onClick={onToggle} className="self-start">
      {open ? hide : show}
    </Button>
  );
}

// ── A place ──

export function ExtentBlock({ c, mapClass = "h-64" }: { c: Content; mapClass?: string }) {
  const [coords, setCoords] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Head>Geographic extent</Head>
      {c.boundary && (
        // The map draws its own frame (a border and a corner radius): it is given the height here, not wrapped in a second frame, whose corners showed round the map's (a double edge).
        <ExpandableMap title="Geographic extent" boundaries={[{ ...c.boundary, id: "project-extent" }]} onBoundaryAdd={() => {}} activeDrawTool={null} onDrawToolChange={() => {}} className={mapClass} />
      )}
      <p className="text-sm text-primary">{c.extentText}</p>
      {c.centre && (
        <>
          <FoldButton open={coords} onToggle={() => setCoords((o) => !o)} show="Show coordinates" hide="Hide coordinates" />
          {coords && <LocationDetailsTable lat={c.centre[0]} lon={c.centre[1]} />}
        </>
      )}
    </div>
  );
}

// ── Short lists and facts ──

export function TaxonBlock({ c }: { c: Content }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label>Targeted taxon</Label>
      {c.taxa.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {c.taxa.map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
        </div>
      ) : (
        <p className="text-sm text-quaternary">Not provided</p>
      )}
    </div>
  );
}

/** The permit numbers of the project's datasets, rolled up. They are entered on a dataset, so this is a read-only line, shown only when there is one. */
export function PermitNumbersBlock({ c }: { c: Content }) {
  if (c.permitNumbers.length === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label>{c.permitNumbers.length > 1 ? "Permit numbers" : "Permit number"}</Label>
      <p className="text-sm text-primary">{c.permitNumbers.join(", ")}</p>
    </div>
  );
}

// ── Methodology: the kind, then each methodology with its own note ──

export function MethodologyBlock({ c }: { c: Content }) {
  const hasNotes = c.methodologies.some((m) => m.note);
  const rows = c.methodologies.map((m, i) => ({ id: String(i), ...m }));
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label>Methodology</Label>
      {c.methodKind ? <p className="text-sm text-primary">{c.methodKind}</p> : <p className="text-sm text-quaternary">Not provided</p>}
      {rows.length > 1 || hasNotes ? (
        <EmbeddedTable
          ariaLabel="Methodologies"
          columns={[
            { id: "name", label: "Methodology", isRowHeader: true, className: hasNotes ? "w-[40%]" : "w-full" },
            ...(hasNotes ? [{ id: "note", label: "Variations, limitations and biases", className: "w-[60%]" }] : []),
          ]}
          rows={rows}
          cell={(r, col) => (col === "name" ? <span className="text-primary">{r.name}</span> : r.note)}
          minWidth="min-w-[420px]"
        />
      ) : (
        rows.length === 1 && <p className="text-sm text-primary">{rows[0].name}</p>
      )}
      {c.legacy && (
        <div className="flex max-w-prose flex-col gap-3 text-sm">
          {c.legacy.methodology && <p className="text-primary">{c.legacy.methodology}</p>}
          {c.legacy.limitations && (
            <div className="flex flex-col gap-1">
              <Label>Variations, limitations and biases</Label>
              <p className="text-primary">{c.legacy.limitations}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── A restriction: its name, and what was entered, all shown ──

/** A species row with the standing of its nomination, where one was made from this project. */
function withNomination(row: SpeciesStatusRow, n: Nomination | undefined): SpeciesStatusRow {
  switch (projectNominationState(n)) {
    case "draft":
      return { ...row, status: "Nomination not sent", tone: "gray" };
    case "pending":
      return { ...row, status: "Under review", tone: "brand" };
    case "returned":
      return { ...row, status: "Returned for more information", tone: "warning" };
    case "accepted":
      return { ...row, status: "Restricted", tone: "warning" };
    case "rejected":
      return { ...row, status: "Not accepted", tone: "gray" };
    default:
      return row;
  }
}

/** A restriction of the Privacy and restrictions chapter. It was an accordion row that opened to its facts (the designer, 1 Dec 2026: "this component accordion is misbehaving - can we have the table we're showing in the
 *  project creation form instead? this looks inconsistent with that"): its name and icon, then what it holds, shown. A Species restriction is the table Add Project shows (`SpeciesStatusTable`, read only); the others are
 *  their facts as a list. `reserve` leaves room at the end of the title row for the card's "Details needed" badge and its edit and remove icons. */
export function RestrictionRow({ item, reserve }: { item: RestrictionItem; reserve: boolean }) {
  const Icon = item.icon;
  // A species the person nominated from this project says where its nomination stands (the designer, 1 Dec 2026): with the panel it stays under review, accepted it is restricted.
  const { meta } = useEditStore();
  const nominations = useNominations();
  const rows = (item.speciesRows ?? []).map((row) => withNomination(row, projectNomination(nominations, meta.id, row.id)));
  // The table already says each species and its concept; what remains is the justification and what is expected.
  const facts = rows.length > 0 ? item.facts.filter((f) => f.label !== "Species" && f.label !== "Restricted concept") : item.facts;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-secondary bg-primary px-4 py-3">
      <div className={cx("flex items-center gap-3", reserve && "pr-24")}>
        <Icon className="size-4 shrink-0 text-fg-quaternary" />
        <span className="text-sm font-medium text-primary">{item.title}</span>
      </div>
      {rows.length > 0 ? (
        <SpeciesStatusTable ariaLabel={`${item.title}: species`} rows={rows} statusLabel="Restriction" />
      ) : (
        item.facts.length === 0 && <p className="m-0 pl-7 text-sm text-tertiary">{item.summary}</p>
      )}
      {facts.length > 0 && (
        <dl className="m-0 flex flex-col gap-2 pl-7">
          {facts.map((f, i) => (
            <div key={`${f.label}${i}`} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
              <dt className="text-sm text-tertiary">{f.label}</dt>
              <dd className="max-w-prose text-sm text-primary">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
