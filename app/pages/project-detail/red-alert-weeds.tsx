"use client";

// Red Alert Weeds of a visit: the BCM application's Monitoring Assessment form, Red Alert Weeds tab (the designer's screenshot, 6 Dec 2026): a table of the weeds recorded, with where each was found and a comment.
//
// A record row of type "redAlertWeeds", read only and worked out, never typed. The designer: "the content in the table is derived from the underlying occurrences and observations". A weed is an Occurrence
// of the visit (a Population, named by its species) with an Observation under it that has a "Red alert weeds" section: In site, In bushland, Other parts of the property and Comments, the sheet's "in site
// presence", "in bushland", "other parts" and "comments" (category "red alert weeds", level "population occurrence - observation"). The table reads one row from each such observation: the species from
// its occurrence, the three answers and the comment from the observation, so a comment written on the observation is the one the table shows.
//
// The headings are the BCM form's own (Quadrat, Elsewhere Patch, Elsewhere Property, Comment), as the designer asked ("add the table as shown in the image"), and are read from the observation's In site,
// In bushland and Other parts of the property by their place: the form's totals under the table are headed Site, Bushland and Property. CONTRACTS 2.15 would write a derived view's fields as its source does;
// this is the designer's instruction, named and logged as the override (0.1). It is one embedded table, so it is the basic table up to ten rows and the card with pagination past that (4.2h, `EmbeddedTable`).

import { useEditStore } from "./edit-store";
import { EmbeddedTable } from "@/app/pages/_shared/embedded-table";
import { IS_RED_ALERT_WEED, type SurveyRecord } from "./survey-data";
import { Badge } from "@/components/base/badges/badges";
import { commonNameOf } from "./species-list";

/** The section of an observation that holds the answers; the table finds its rows by it. */
export const RED_ALERT_SECTION = "redAlertWeeds";

const NONE = "None recorded";

const valueOf = (record: SurveyRecord, sectionId: string, label: string) =>
  record.sections
    .find((s) => s.id === sectionId)
    ?.rows?.find((r) => r.label === label)?.value ?? "";
const given = (v: string) =>
  v && v !== "Not provided" && v !== "None recorded" ? v : "";

/** The tag beside a species' name on its occurrence and observation records (the designer, 10 Dec 2026). It is worked out, never set: it shows while an observation of the species in this project answers Yes to
 *  "Is Red Alert Weed". */
export function RedAlertWeedBadge({ record }: { record: SurveyRecord }) {
  const store = useEditStore();
  const species = record.scientificName;
  if (!species || (record.kind !== "occurrence" && record.kind !== "observation")) return null;
  const flagged = store.records.some((r) => r.kind === "observation" && r.scientificName === species && valueOf(r, RED_ALERT_SECTION, IS_RED_ALERT_WEED) === "Yes");
  if (!flagged) return null;
  return (
    <Badge size="sm" color="error">
      Red Alert Weed
    </Badge>
  );
}

interface WeedRow {
  id: string;
  scientific: string;
  common: string;
  inSite: string;
  inBushland: string;
  otherParts: string;
  comments: string;
}

const COLUMNS = [
  {
    id: "species",
    label: "Species",
    className: "w-[150px]",
    isRowHeader: true,
  },
  { id: "common", label: "Common", className: "w-[100px]" },
  { id: "quadrat", label: "Quadrat", className: "w-[66px]" },
  {
    id: "patch",
    label: "Elsewhere Patch",
    className: "w-[80px] whitespace-normal",
  },
  {
    id: "property",
    label: "Elsewhere Property",
    className: "w-[90px] whitespace-normal",
  },
  { id: "comment", label: "Comment", className: "w-[126px]" },
];

export function RedAlertWeedsTable({ visitId }: { visitId: string }) {
  const store = useEditStore();
  const rows: WeedRow[] = [];
  for (const ob of store.subtreeOf(visitId)) {
    if (ob.kind !== "observation") continue;
    if (!ob.sections.some((s) => s.id === RED_ALERT_SECTION)) continue;
    // Every observation of a BCM project has the section, so the section alone lists nothing: the answer does. One recorded before the question existed is listed where it says where the weed was found.
    const isWeed = valueOf(ob, RED_ALERT_SECTION, IS_RED_ALERT_WEED);
    if (isWeed === "No") continue;
    if (isWeed !== "Yes" && !["In site", "In bushland", "Other parts of the property"].some((label) => given(valueOf(ob, RED_ALERT_SECTION, label)))) continue;
    const occ = store.recordById(ob.parentId);
    if (!occ || occ.kind !== "occurrence" || !occ.scientificName) continue;
    rows.push({
      id: ob.id,
      scientific: occ.scientificName,
      common: commonNameOf(occ) ?? "",
      inSite: given(valueOf(ob, RED_ALERT_SECTION, "In site")),
      inBushland: given(valueOf(ob, RED_ALERT_SECTION, "In bushland")),
      otherParts: given(
        valueOf(ob, RED_ALERT_SECTION, "Other parts of the property"),
      ),
      comments: given(valueOf(ob, RED_ALERT_SECTION, "Comments")),
    });
  }
  if (rows.length === 0) return <span className="text-quaternary">{NONE}</span>;
  return (
    <div className="w-full min-w-0">
      <EmbeddedTable
        ariaLabel="Red alert weeds"
        columns={COLUMNS}
        rows={rows}
        compact="dense"
        minWidth="min-w-[612px]"
        cell={(row, column) => {
          switch (column) {
            case "species":
              return (
                <span className="text-sm text-primary italic">
                  {row.scientific}
                </span>
              );
            case "common":
              return (
                <span className="text-sm text-secondary">{row.common}</span>
              );
            case "quadrat":
              return (
                <span className="text-sm text-secondary">{row.inSite}</span>
              );
            case "patch":
              return (
                <span className="text-sm text-secondary">{row.inBushland}</span>
              );
            case "property":
              return (
                <span className="text-sm text-secondary">{row.otherParts}</span>
              );
            default:
              return (
                <span className="text-sm whitespace-pre-line text-secondary">
                  {row.comments}
                </span>
              );
          }
        }}
      />
    </div>
  );
}
