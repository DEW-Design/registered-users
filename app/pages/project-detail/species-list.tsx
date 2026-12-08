"use client";

// Dominant species and Emergent species of a visit (the BCM application's Monitoring Assessment form: a list of species with their common name and "Maj Com", the designer's screenshot, 6 Dec 2026).
//
// A record row of type "speciesList". Its value is a JSON list, as the events, purposes and contacts rows' are, so a draft, a save and the change tint work on it as on any row. An entry does not carry a
// species of its own: it points at an occurrence (`occurrenceId`) and says whether the species is a major component. The species is read from that occurrence, so a name corrected on the occurrence is
// corrected here, and the list can only hold species the visit has recorded.
//
// Where the species come from. The designer: "pulled from the occurrences or observations record, not sure where, you find out". The species of a visit are its Occurrence records, which are named by their
// species (`scientificName`, with the common name from the NSX list); an Observation describes an occurrence and has no species of its own. The pool is the plant occurrences in the visit (the same test as
// the site scores' species counts, site-scores-section.tsx: a plant group, or a Flora kingdom in the NSX list), because a dominant or an emergent species is a plant of the vegetation. An Observation does carry
// "Association dominance" (Dominant, Co-dominant, Associated, Emergent, Occasional), which says the same thing for one species; it is not read here, and whether the two lists should come from it is open.
//
// View: a bordered list, each species as the report's species cell has it (the scientific name in italics, the common name under it, CONTRACTS 2.15), "Major component" at the right where it is one.
// Edit: the same list with a checkbox and a remove icon on each, and a searchable dropdown of the visit's other plant species as the last row; choosing one adds it (no Apply, CONTRACTS 1.9).

import { Trash01 } from "@untitledui/icons";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { MultiSelect } from "@/components/base/select/multi-select";
import { cx } from "@/utils/cx";
import { useEditStore } from "./edit-store";
import { NSX_SPECIES } from "./field-schema";
import type { SurveyRecord } from "./survey-data";

export interface ListedSpecies {
  id: string;
  /** The occurrence record the species is read from. */
  occurrenceId: string;
  major: boolean;
}

const NONE = "None recorded";

export function parseSpeciesList(value: string): ListedSpecies[] {
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list)
      ? (list as Partial<ListedSpecies>[])
          .filter((e) => typeof e.occurrenceId === "string")
          .map((e, i) => ({
            id: e.id ?? `sl-${i}`,
            occurrenceId: e.occurrenceId as string,
            major: !!e.major,
          }))
      : [];
  } catch {
    return [];
  }
}

export const serializeSpeciesList = (list: ListedSpecies[]): string =>
  list.length ? JSON.stringify(list) : NONE;

/** The common name of a species record: the NSX list's, or the record's own where the species is not in the list. */
export const commonNameOf = (record: SurveyRecord): string | undefined =>
  NSX_SPECIES.find((x) => x.scientific === record.scientificName)?.common ??
  record.commonName;

/**
 * The plant occurrences inside a record (a visit): the species it can list. Where the visit has a Plant diversity list (an observation with a "Plant diversity" section under its occurrences) the pool is
 * that list, as the sheet says ("dominance in species list") and the manual's other tabs do (their species come from the Plant Diversity tab); a weed recorded only as a red alert weed is not on it. A visit
 * with no such list can pick from any plant occurrence in it.
 */
function plantOccurrences(records: SurveyRecord[]): SurveyRecord[] {
  const plants = records.filter(
    (r) =>
      r.kind === "occurrence" &&
      !!r.scientificName &&
      (r.group === "Plant" ||
        NSX_SPECIES.find((x) => x.scientific === r.scientificName)?.kingdom ===
          "Flora"),
  );
  const listed = plants.filter((o) =>
    records.some(
      (r) =>
        r.kind === "observation" &&
        r.parentId === o.id &&
        r.sections.some((x) => x.id === "plantDiversity"),
    ),
  );
  return listed.length > 0 ? listed : plants;
}

const LIST =
  "flex w-full max-w-md flex-col overflow-hidden rounded-lg border border-secondary bg-primary";
const ROWBORDER = "border-t border-secondary first:border-t-0";

/** A scientific name in italics with the common name under it (the report's species cell). */
function SpeciesName({ occurrence }: { occurrence: SurveyRecord | undefined }) {
  if (!occurrence)
    return <span className="text-sm text-quaternary">Occurrence removed</span>;
  const common = commonNameOf(occurrence);
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate text-sm text-primary italic">
        {occurrence.scientificName}
      </span>
      {common && (
        <span className="truncate text-xs text-tertiary">{common}</span>
      )}
    </span>
  );
}

export function SpeciesList({
  value,
  onChange,
  editing = false,
  visitId,
  label,
}: {
  value: string;
  onChange?: (value: string) => void;
  editing?: boolean;
  /** The visit whose occurrences the species are chosen from. */
  visitId: string;
  label: string;
}) {
  const store = useEditStore();
  const list = parseSpeciesList(value);
  const pool = plantOccurrences(store.subtreeOf(visitId));
  const byId = new Map(pool.map((o) => [o.id, o]));
  // An entry whose occurrence is no longer a plant occurrence of the visit is still read from the record, so it says so rather than going.
  const occurrenceOf = (id: string) => byId.get(id) ?? store.recordById(id);
  const commit = (next: ListedSpecies[]) =>
    onChange?.(serializeSpeciesList(next));
  const listed = new Set(list.map((e) => e.occurrenceId));
  const remaining = pool.filter((o) => !listed.has(o.id));

  if (!editing) {
    if (list.length === 0)
      return <span className="text-quaternary">{NONE}</span>;
    return (
      <ul className={LIST}>
        {list.map((e) => (
          <li
            key={e.id}
            className={cx(
              "flex items-center justify-between gap-3 px-3 py-2.5",
              ROWBORDER,
            )}
          >
            <SpeciesName occurrence={occurrenceOf(e.occurrenceId)} />
            {e.major && (
              <span className="shrink-0 text-sm text-tertiary">
                Major component
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={LIST}>
      {list.map((e) => (
        <li
          key={e.id}
          className={cx("flex items-center gap-3 px-3 py-2.5", ROWBORDER)}
        >
          <div className="min-w-0 flex-1">
            <SpeciesName occurrence={occurrenceOf(e.occurrenceId)} />
          </div>
          <Checkbox
            size="sm"
            label="Major component"
            isSelected={e.major}
            onChange={(major) =>
              commit(list.map((x) => (x.id === e.id ? { ...x, major } : x)))
            }
          />
          <ButtonUtility
            size="xs"
            color="tertiary"
            icon={Trash01}
            tooltip="Remove species"
            aria-label={`Remove ${occurrenceOf(e.occurrenceId)?.scientificName ?? "species"} from ${label}`}
            onClick={() => commit(list.filter((x) => x.id !== e.id))}
          />
        </li>
      ))}
      <li className={cx("p-3", ROWBORDER)}>
        {remaining.length > 0 ? (
          <MultiSelect
            aria-label={`Add a species to ${label}`}
            selectionMode="single"
            placeholder="Select a species to add"
            items={remaining.map((o) => ({
              id: o.id,
              label: o.scientificName ?? o.name,
              supportingText: commonNameOf(o),
            }))}
            selectedKeys={new Set<string>()}
            onSelectionChange={(keys) => {
              const next =
                keys === "all" ? undefined : Array.from(keys as Set<string>)[0];
              if (!next) return;
              commit([
                ...list,
                {
                  id: `sl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
                  occurrenceId: String(next),
                  major: false,
                },
              ]);
            }}
          >
            {(item) => (
              <MultiSelect.Item
                {...item}
                supportingText={item.supportingText}
              />
            )}
          </MultiSelect>
        ) : (
          <span className="text-sm text-tertiary">
            {pool.length === 0
              ? "This visit has no plant occurrences to choose from"
              : "Every plant species of this visit is listed"}
          </span>
        )}
      </li>
    </ul>
  );
}

/**
 * Tallest species (BCM Proposed): the species of the visit worked out from the "Association dominance" of its observations, not picked. An Observation (an Individual or a Population) of one of the
 * visit's occurrences says how that species is placed in the vegetation (Dominant, Co-dominant, Associated, Emergent, Occasional); the row's value is the dominance it pulls ("Dominant"), and the list is the
 * species whose observations in the visit carry it, each once, in the visit's own order. Read only, like the other worked-out rows (CONTRACTS 2.15 for the name: scientific in italics, common under it).
 */
export const dominanceOf = (observation: SurveyRecord): string =>
  observation.sections
    .flatMap((x) => x.rows ?? [])
    .find((r) => r.label === "Association dominance")?.value ?? "";

export function PulledSpecies({
  dominance,
  visitId,
}: {
  /** The Association dominance the list pulls. */
  dominance: string;
  visitId: string;
}) {
  const store = useEditStore();
  const inVisit = store.subtreeOf(visitId);
  const seen = new Set<string>();
  const species: SurveyRecord[] = [];
  for (const ob of inVisit) {
    if (ob.kind !== "observation" || dominanceOf(ob) !== dominance) continue;
    const occ = store.recordById(ob.parentId);
    if (!occ || occ.kind !== "occurrence" || !occ.scientificName) continue;
    if (seen.has(occ.scientificName)) continue;
    seen.add(occ.scientificName);
    species.push(occ);
  }
  if (species.length === 0)
    return <span className="text-quaternary">{NONE}</span>;
  return (
    <ul className={LIST}>
      {species.map((o) => (
        <li key={o.id} className={cx("px-3 py-2.5", ROWBORDER)}>
          <SpeciesName occurrence={o} />
        </li>
      ))}
    </ul>
  );
}
