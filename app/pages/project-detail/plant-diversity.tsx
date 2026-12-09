"use client";

// Plant Diversity of a visit: the BCM application's Monitoring Assessment form, Plant Diversity tab (the designer's screenshot, 6 Dec 2026): one table of the plants recorded at the site, with the figures the
// four indicators are worked out from.
//
// A record row of type "plantDiversity", read only and worked out, never typed. How the data gets here (the data entry manual, "Use the Plant Diversity Tab", pages 33 to 36, and the concept sheet's category
// "plant diversity", level "population occurrence" and "population occurrence - observation"): a plant is a Population occurrence of the visit, named by its species, with a Population observation under it. The
// observation carries what the tab asks for: its own "Plant diversity" section (Weed or native, Species comment, the weed's Fewer than 10 plants, Weed cover, Among the five most abundant weeds, Threat score, the
// grazing counts and their shares, Life stages grazed, the numbers of adults, juveniles and seedlings, Distinct height classes), and, from the observation's own Species section, Number observed (the Total of the
// grazing indicator) and Planted/Released. The table reads one row from each such observation and the species from its occurrence, so a figure corrected on the observation is the one the table shows.
//
// The headings are the BCM form's own, as the designer asked ("add table like the screenshot"), under the four indicators' bands as the form draws them: Plant Species Diversity (indicator 1), Weed Abundance
// (indicator 2), Grazing Pressure (indicator 14) and Native Regeneration (indicator 5). "Calc?" is the sheet's "top five abundant weed Y/N", which the manual says it marks (page 34). CONTRACTS 2.15 would write a
// derived view's fields as its source does; the BCM's headings are the designer's instruction, named and logged as the override (0.1), as for the Red Alert Weeds table.
//
// The table is wide (twenty columns), so it scrolls sideways inside its card with the species column held at the left, and the bands scroll with the columns they name. It is one embedded table: the basic table up to
// ten rows and the card with numbered pagination past that (4.2h).

import { DerivedTable, type DerivedGroup } from "./derived-table";
import { useEditStore } from "./edit-store";
import type { SurveyRecord } from "./survey-data";

/** The section of an observation that holds the tab's figures; the table finds its rows by it. */
export const PLANT_DIVERSITY_SECTION = "plantDiversity";

const NONE = "None recorded";

const rowValue = (record: SurveyRecord, sectionId: string, label: string) =>
  record.sections
    .find((s) => s.id === sectionId)
    ?.rows?.find((r) => r.label === label)?.value ?? "";
const given = (v: string) =>
  v && v !== "Not provided" && v !== "None recorded" ? v : "";

type Cells = Record<string, string>;
interface PlantRow {
  id: string;
  species: string;
  cells: Cells;
}

interface Col {
  id: string;
  label: string;
  /** Width in px: the table is a fixed layout (4.2f). */
  width: number;
  /** Where its figure is read from: [section, label]. */
  from?: [string, string];
}

const SECTION = PLANT_DIVERSITY_SECTION;
const SPECIES_SECTION = "species";

/** The indicators' bands, each with its columns, as the form draws them. */
const GROUPS: { label: string; columns: Col[] }[] = [
  {
    label: "Plant Species Diversity - Indicator 1",
    columns: [
      { id: "species", label: "Species", width: 190 },
      {
        id: "weed",
        label: "Weed?",
        width: 70,
        from: [SECTION, "Weed or native"],
      },
      {
        id: "planted",
        label: "Planted",
        width: 70,
        from: [SPECIES_SECTION, "Planted/Released"],
      },
      {
        id: "comments",
        label: "Comments",
        width: 150,
        from: [SECTION, "Species comment"],
      },
    ],
  },
  {
    label: "Weed Abundance - Indicator 2",
    columns: [
      {
        id: "few",
        label: "<10",
        width: 50,
        from: [SECTION, "Fewer than 10 plants"],
      },
      {
        id: "cover",
        label: "%Cover",
        width: 70,
        from: [SECTION, "Weed cover"],
      },
      {
        id: "calc",
        label: "Calc?",
        width: 60,
        from: [SECTION, "Among the five most abundant weeds"],
      },
      {
        id: "threat",
        label: "Threat",
        width: 60,
        from: [SECTION, "Threat score"],
      },
    ],
  },
  {
    label: "Grazing Pressure - Indicator 14",
    columns: [
      {
        id: "total",
        label: "Total",
        width: 55,
        from: [SPECIES_SECTION, "Number observed"],
      },
      {
        id: "nl",
        label: "#L",
        width: 45,
        from: [SECTION, "Number lightly grazed"],
      },
      { id: "pl", label: "%L", width: 55, from: [SECTION, "% lightly grazed"] },
      {
        id: "nh",
        label: "#H",
        width: 45,
        from: [SECTION, "Number heavily grazed"],
      },
      { id: "ph", label: "%H", width: 55, from: [SECTION, "% heavily grazed"] },
      {
        id: "ns",
        label: "#S",
        width: 45,
        from: [SECTION, "Number severely grazed"],
      },
      {
        id: "ps",
        label: "%S",
        width: 55,
        from: [SECTION, "% severely grazed"],
      },
      {
        id: "stage",
        label: "Life Stage",
        width: 75,
        from: [SECTION, "Life stages grazed"],
      },
    ],
  },
  {
    label: "Native Regeneration - Indicator 5",
    columns: [
      { id: "na", label: "#A", width: 45, from: [SECTION, "Number of adults"] },
      {
        id: "nj",
        label: "#J",
        width: 45,
        from: [SECTION, "Number of juveniles"],
      },
      {
        id: "nss",
        label: "#S",
        width: 45,
        from: [SECTION, "Number of seedlings"],
      },
      {
        id: "ht",
        label: "#Ht Class",
        width: 70,
        from: [SECTION, "Distinct height classes"],
      },
    ],
  },
];
const COLUMNS = GROUPS.flatMap((g) => g.columns);

export function PlantDiversityTable({ visitId }: { visitId: string }) {
  const store = useEditStore();
  const rows: PlantRow[] = [];
  for (const ob of store.subtreeOf(visitId)) {
    if (ob.kind !== "observation") continue;
    if (!ob.sections.some((s) => s.id === SECTION)) continue;
    const occ = store.recordById(ob.parentId);
    if (!occ || occ.kind !== "occurrence" || !occ.scientificName) continue;
    const cells: Cells = {};
    for (const c of COLUMNS)
      if (c.from) cells[c.id] = given(rowValue(ob, c.from[0], c.from[1]));
    // A share is worked out from its count and the total, so it follows an edit of either (the manual: divide the count by the total and multiply by 100); the observation's own share rows keep what they were saved with.
    for (const [share, count] of [
      ["pl", "nl"],
      ["ph", "nh"],
      ["ps", "ns"],
    ] as const) {
      const n = Number(cells[count]);
      const total = Number(cells.total);
      if (cells[count] && cells.total && total > 0 && Number.isFinite(n))
        cells[share] = `${Math.round((n / total) * 1000) / 10}%`;
    }
    rows.push({ id: ob.id, species: occ.scientificName, cells });
  }
  if (rows.length === 0) return <span className="text-quaternary">{NONE}</span>;
  return (
    <DerivedTable
      ariaLabel="Plant diversity"
      groups={GROUPS as DerivedGroup[]}
      rows={rows.map((r) => ({
        id: r.id,
        cells: {
          species: (
            <span className="text-sm text-primary italic">{r.species}</span>
          ),
          ...Object.fromEntries(
            Object.entries(r.cells).map(([k, v]) => [
              k,
              <span key={k} className="text-sm text-secondary tabular-nums">
                {v}
              </span>,
            ]),
          ),
        },
      }))}
    />
  );
}
