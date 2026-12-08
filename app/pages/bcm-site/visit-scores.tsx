"use client";

// The twelve visit scores of the concept sheet (category "scores"), as a simple table at the top of a Visit, above its accordions (the designer, 6 and 7 Dec 2026: "Visit scores must not be an accordion
// ... shown in a different way that is easily available", then "add visit scores as a simple table on the top"). It is drawn in the record panel and in the full view (`recordExtras`,
// app/pages/project-detail/record-extras.tsx), so the scores are in view whichever accordion is open.
//
// A score is never typed: it is worked out from the visit's own records the way the manual works it out (bcm-scores.ts, "Score process", pages 85 to 95), and follows an edit of any of them. Where the
// records come from, by the sheet's category: Plant diversity (the plants' Weed or native, weed cover, threat and the grazing counts) gives Species diversity, Weed abundance and threat and Total grazing
// pressure; Structural diversity A and B (a Community observation per cover type or life form) give the two structural diversity scores; Tree health (an Individual observation per tree) gives dieback,
// leaf damage, mistletoe, tree habitat and hollows, and its fallen logs observation gives Fallen logs and trees; Ferals (a Population observation per feral species) gives Feral animal abundance. A score whose
// records the visit does not have says "Not provided". No rating (Excellent to Very Poor) is shown: the community benchmarks it needs are not in the sheet.
//
// The twelve scores are fixed, so the table is the basic table with no pagination (4.2h is about tables whose rows grow past a page). It is drawn two scores a row (6 and 6, in the sheet's order down each
// side) so it is half as tall: the designer asked for it compacted (7 Dec 2026).
//
// Shared (CONTRACTS 5.4): the product page /pages/bcm-site and the lab /proto/bcm-project both read this file; it imports nothing from app/proto.

import {
  Cell,
  Column,
  Row,
  Table,
  TableBody,
  TableHeader,
} from "@/components/base/table/table";
import { useEditStore } from "@/app/pages/project-detail/edit-store";
import type { SurveyRecord } from "@/app/pages/project-detail/survey-data";
import {
  visitScores,
  type CoverEntry,
  type FeralEntry,
  type PlantEntry,
  type TreeEntry,
  type VisitScores as Scores,
} from "@/app/pages/_shared/bcm/bcm-scores";

const NP = "Not provided";

const rowValue = (record: SurveyRecord, sectionId: string, label: string) =>
  record.sections
    .find((s) => s.id === sectionId)
    ?.rows?.find((r) => r.label === label)?.value ?? "";
/** "40%" and "2" read as numbers; anything else (an empty or "Not provided" value) as 0. */
const num = (v: string) => {
  const n = Number(v.replace("%", "").trim());
  return v.trim() !== "" && Number.isFinite(n) ? n : 0;
};
const TREE_TYPES: Record<string, TreeEntry["type"]> = {
  Tree: "T",
  Mallee: "M",
  Shrub: "S",
  Other: "O",
};

/** The sheet's twelve scores, in its order and words ("fallen logs and tress" is the sheet's typo). */
const SCORES: { id: keyof Scores; label: string }[] = [
  { id: "speciesDiversity", label: "Species diversity" },
  { id: "weedAbundanceAndThreat", label: "Weed abundance and threat" },
  { id: "groundCover", label: "Structural diversity A - ground cover" },
  { id: "lifeForms", label: "Structural diversity B - plant life forms" },
  { id: "dieback", label: "Tree health - dieback" },
  { id: "leafDamage", label: "Tree health - leaf damage" },
  { id: "mistletoe", label: "Tree health - mistletoe" },
  { id: "treeHabitat", label: "Tree habitat score" },
  { id: "hollows", label: "Tree hollows" },
  { id: "fallenLogs", label: "Fallen logs and trees" },
  { id: "feralAbundance", label: "Feral animal abundance" },
  { id: "grazing", label: "Total grazing pressure" },
];

/** The visit's records, read into the inputs the manual's scores are worked out from. */
function inputsOf(
  records: SurveyRecord[],
  byId: (id: string | null) => SurveyRecord | undefined,
) {
  const plants: PlantEntry[] = [];
  const groundCover: CoverEntry[] = [];
  const lifeForms: CoverEntry[] = [];
  const trees: TreeEntry[] = [];
  const ferals: FeralEntry[] = [];
  let fallenLogs: number | undefined;
  let searchRadiusM = 50;
  const has = (r: SurveyRecord, id: string) =>
    r.sections.some((s) => s.id === id);
  for (const r of records) {
    if (r.kind !== "observation") continue;
    if (has(r, "plantDiversity")) {
      const at = (label: string) => rowValue(r, "plantDiversity", label);
      const native = at("Weed or native") === "Native";
      const threat = at("Threat score");
      plants.push({
        species: r.scientificName ?? r.name,
        native,
        grazing: {
          total: num(rowValue(r, "species", "Number observed")),
          heavy: num(at("Number heavily grazed")),
          severe: num(at("Number severely grazed")),
        },
        ...(native
          ? {}
          : {
              threat: threat && threat !== NP ? Number(threat) : undefined,
              topFive: at("Among the five most abundant weeds") === "Yes",
              fewerThanTen: at("Fewer than 10 plants") === "Yes",
              coverPct: num(at("Weed cover")),
            }),
      });
    }
    if (has(r, "bcmStructA"))
      groundCover.push({
        type: rowValue(r, "bcmStructA", "Cover types"),
        pct: num(rowValue(r, "bcmStructA", "Cover")),
      });
    if (has(r, "bcmStructB"))
      lifeForms.push({
        type: rowValue(r, "bcmStructB", "Cover types"),
        pct: num(rowValue(r, "bcmStructB", "Cover")),
      });
    if (has(r, "bcmLogs"))
      fallenLogs = num(rowValue(r, "bcmLogs", "Number of fallen logs"));
    if (has(r, "bcmTree")) {
      const at = (label: string) => rowValue(r, "bcmTree", label);
      const species =
        byId(r.parentId)?.scientificName ?? r.scientificName ?? "";
      const type = TREE_TYPES[at("Tree type")] ?? "O";
      trees.push({
        species,
        type,
        eucalypt: /^Eucalyptus/.test(species) && type === "T",
        dead: at("Dead") === "Yes",
        gbh: num(at("GBH (cm)")),
        diebackPct: num(at("Dieback")),
        mistletoeClumps: num(at("Mistletoe clumps")),
        canopyPct: num(at("Canopy")),
        leafDamagePct: num(at("Leaf damage")),
        hollows: at("Hollows") === "Yes",
      });
    }
    if (has(r, "bcmFeral")) {
      ferals.push({
        species: byId(r.parentId)?.scientificName ?? r.name,
        sign: rowValue(r, "bcmFeral", "Active sign"),
        count: num(rowValue(r, "species", "Number observed")),
      });
      searchRadiusM =
        num(rowValue(r, "bcmFeral", "Search radius (m)")) || searchRadiusM;
    }
  }
  return {
    plants,
    groundCover,
    lifeForms,
    trees,
    ferals,
    fallenLogs,
    searchRadiusM,
  };
}

export function VisitScores({ visit }: { visit: SurveyRecord }) {
  const store = useEditStore();
  const inputs = inputsOf(store.subtreeOf(visit.id), store.recordById);
  const all = visitScores({
    plants: inputs.plants,
    groundCover: inputs.groundCover,
    lifeForms: inputs.lifeForms,
    trees: inputs.trees,
    fallenLogs: inputs.fallenLogs ?? 0,
    ferals: inputs.ferals,
    searchRadiusM: inputs.searchRadiusM,
  });
  // A score is shown only where the visit has the records it is worked out from.
  const has: Record<keyof Scores, boolean> = {
    speciesDiversity: inputs.plants.length > 0,
    weedAbundanceAndThreat: inputs.plants.length > 0,
    grazing: inputs.plants.length > 0,
    groundCover: inputs.groundCover.length > 0,
    lifeForms: inputs.lifeForms.length > 0,
    dieback: inputs.trees.length > 0,
    leafDamage: inputs.trees.length > 0,
    mistletoe: inputs.trees.length > 0,
    treeHabitat: inputs.trees.length > 0,
    hollows: inputs.trees.length > 0,
    fallenLogs: inputs.fallenLogs !== undefined,
    feralAbundance: inputs.ferals.length > 0,
  };
  const show = (id: keyof Scores) =>
    has[id] ? (
      <span className="text-sm font-medium text-primary tabular-nums">
        {all[id]}
      </span>
    ) : (
      <span className="text-sm text-quaternary">{NP}</span>
    );
  // Two scores a row: the sheet's first six down the left and the next six down the right, so the table is half as tall and each column still reads in the sheet's order.
  const half = SCORES.length / 2;
  const pairs = SCORES.slice(0, half).map((left, i) => ({
    id: left.id,
    left,
    right: SCORES[half + i],
  }));
  return (
    <section aria-label="Visit scores" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-primary">Visit scores</h3>
      <div className="overflow-hidden rounded-lg border border-secondary bg-primary">
        <Table aria-label="Visit scores" className="table-fixed">
          <TableHeader>
            <Column id="scoreA" isRowHeader className="px-3 first:pl-3">
              Score
            </Column>
            <Column id="valueA" className="w-16 px-3">
              Value
            </Column>
            <Column id="scoreB" className="border-l border-secondary px-3">
              Score
            </Column>
            <Column id="valueB" className="w-16 px-3 last:pr-3">
              Value
            </Column>
          </TableHeader>
          <TableBody items={pairs}>
            {(p) => (
              <Row id={p.id} className="hover:bg-transparent">
                <Cell className="px-3 py-1.5 first:pl-3">
                  <span className="text-sm text-primary">{p.left.label}</span>
                </Cell>
                <Cell className="px-3 py-1.5">{show(p.left.id)}</Cell>
                <Cell className="border-l border-secondary px-3 py-1.5">
                  <span className="text-sm text-primary">{p.right.label}</span>
                </Cell>
                <Cell className="px-3 py-1.5 last:pr-3">
                  {show(p.right.id)}
                </Cell>
              </Row>
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
