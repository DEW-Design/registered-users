"use client";

// The tables of the Monitoring Assessment tabs that are worked out from the records under a visit, other than Red Alert Weeds and Plant Diversity: Structural Diversity A, Structural Diversity B, Tree Health
// and Habitat, Ferals and Fauna Species Diversity (the BCM application's tabs, the data entry manual pages 37 to 43; the designer, 7 Dec 2026: "build the accordions for the five remaining tabs").
//
// A record row of type "visitTable", read only and worked out, never typed. Its value names the table. Where each table's rows come from, by the sheet's category and level:
//   structA   "struct diversity a", a Community observation per cover type under the visit (cover type, cover, comments)
//   structB   "struct diversity b", a Community observation per life form (cover type, cover, up to three species from the Plant Diversity list, fewer than ten individuals, comments)
//   trees     "tree health", an Individual occurrence per tree (the species) with an Individual observation (tree type, dead, trunks, distance, bearing, GBH, dieback, mistletoe clumps, canopy, leaf damage,
//             hollows, comments); the manual asks for the ten closest trees
//   ferals    "ferals", a Population occurrence per species (name and common name) with a Population observation (active sign, count, search radius, search area)
//   fauna     "fauna sp diversity", a Population occurrence per species (name, comments)
// Each row of a table is read from the observation (or, for fauna, the occurrence), the species from its occurrence, so a figure corrected on the record is the one the table shows. The headings are the BCM
// form's own where the manual gives them (the form's #Trunks, Dist (m), Bear, %Dieback, #Clumps, %Canopy, %Leaf); CONTRACTS 2.15 would write a derived view's fields as its source does, and the BCM's words are
// the designer's instruction, named and logged as the override (0.1), as for the Red Alert Weeds and Plant Diversity tables.
//
// A second row type, "visitFigure", is one worked-out number of the visit: the fallen logs of the Tree Health tab (the manual: "in the box next to [Data collected], type in the number of fallen logs"; the sheet's
// "no fallen logs", a Community observation).

import type { ReactNode } from "react";
import { DerivedTable, type DerivedGroup } from "./derived-table";
import { useEditStore } from "./edit-store";
import { commonNameOf } from "./species-list";
import type { SurveyRecord } from "./survey-data";

const NONE = "None recorded";

const valueOf = (record: SurveyRecord, sectionId: string, label: string) =>
  record.sections
    .find((s) => s.id === sectionId)
    ?.rows?.find((r) => r.label === label)?.value ?? "";
const given = (v: string) =>
  v && v !== "Not provided" && v !== "None recorded" ? v : "";

type Source = [section: string, label: string];
interface Col {
  id: string;
  label: string;
  width: number;
  /** Read from the row's record (an observation, or the occurrence for fauna). */
  from?: Source;
  /** The species, from the occurrence: the scientific name in italics with the common name under it. */
  species?: boolean;
  /** Read from the species' occurrence. */
  fromOccurrence?: Source;
}
interface Config {
  label: string;
  /** The section id an observation carries, or "occurrence" for a table of occurrences. */
  section: string;
  columns: Col[];
}

const COMMENT: Source = ["details", "Observation comment"];

export const VISIT_TABLES: Record<string, Config> = {
  structA: {
    label: "Structural diversity A",
    section: "bcmStructA",
    columns: [
      {
        id: "type",
        label: "Cover type",
        width: 200,
        from: ["bcmStructA", "Cover types"],
      },
      { id: "cover", label: "Cover", width: 80, from: ["bcmStructA", "Cover"] },
      { id: "comment", label: "Comments", width: 250, from: COMMENT },
    ],
  },
  structB: {
    label: "Structural diversity B",
    section: "bcmStructB",
    columns: [
      {
        id: "type",
        label: "Life form",
        width: 150,
        from: ["bcmStructB", "Cover types"],
      },
      { id: "cover", label: "Cover", width: 70, from: ["bcmStructB", "Cover"] },
      {
        id: "s1",
        label: "Species 1",
        width: 170,
        from: ["bcmStructB", "Species 1"],
      },
      {
        id: "s2",
        label: "Species 2",
        width: 170,
        from: ["bcmStructB", "Species 2"],
      },
      {
        id: "s3",
        label: "Species 3",
        width: 170,
        from: ["bcmStructB", "Species 3"],
      },
      {
        id: "few",
        label: "<10",
        width: 55,
        from: ["bcmStructB", "Fewer than 10 individuals"],
      },
      { id: "comment", label: "Comments", width: 170, from: COMMENT },
    ],
  },
  trees: {
    label: "Tree health and habitat",
    section: "bcmTree",
    columns: [
      { id: "species", label: "Species", width: 190, species: true },
      { id: "type", label: "Type", width: 70, from: ["bcmTree", "Tree type"] },
      { id: "dead", label: "Dead", width: 55, from: ["bcmTree", "Dead"] },
      {
        id: "trunks",
        label: "#Trunks",
        width: 70,
        from: ["bcmTree", "Trunks"],
      },
      {
        id: "dist",
        label: "Dist (m)",
        width: 70,
        from: ["bcmTree", "Distance (m)"],
      },
      {
        id: "bear",
        label: "Bear",
        width: 55,
        from: ["bcmTree", "Bearing (degrees)"],
      },
      { id: "gbh", label: "GBH", width: 60, from: ["bcmTree", "GBH (cm)"] },
      {
        id: "dieback",
        label: "%Dieback",
        width: 80,
        from: ["bcmTree", "Dieback"],
      },
      {
        id: "clumps",
        label: "#Clumps",
        width: 75,
        from: ["bcmTree", "Mistletoe clumps"],
      },
      {
        id: "canopy",
        label: "%Canopy",
        width: 80,
        from: ["bcmTree", "Canopy"],
      },
      {
        id: "leaf",
        label: "%Leaf",
        width: 65,
        from: ["bcmTree", "Leaf damage"],
      },
      {
        id: "hollows",
        label: "Hollows",
        width: 70,
        from: ["bcmTree", "Hollows"],
      },
      { id: "comment", label: "Comments", width: 200, from: COMMENT },
    ],
  },
  ferals: {
    label: "Ferals",
    section: "bcmFeral",
    columns: [
      { id: "species", label: "Species", width: 190, species: true },
      {
        id: "sign",
        label: "Active sign",
        width: 130,
        from: ["bcmFeral", "Active sign"],
      },
      {
        id: "count",
        label: "Count",
        width: 70,
        from: ["species", "Number observed"],
      },
      {
        id: "radius",
        label: "Search radius (m)",
        width: 130,
        from: ["bcmFeral", "Search radius (m)"],
      },
      {
        id: "area",
        label: "Search area",
        width: 110,
        from: ["bcmFeral", "Search area"],
      },
    ],
  },
  fauna: {
    label: "Fauna species diversity",
    section: "occurrence",
    columns: [
      { id: "species", label: "Species", width: 220, species: true },
      {
        id: "comment",
        label: "Comments",
        width: 380,
        from: ["details", "Occurrence comment"],
      },
    ],
  },
};

/** An occurrence of the fauna tab: a Population occurrence the first lab names "Fauna species diversity: ...". */
const isFauna = (r: SurveyRecord) =>
  r.kind === "occurrence" && r.summary.startsWith("Fauna species diversity");

function SpeciesCell({ occurrence }: { occurrence: SurveyRecord | undefined }) {
  if (!occurrence) return null;
  const common = commonNameOf(occurrence);
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-sm text-primary italic">
        {occurrence.scientificName ?? occurrence.name}
      </span>
      {common && <span className="text-xs text-tertiary">{common}</span>}
    </span>
  );
}

export function VisitTable({
  table,
  visitId,
}: {
  table: string;
  visitId: string;
}) {
  const store = useEditStore();
  const config = VISIT_TABLES[table];
  if (!config) return null;
  const records = store.subtreeOf(visitId);
  const sources =
    config.section === "occurrence"
      ? records.filter(isFauna)
      : records.filter(
          (r) =>
            r.kind === "observation" &&
            r.sections.some((s) => s.id === config.section),
        );
  const rows = sources.map((record) => {
    const occurrence =
      record.kind === "occurrence" ? record : store.recordById(record.parentId);
    const cells: Record<string, ReactNode> = {};
    for (const c of config.columns) {
      cells[c.id] = c.species ? (
        <SpeciesCell occurrence={occurrence} />
      ) : (
        <span className="text-sm text-secondary tabular-nums">
          {c.from ? given(valueOf(record, c.from[0], c.from[1])) : ""}
        </span>
      );
    }
    return { id: record.id, cells };
  });
  if (rows.length === 0) return <span className="text-quaternary">{NONE}</span>;
  const groups: DerivedGroup[] = [
    {
      columns: config.columns.map(({ id, label, width }) => ({
        id,
        label,
        width,
      })),
    },
  ];
  // The first column is held at the left: where it is not the species it is the cover type or life form, which names the row.
  return <DerivedTable ariaLabel={config.label} groups={groups} rows={rows} />;
}

/** One worked-out number of the visit, by name. Today: "fallenLogs". */
export function VisitFigure({
  figure,
  visitId,
}: {
  figure: string;
  visitId: string;
}) {
  const store = useEditStore();
  if (figure !== "fallenLogs") return null;
  const logs = store
    .subtreeOf(visitId)
    .find(
      (r) =>
        r.kind === "observation" && r.sections.some((s) => s.id === "bcmLogs"),
    );
  const n = logs
    ? given(valueOf(logs, "bcmLogs", "Number of fallen logs"))
    : "";
  return n ? (
    <span className="tabular-nums">{n}</span>
  ) : (
    <span className="text-quaternary">{NONE}</span>
  );
}
