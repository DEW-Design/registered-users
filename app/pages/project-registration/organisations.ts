// The organisations and branches Add Project's data owner section offers (the designer, 30 Nov 2026: the organisation / institution name
// is a combo box, search and list, and an optional Branch dropdown sits beside it).
//
// Organisations: the partners the product already names, none invented (CONTRACTS 0.3). DEW and the State Herbarium are the two the BDBSA
// overview names as holding and supplying its data; Birds SA, BirdLife Australia, the South Australian Museum and Adelaide Hills Landcare are
// the organisations the sign-up flow already offers (`auth/setup-profile`). The list is a start, not a limit: the field takes any name typed.
//
// Branches: only DEW's are listed. "Marine" and "Fire" are the designer's own; the rest are directorates on DEW's published structure chart
// (July 2026, cdn.environment.sa.gov.au, "DEW structure"), named as the chart names them. The chart has no "Marine" directorate (coasts sit
// under Biodiversity Science, Coasts and Information) and fire is "Fire Management and Compliance"; both are kept as the designer wrote
// them, for the business to confirm. Another organisation has no branch list yet, so its Branch field is off.

import { DEW } from "@/app/pages/_shared/user-management/um-data";

export const PARTNER_ORGANISATIONS: string[] = [
  DEW,
  "BirdLife Australia",
  "Birds SA (SAOA)",
  "South Australian Museum",
  "State Herbarium of South Australia",
  "Adelaide Hills Landcare",
];

export const DEW_BRANCHES: string[] = [
  "Marine",
  "Fire",
  "Biodiversity Science, Coasts and Information",
  "Conservation and Wildlife",
  "Native Vegetation and Pastoral Management",
  "Water Science and Monitoring",
  "Botanic Gardens and State Herbarium",
];

/** The branches an organisation can be asked for: DEW's; none for any other name (yet). */
export function branchesFor(orgName: string): string[] {
  return orgName.trim().toLowerCase() === DEW.toLowerCase() ? DEW_BRANCHES : [];
}
