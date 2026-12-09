// How a BCM field becomes a row on a BioData record, and the record of where each one went.
//
// Every BCM row on the mock project is made here, by `bcmRows`, and only from a field the concept sheet holds (bcm-concepts.ts): a
// field that is not in the sheet throws when the lab loads, so nothing the sheet does not say can reach a record (CONTRACTS 0.3). The
// label is the sheet's own field name with its first letter capitalised; nothing is re-worded. Each placement is kept, so the trace
// page can say where on the mock project a sheet row was put, and which rows the project does not show.
//
// Values are sample values for the mock project. The BCM's code tables (soil colours, slopes, selection methods and the rest) are not
// in the sheet or the manual, so the words used where a table is meant are illustrative, the same way field-options.ts says of its own
// lists (CONTRACTS 0.3: an illustrative list is named as one, never presented as the business's).
//
// Shared (CONTRACTS 5.4): the product page /pages/bcm-site and the lab /proto/bcm-project both read this file; it imports nothing from app/proto.

import type { FieldType } from "@/app/pages/project-detail/field-schema";
import type {
  MetaRow,
  MetaSection,
} from "@/app/pages/project-detail/survey-data";
import { BCM_CONCEPTS, fitOf, type BcmConcept } from "./bcm-concepts";

export interface Placement {
  /** The sheet row, by its category and field. */
  category: string;
  field: string;
  /** The record type it sits on ("Site event", "Observation: Population") and the section of that record. */
  host: string;
  section: string;
  label: string;
}

const placements = new Map<string, Placement[]>();
const keyOf = (category: string, field: string) => `${category}|${field}`;

export const sheetRow = (
  category: string,
  field: string,
): BcmConcept | undefined =>
  BCM_CONCEPTS.find((c) => c.category === category && c.field === field);

/** Where each sheet row was put on the mock project (a row may be put on more than one record type). */
export function placementsOf(
  c: Pick<BcmConcept, "category" | "field">,
): Placement[] {
  return placements.get(keyOf(c.category, c.field)) ?? [];
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One entry: the sheet's field, its value, and (when the label should not be the sheet's words, or the control is not the text box) a type. */
export type Entry = [
  field: string,
  value: string,
  type?: FieldType,
  label?: string,
];

/** The rows of one section, each checked against the sheet. `host` and `section` say where they are put, for the trace. */
export function bcmRows(
  category: string,
  host: string,
  section: string,
  entries: Entry[],
): MetaRow[] {
  return entries.map(([field, value, type, label]) => {
    if (!sheetRow(category, field))
      throw new Error(
        `BCM lab: "${field}" is not a field of "${category}" in the concept sheet`,
      );
    const shown = label ?? sentence(field);
    const list = placements.get(keyOf(category, field)) ?? [];
    if (!list.some((p) => p.host === host && p.section === section))
      list.push({ category, field, host, section, label: shown });
    placements.set(keyOf(category, field), list);
    return { label: shown, value, ...(type ? { type } : {}) };
  });
}

/** A sheet field that the record already holds under its own row (an easting is in the location's coordinates, an observer in Observers): placed, not drawn again. */
export function existing(
  category: string,
  field: string,
  host: string,
  section: string,
  label: string,
): void {
  bcmRows(category, host, section, [[field, "", undefined, label]]);
}

/**
 * The same check as `bcmRows`, for a lab that keeps no trace (the Site-only version): every field is a row of the sheet, and a row the sheet
 * marks "not needed" or "archive" is refused, so the version cannot draw a field the sheet says to leave out. A row marked "?" is allowed.
 */
export function sheetOnly(category: string, entries: Entry[]): MetaRow[] {
  return entries.map(([field, value, type, label]) => {
    const concept = sheetRow(category, field);
    if (!concept)
      throw new Error(
        `BCM lab: "${field}" is not a field of "${category}" in the concept sheet`,
      );
    const fit = fitOf(concept);
    if (fit === "not-needed" || fit === "archive")
      throw new Error(
        `BCM lab: the sheet marks "${field}" as "${concept.inBioData}", so it is not drawn`,
      );
    return {
      label: label ?? sentence(field),
      value,
      ...(type ? { type } : {}),
    };
  });
}

export const bcmSection = (
  id: string,
  title: string,
  rows: MetaRow[],
): MetaSection => ({ id, title, rows });
