// Static option lists + real species/persona data this wizard reuses from the rest of the build,
// rather than inventing a second, disconnected dataset. See page.tsx's header comment for why.

import { searchOccurrences, rootProjectForParentEventId, type SpeciesGroup } from "@/app/pages/_shared/map-search/search-data";
import type { EmbargoType, ProjectAccessLevel, ProjectContact, ProjectDetailsState } from "./types";

export const ROLE_OF_WORK_OPTIONS = [
    { id: "field-survey", label: "Field Researcher" },
    { id: "research", label: "Research" },
    { id: "student", label: "Student" },
    { id: "management", label: "Management" },
    { id: "support", label: "Support Officer" },
    { id: "project-manager", label: "Project Manager" },
    { id: "other", label: "Other" },
];

// Role in project, asked of each Project contact in Add Project (the designer, 16 Oct 2026): Project Manager became a role
// here instead of its own tick, and Management and Student are not offered for now. They stay in ROLE_OF_WORK_OPTIONS, the
// one vocabulary every label is read from, so a contact that already holds one still shows it.
const ROLE_IN_PROJECT_IDS = ["project-manager", "field-survey", "support", "other"];
export const ROLE_IN_PROJECT_OPTIONS = ROLE_IN_PROJECT_IDS.map((id) => ROLE_OF_WORK_OPTIONS.find((o) => o.id === id)!);

/** The role that makes a Project contact one of the project's managers. */
export const PROJECT_MANAGER_ROLE = "project-manager";

// What a project contact can do on the project (the designer, 25 Oct 2026, approving access set on each contact when the
// project is created, and a Project access tab on the project page afterwards). The three levels and their lines were
// drafted in the lab (`/proto/project-access`) and approved the same day; View only sees restricted records in full. A
// Project Manager always has full control; anyone else starts as View only until someone gives them more.
export const PROJECT_ACCESS_OPTIONS: { id: ProjectAccessLevel; label: string; supportingText: string }[] = [
    { id: "full", label: "Full control", supportingText: "Edit details, restrictions, records and access" },
    { id: "records", label: "Can upload and edit records", supportingText: "Upload datasets and edit records" },
    { id: "view", label: "View only", supportingText: "See the project and all its records, restricted ones too" },
];

export const accessOf = (person: Pick<ProjectContact, "role" | "access">): ProjectAccessLevel => (person.role === PROJECT_MANAGER_ROLE ? "full" : (person.access ?? "view"));
export const accessLabel = (level: ProjectAccessLevel) => PROJECT_ACCESS_OPTIONS.find((o) => o.id === level)!.label;

/** The key a person's access is stored under (`ProjectDetailsState.projectAccess`). */
export const accessKey = (p: { email: string }) => p.email.trim().toLowerCase();

/** The people on a saved project, as the project page holds them: its project managers (always Project Manager, so Full control)
 *  then the data owner's contacts who are not also managers, each with the access stored for them. A person with no email is left
 *  out, as their access could not be kept. */
export function projectPeople(d: Pick<ProjectDetailsState, "projectManagers" | "dataOwnerContacts" | "projectAccess" | "roleOfWork" | "roleOfWorkOther">): ProjectContact[] {
    const seen = new Set<string>();
    const out: ProjectContact[] = [];
    const add = (p: Omit<ProjectContact, "isManager" | "access" | "organisation" | "isPrimary"> & { organisation?: string }, manager: boolean) => {
        const key = accessKey(p);
        if (!key || seen.has(key)) return;
        seen.add(key);
        out.push({
            ...p,
            organisation: p.organisation ?? "",
            isPrimary: false,
            isManager: manager,
            role: manager ? PROJECT_MANAGER_ROLE : p.role,
            roleOther: manager ? "" : p.roleOther,
            access: d.projectAccess?.[key],
        });
    };
    d.projectManagers.forEach((m) => add(m, true));
    // The first contact's role may be kept on the project instead (`roleOfWork`), as the project page reads it.
    d.dataOwnerContacts.forEach((c, i) => add({ ...c, role: c.role ?? (i === 0 ? d.roleOfWork : null), roleOther: c.roleOther ?? (i === 0 ? d.roleOfWorkOther : "") }, false));
    return out;
}

// The same placeholder persona set this build already uses everywhere a "who's involved" list
// needs real, recognisable-as-fake names - never invented fresh ones (see context/decisions/2026-09-00-avatar-build-known-gaps.md,
// "Placeholder person convention").
export const PERSONA_OPTIONS = [
    { id: "olivia-wyatt", label: "Olivia Wyatt" },
    { id: "phoenix-baker", label: "Phoenix Baker" },
    { id: "lana-steiner", label: "Lana Steiner" },
    { id: "maya-dewitt", label: "Maya Dewitt" },
];

// The two kinds of survey a project runs (the designer, 2 Oct 2026). Narrowing the templates by survey
// type waits on the templates saying which type they belong to; nothing here invents that mapping.
export const SURVEY_TYPE_OPTIONS: { id: "biological" | "native-vegetation"; label: string }[] = [
    { id: "biological", label: "Biological Survey" },
    { id: "native-vegetation", label: "Native Vegetation Survey" },
];

export const COLLECTION_METHOD_OPTIONS: { id: "incidental" | "systematic" | "analysis" | "unknown" | "other"; label: string; description: string }[] = [
    { id: "incidental", label: "Incidental observations", description: "Data collected informally or opportunistically without a predefined sampling method." },
    { id: "systematic", label: "Systematic", description: "Data collected using a structured and repeatable method, often across set time intervals or locations." },
    { id: "analysis", label: "Analysis/Reporting", description: "Data produced by analysing or reporting on data already collected." },
    { id: "unknown", label: "Unknown", description: "The method of data collection is not known or not recorded." },
    { id: "other", label: "Other", description: "I want to contribute data that does not fit under incidental, systematic or analysis/reporting" },
];

/** The labels of the methods a project holds (it can hold more than one), in the order they are offered, as one line. */
export const collectionMethodLabels = (ids: readonly string[]): string =>
    COLLECTION_METHOD_OPTIONS.filter((o) => ids.includes(o.id))
        .map((o) => o.label)
        .join(", ");

// Version 2 of option 2 offers every method but Unknown (the designer, 9 Oct 2026: "Remove this option"). Unknown stays in the
// list above so a project that holds it still reads.
export const COLLECTION_METHOD_OPTIONS_V2 = COLLECTION_METHOD_OPTIONS.filter((o) => o.id !== "unknown");

// What an Analysis/Reporting project adds, one or more, as a Systematic project adds its methodologies, Other included (the
// designer, 25 Oct 2026).
export const ANALYSIS_REPORTING_OPTIONS = ["Species Distribution Mapping", "Native Vegetation Mapping", "State of the Environment Reporting"];

// `maxMonths` is this build's own system-provided ceiling per embargo type, not a fabricated real
// BDBSA policy figure - a project completion or cultural/Indigenous embargo genuinely warrants a
// longer maximum than a plain publication embargo, so the numbers differ by type rather than
// sharing one flat cap, but the exact values are this exploratory build's own reasonable default,
// logged here rather than presented as sourced policy.
// "Expectations data restrictions" (the designer, 25 Oct 2026): what the person expects for restricted records. An expectation
// only: a BioData Admin decides the level after an internal review.
export const EXPECTED_RESTRICTION_OPTIONS: { id: "1km" | "10km" | "government"; label: string }[] = [
    { id: "1km", label: "Obfuscate location to 1 km" },
    { id: "10km", label: "Obfuscate location to 10 km" },
    { id: "government", label: "Government access only" },
];

// The embargo types, the business's vocabulary (1 Dec 2026): Pending publication, Cultural, Landholder and Sensitivity review, and no others (Project completion and Other were dropped). Each one's longest period: two years for each,
// ten for Landholder (the designer's rule earlier that day was "each embargo is max 2 years except land holder"), and two years for Sensitivity review "for now" (the designer, 1 Dec 2026). The lines under Landholder and under
// Sensitivity review are DRAFTS, for the designer to correct; the other two keep the lines they had.
// The business's time frames (feedback doc, 3 Dec 2026): Pending publication 3 years, Landholder max 10 years, Cultural ongoing, Sensitivity review temporary. Cultural and Sensitivity review are assigned by an admin only, so a registered user is
// not offered them (`adminAssigned`). A null `maxMonths` is a type with no fixed maximum: its pill says which ("Ongoing", "Temporary"). OPEN with the business: how long "temporary" is, so it has no maximum for now.
export const EMBARGO_TYPE_OPTIONS: { id: "publication" | "cultural" | "landholder" | "sensitivity"; label: string; description: string; maxMonths: number | null; openLabel?: string; adminAssigned?: boolean }[] = [
    { id: "publication", label: "Pending publication", description: "Data is withheld until related research or reports are officially published.", maxMonths: 36 },
    { id: "cultural", label: "Cultural", description: "Data involving Indigenous or cultural knowledge remains hidden until custodians approve release.", maxMonths: null, openLabel: "Ongoing", adminAssigned: true },
    { id: "landholder", label: "Landholder", description: "Data from private land is withheld for the period agreed with the land holder.", maxMonths: 120 },
    { id: "sensitivity", label: "Sensitivity review", description: "Data is withheld while its sensitivity is reviewed before release.", maxMonths: null, openLabel: "Temporary", adminAssigned: true },
];

/** Whether a role may give a project an admin-assigned embargo type (Cultural, Sensitivity review): the two BioData admin roles. */
export const canAssignEmbargoTypes = (role: string) => role === "biodata-admin" || role === "biodata-super-admin";

// What a project or dataset saved before 1 Dec 2026 holds, read as the four types now (the stored data is never rewritten by hand: `deserializeForm` and the dataset store read it through these).
// "Project completion embargo" becomes Pending publication (data held until the work is finished and released, the nearest of the four); "Other" has no equivalent, so it goes, and an embargo left with
// no type reads as one that still needs its type (the form's own "Details needed"). The free text typed under "Other" was never kept as a type of its own.
const EMBARGO_TYPE_RENAMES: Record<string, EmbargoType | null> = { completion: "publication", other: null };

/** The embargo types a saved project holds, in today's four: a type that was renamed is mapped, one that has gone is dropped, repeats are folded. */
export function currentEmbargoTypes(types: readonly string[] | undefined): EmbargoType[] {
    const valid = new Set<string>(EMBARGO_TYPE_OPTIONS.map((o) => o.id));
    const out: EmbargoType[] = [];
    for (const t of types ?? []) {
        const id = t in EMBARGO_TYPE_RENAMES ? EMBARGO_TYPE_RENAMES[t] : valid.has(t) ? (t as EmbargoType) : null;
        if (id && !out.includes(id)) out.push(id);
    }
    return out;
}

// The same, for the one place the types were kept as words: a dataset's own restrictions are saved as lines of text ("Publication embargo, Land holder embargo - until 2/11/2026").
const EMBARGO_LABEL_RENAMES: Record<string, string | null> = {
    "Publication embargo": "Pending publication",
    "Project completion embargo": "Pending publication",
    "Cultural / Indigenous knowledge embargo": "Cultural",
    "Land holder embargo": "Landholder",
    Other: null,
};

/** A saved embargo line ("Publication embargo, Other - until 2/11/2026") in today's words. A word that is not one of the four, or an old one (what was typed under "Other"), is dropped; none left reads "Not provided". Safe to run again. */
export function currentEmbargoSummary(value: string): string {
    const [labels, ...after] = value.split(" - until ");
    const until = after.length ? ` - until ${after.join(" - until ")}` : "";
    const current = new Set(EMBARGO_TYPE_OPTIONS.map((o) => o.label));
    const out: string[] = [];
    for (const word of labels.split(", ").map((w) => w.trim()).filter(Boolean)) {
        const label = word in EMBARGO_LABEL_RENAMES ? EMBARGO_LABEL_RENAMES[word] : current.has(word) ? word : null;
        if (label && !out.includes(label)) out.push(label);
    }
    return `${out.length ? out.join(", ") : "Not provided"}${until}`;
}

/** The system-provided maximum embargo period for a (multi-select) set of embargo types - the
 *  longest of every selected type's own maximum, so combining a stricter reason with a laxer one
 *  never quietly shortens the stricter one's real ceiling. 0 when nothing is selected yet; null
 *  when a selected type has no fixed maximum (Cultural: ongoing, Sensitivity review: temporary). */
export function maxEmbargoMonths(types: string[]): number | null {
    let max = 0;
    for (const id of types) {
        const months = EMBARGO_TYPE_OPTIONS.find((o) => o.id === id)?.maxMonths;
        if (months === null) return null; // a type with no fixed maximum leaves the combination with none
        max = Math.max(max, months ?? 0);
    }
    return max;
}

/** A short, human "X years"/"X months" rendering of a month count, for the "maximum embargo
 *  period" note next to the End Date field. */
export function formatEmbargoDuration(months: number): string {
    if (months <= 0) return "0 months";
    if (months % 12 === 0) {
        const years = months / 12;
        return `${years} year${years === 1 ? "" : "s"}`;
    }
    return `${months} month${months === 1 ? "" : "s"}`;
}

// ── Restrictable concepts. Each concept declares the value control it needs, matched to the
// field type Figma uses for that same field on the Occurrence/Observation "Edit" frames
// (YMproGZfrFB5jUqPHPxMhk nodes 1970:145957 / 1970:148058):
//   multi     - Figma's "3 Selected" multi-select (Observers, Determiners, Animal/Plant Life Stage)
//   select    - Figma's "Please Select" single dropdown (Sex, Activity, Habitat, Voucher Type, ...)
//   boolean   - Figma's Yes/No radio pair (Gravid?, Planted/Released)
//   dateRange - Figma's "Select dates" pickers (Start/End Date), as a From/To pair
//   text      - a free-text field (Permit number, storage location, Other)
//   none      - the whole field is withheld, no value to pick (comments, attached images)
//   areas     - a set of areas (drawn, uploaded, picked or entered) whose records are obscured; the
//               caller renders the area editor under the row (`renderBelow`) and keeps the areas'
//               ids in the row's `values`, so validity and labels still work here
// Option lists are illustrative where Figma leaves the dropdown unpopulated ("Please Select"),
// except where this build already has a real list (people, collection methods, institutions). ──

export type ConceptValueType = "text" | "select" | "multi" | "boolean" | "dateRange" | "none" | "areas";

export interface ConceptOption {
    id: string;
    label: string;
    valueType: ConceptValueType;
    /** Options for `select` / `multi` concepts. */
    options?: { id: string; label: string }[];
    /** Placeholder for the value control. */
    placeholder?: string;
}

// The people a project's records are attributed to - this build's established placeholder persona
// set (the same observers `search-data.ts` already attributes real records to), not new names.
export const OBSERVER_OPTIONS = [
    { id: "olivia-wyatt", label: "Olivia Wyatt" },
    { id: "phoenix-baker", label: "Phoenix Baker" },
    { id: "lana-steiner", label: "Lana Steiner" },
    { id: "maya-dewitt", label: "Maya Dewitt" },
];

const LOCATION_PRECISION_OPTIONS = [
    { id: "hide", label: "Hide location completely" },
    { id: "1km", label: "Generalise to 1 km" },
    { id: "10km", label: "Generalise to 10 km" },
    { id: "25km", label: "Generalise to 25 km" },
];

const OBSERVER_CONCEPT: ConceptOption = { id: "observer", label: "Observer / Contributor", valueType: "multi", options: OBSERVER_OPTIONS, placeholder: "Select observers" };
const OTHER_CONCEPT: ConceptOption = { id: "other", label: "Other", valueType: "text", placeholder: "Describe what to restrict" };

// Concepts a project's own metadata could restrict - real, fill-once fields this build already
// models elsewhere on a project (permits, collection method, contributor identity).
export const PROJECT_METADATA_CONCEPTS: ConceptOption[] = [
    { id: "collection-method", label: "Data Collection Method", valueType: "select", options: COLLECTION_METHOD_OPTIONS.map((o) => ({ id: o.id, label: o.label })), placeholder: "Select method" },
    OBSERVER_CONCEPT,
    { id: "site-coordinates", label: "Site Coordinates Precision", valueType: "select", options: LOCATION_PRECISION_OPTIONS, placeholder: "Select precision" },
    { id: "permit-number", label: "Permit Number", valueType: "text", placeholder: "Enter the permit number" },
    { id: "raw-data-storage", label: "Raw Data Storage Location", valueType: "none" },
    OTHER_CONCEPT,
];

// Concepts recorded against a species - the fields on the Occurrence/Observation Details
// Containers in Figma, grouped the same way (Location, Observers, Temporal, Species traits,
// Voucher, comments/resources).
export const SPECIES_CONCEPTS: ConceptOption[] = [
    { id: "location", label: "Location (coordinates)", valueType: "select", options: LOCATION_PRECISION_OPTIONS, placeholder: "Select precision" },
    OBSERVER_CONCEPT,
    { id: "date-observed", label: "Date observed", valueType: "dateRange" },
    {
        id: "animal-life-stage",
        label: "Animal life stage",
        valueType: "multi",
        options: ["Egg", "Juvenile", "Sub-adult", "Adult"].map((l) => ({ id: l.toLowerCase(), label: l })),
        placeholder: "Select life stages",
    },
    {
        id: "plant-life-stage",
        label: "Plant life stage",
        valueType: "multi",
        options: ["Seedling", "Juvenile", "Mature", "Flowering", "Fruiting"].map((l) => ({ id: l.toLowerCase(), label: l })),
        placeholder: "Select life stages",
    },
    { id: "sex", label: "Sex", valueType: "select", options: ["Male", "Female", "Unknown"].map((l) => ({ id: l.toLowerCase(), label: l })), placeholder: "Select sex" },
    {
        id: "activity",
        label: "Activity",
        valueType: "select",
        options: ["Breeding", "Nesting", "Roosting", "Feeding", "Moving"].map((l) => ({ id: l.toLowerCase(), label: l })),
        placeholder: "Select activity",
    },
    {
        id: "micro-habitat",
        label: "Micro habitat",
        valueType: "select",
        options: ["Tree hollow", "Burrow", "Log", "Rock crevice", "Leaf litter", "Nest mound"].map((l) => ({ id: l.toLowerCase().replace(/ /g, "-"), label: l })),
        placeholder: "Select habitat",
    },
    { id: "gravid", label: "Gravid", valueType: "boolean" },
    { id: "planted-released", label: "Planted / released", valueType: "boolean" },
    { id: "determiners", label: "Determiners", valueType: "multi", options: OBSERVER_OPTIONS, placeholder: "Select determiners" },
    {
        id: "voucher-institution",
        label: "Voucher institution",
        valueType: "select",
        options: [
            { id: "sa-museum", label: "South Australian Museum" },
            { id: "sa-herbarium", label: "State Herbarium of South Australia" },
        ],
        placeholder: "Select institution",
    },
    { id: "comments", label: "Occurrence / observation comments", valueType: "none" },
    { id: "resources", label: "Attached images and files", valueType: "none" },
    OTHER_CONCEPT,
];

// ── Species picker: reuses the real, shared species dataset (app/pages/_shared/map-search/
// search-data.ts) instead of a second, disconnected list, deduped to one row per scientific name.
// The two Non-Biotic/Community placeholder rows (`species === "—"`) aren't real species, so they're
// excluded - a project can't nominate "Soil Profile" as a sensitive species. ──

export interface RegistrationSpecies {
    id: string;
    commonName: string;
    species: string;
    family: string;
    group: SpeciesGroup;
    /** True when this species is already flagged "Level 2" (sensitive) somewhere in the real
     *  dataset - the "already nominated as sensitive" alert this wizard's species step surfaces. */
    alreadySensitive: boolean;
}

function buildSpeciesList(): RegistrationSpecies[] {
    const seen = new Map<string, RegistrationSpecies>();
    for (const occ of searchOccurrences) {
        if (occ.species === "—" || !occ.family || !occ.group) continue;
        const existing = seen.get(occ.species);
        if (existing) {
            if (occ.licenceLevel === "Level 2") existing.alreadySensitive = true;
            continue;
        }
        seen.set(occ.species, {
            id: occ.species,
            commonName: occ.commonName,
            species: occ.species,
            family: occ.family,
            group: occ.group,
            alreadySensitive: occ.licenceLevel === "Level 2",
        });
    }
    return Array.from(seen.values());
}

// Real South Australian species that have no record in the shared dataset, so they can be picked
// (nominated as sensitive, restricted in a project) without adding points to Explore's map (the
// designer, 25 Oct 2026: "add painted dragon species to the list along with some more species").
const SPECIES_WITHOUT_RECORDS: RegistrationSpecies[] = [
    { id: "Ctenophorus pictus", commonName: "Painted Dragon", species: "Ctenophorus pictus", family: "Agamidae", group: "Reptile", alreadySensitive: false },
    { id: "Aprasia pseudopulchella", commonName: "Flinders Ranges Worm-lizard", species: "Aprasia pseudopulchella", family: "Pygopodidae", group: "Reptile", alreadySensitive: false },
    { id: "Burhinus grallarius", commonName: "Bush Stone-curlew", species: "Burhinus grallarius", family: "Burhinidae", group: "Bird", alreadySensitive: false },
    { id: "Stipiturus mallee", commonName: "Mallee Emu-wren", species: "Stipiturus mallee", family: "Maluridae", group: "Bird", alreadySensitive: false },
    { id: "Sminthopsis psammophila", commonName: "Sandhill Dunnart", species: "Sminthopsis psammophila", family: "Dasyuridae", group: "Mammal", alreadySensitive: false },
    { id: "Macrotis lagotis", commonName: "Greater Bilby", species: "Macrotis lagotis", family: "Thylacomyidae", group: "Mammal", alreadySensitive: false },
    { id: "Pseudophryne bibronii", commonName: "Brown Toadlet", species: "Pseudophryne bibronii", family: "Myobatrachidae", group: "Amphibian", alreadySensitive: false },
    { id: "Caladenia behrii", commonName: "Pink-lipped Spider-orchid", species: "Caladenia behrii", family: "Orchidaceae", group: "Plant", alreadySensitive: false },
    { id: "Thelymitra epipactoides", commonName: "Metallic Sun-orchid", species: "Thelymitra epipactoides", family: "Orchidaceae", group: "Plant", alreadySensitive: false },
];

export const REGISTRATION_SPECIES: RegistrationSpecies[] = [...buildSpeciesList(), ...SPECIES_WITHOUT_RECORDS.filter((s) => !searchOccurrences.some((o) => o.species === s.id))].sort((a, b) =>
    a.commonName.localeCompare(b.commonName),
);

export const SPECIES_GROUP_OPTIONS: SpeciesGroup[] = ["Mammal", "Bird", "Reptile", "Amphibian", "Plant"];

/** Real project codes/names already carrying a Level 2 (sensitive) record for this species -
 *  backs the "View data restriction summary" alert, grounded in the same data every other real
 *  restriction check in this build reads from, not a fabricated list. */
export function existingRestrictionsForSpecies(speciesId: string): { code: string; name: string }[] {
    const seen = new Map<string, { code: string; name: string }>();
    for (const occ of searchOccurrences) {
        if (occ.species !== speciesId || occ.licenceLevel !== "Level 2") continue;
        const project = rootProjectForParentEventId(occ.parentEventId);
        if (project) seen.set(project.code, { code: project.code, name: project.name });
    }
    return Array.from(seen.values());
}
