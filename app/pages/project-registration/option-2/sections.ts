import { accessKey, accessOf, COLLECTION_METHOD_OPTIONS, PROJECT_MANAGER_ROLE } from "../data";
import { OTHER_METHODOLOGY } from "../methodology-fields";
import { allRecordsOf, culturalOf, firstNationsOf, isGeoExtentComplete, officersOf, ownersOf, type CollectionMethod, type DataCollectionState, type DataOwner, type MethodologyChoice, type ProjectContact, type ProjectDetailsState, type RestrictionsState, type RestrictionTypeKey } from "../types";
import { isFirstNationsValid, isTypeValid, OFFERED_RESTRICTION_TYPES } from "../step-3-privacy-restrictions";

// The Add Project flow's sections for the second (three-column) layout. The first layout asks one
// question per card (~14 cards before Create); here related fields share a screen, grouped by how
// a person thinks about the project (what it is, who owns it, who runs it), and column 2 lists
// every section so the whole flow - and what still needs attention - is visible at once.
//
// Steps and their titles/descriptions come from the same Figma wireframe as the first layout
// (node 2298:179004): Project Identification / Data Collection and Storage / Privacy and
// Restrictions. The designer renamed the second step "Data Collection and Methodology" (2 Oct 2026).

/** Version 2 is the Add Project form (option 1 since 16 Oct 2026, when version 1 was retired from it): one Project
 *  contacts list with a role per person, focus areas in Method and details, no survey type, and one Methodology question:
 *  Incidental observations, Systematic or Not recorded, a Systematic project adding each methodology it used, one at a
 *  time, with its own variation, limitation or bias. Version 1's rules stay because the project page's edit form still
 *  reads them: every function here takes the version and defaults to 1, so that form is unchanged. */
export type FormVersion = 1 | 2;

/** The longest project name version 2 accepts: short enough for a card, a breadcrumb and a table column. */
export const PROJECT_NAME_MAX = 60;

// "dataset" is the Dataset step of option 2 (with-dataset/): option 1's `visibleSections` never lists it, and the project page's edit form never reads it.
export type SectionId = "basics" | "owner" | "dataset" | "extent" | "method" | "restrictions" | RestrictionTypeKey | "review";

export interface FormState {
  details: ProjectDetailsState;
  collection: DataCollectionState;
  restrictions: RestrictionsState;
}

export interface SectionMeta {
  id: SectionId;
  step: 1 | 2 | 3 | null;
  title: string;
  description: string;
}

export const STEP_TITLES: Record<1 | 2 | 3, string> = {
  1: "Project Identification",
  2: "Data Collection and Methodology",
  // "Data sensitivities and restrictions" (the designer, 1 Dec 2026, from "Privacy and Restrictions"): the step's eyebrow and its heading in column 2.
  3: "Data sensitivities and restrictions",
};

const FIXED_SECTIONS: Record<Exclude<SectionId, RestrictionTypeKey>, Omit<SectionMeta, "id">> = {
  basics: { step: 1, title: "Project overview", description: "What the project is called, what it is about, and when it runs." },
  // Project team was rolled into this section (the designer, 2 Oct 2026: "roll all step 3 into step 2"); your role
  // then moved to Step 2's Method and details (6 Oct 2026: "Role should be shown in Step 2").
  owner: { step: 1, title: "Data owner", description: "The organisation or person responsible for this project's data, who to contact about it, and who manages it day to day." },
  dataset: { step: null, title: "Upload datasets", description: "Add datasets to this project now, or skip this step and add them later." },
  extent: { step: 2, title: "Geographic extent", description: "Where the data was collected." },
  method: { step: 2, title: "Method and details", description: "The kind of survey, how the data was collected and your role in it, plus any permits, identifiers or limitations." },
  restrictions: { step: 3, title: "Restrictions", description: "BioData SA is open access by default." },
  review: { step: null, title: "Review and create", description: "Check every section, then create the project." },
};

// Version 2 took survey type and your role out of Method and details. Focus areas and the permits and identifiers were then taken
// out of it (the designer, 19 Nov 2026), the permits and identifiers to the dataset upload, and it is called Data collection methodology.
const FIXED_SECTIONS_V2: Partial<typeof FIXED_SECTIONS> = {
  // A project contact is a data owner or a project officer (the designer, 30 Nov 2026: the step and its title are "Project contacts"; its two sections are Data owners and Project officers).
  owner: { step: 1, title: "Project contacts", description: "The organisation or person responsible for this project's data, and the people to contact about it." },
  extent: { step: 2, title: "Geographic extent", description: "Where the data was collected." },
  method: { step: 2, title: "Data collection methodology", description: "How the data was collected, and which taxa it targets." },
  // The section was "Restrictions" (the designer, 1 Dec 2026: "we'll probably need to change the title 'restrictions' to something else"). It asks how the project's data is distributed, what is sensitive in it, and
  // First Nations considerations, so it is "Data distribution". PROPOSED title, for the designer to confirm.
  restrictions: { step: 3, title: "Data distribution", description: "BioData SA is open access by default." },
};

const TYPE_TITLES: Record<RestrictionTypeKey, { title: string; description: string }> = {
  embargo: { title: "Embargo", description: "Choose why this project is embargoed and when it should become available." },
  species: { title: "Species restrictions", description: "Nominate every species whose records in this project should be treated as sensitive." },
  cultural: { title: "Cultural sensitivities", description: "Name the Indigenous Information Authority for this project's culturally sensitive data, and tell us why it is restricted." },
  locations: { title: "Location restrictions", description: "Add every location whose records in this project should be protected." },
  all: { title: "All records", description: "Every record in this project is restricted. Tell us why." },
  metadata: { title: "Project metadata restrictions", description: "Pick the project details to protect, and tell us why." },
  other: { title: "Other restrictions", description: "Anything not covered by the other restriction types." },
};

// "Other restrictions" is hidden for now (the designer, 2 Oct 2026): nothing offers it, so it never has a
// section here, even though the type still exists for a project that already has one.
// The Species kind is answered on the Data distribution section itself (the statewide list, and whether it covers the person's concerns: 1 Dec 2026), so it has no section of its own to go to. Nor has Embargo
// (the designer, 1 Dec 2026): its type, justification and end date are under its checkbox on that section.
const OFFERED_TYPES = OFFERED_RESTRICTION_TYPES.map((m) => m.key).filter((k) => k !== "species" && k !== "embargo");

export function sectionMeta(id: SectionId, version: FormVersion = 1): SectionMeta {
  if (id in TYPE_TITLES) return { id, step: 3, ...TYPE_TITLES[id as RestrictionTypeKey] };
  const key = id as Exclude<SectionId, RestrictionTypeKey>;
  return { id, ...((version === 2 && FIXED_SECTIONS_V2[key]) || FIXED_SECTIONS[key]) };
}

/** Every section in order - the restriction-type sections appear only once that type is ticked. */
export function visibleSections(restrictions: RestrictionsState): SectionId[] {
  const types = restrictions.hasRestrictions ? OFFERED_TYPES.filter((k) => restrictions.enabledTypes.has(k)) : [];
  return ["basics", "owner", "extent", "method", "restrictions", ...types, "review"];
}

function contactValid(c: ProjectDetailsState["dataOwnerContacts"][number] | undefined): boolean {
  return !!c && c.firstName.trim().length > 0 && c.lastName.trim().length > 0 && c.email.trim().length > 0;
}

function roleValid(d: ProjectDetailsState): boolean {
  return !!d.roleOfWork && (d.roleOfWork !== "other" || d.roleOfWorkOther.trim().length > 0);
}

// ── Version 2 ──

export const contactsOf = (d: ProjectDetailsState): ProjectContact[] => officersOf(d);
/** A Project contact is a project manager when that is their role in the project. */
export const isManager = (p: ProjectContact) => p.role === PROJECT_MANAGER_ROLE;
const contactRoleValid = (p: ProjectContact) => !!p.role && (p.role !== "other" || p.roleOther.trim().length > 0);

/** The data owners and the officers as written: `dataOwners` (each with the officers whose organisation it is) and `projectContacts` (every officer,
 *  one list), with the flat owner fields kept in step (the first owner), so the project page, project access and the reports read a project with
 *  several owners as they read one. An officer's `organisation` is the name of the owner they belong to (nothing for an individual owner), or what
 *  was typed under "Other". */
export function withOwners(owners: DataOwner[], officers: ProjectContact[]): Pick<ProjectDetailsState, "dataOwners" | "dataOwnerType" | "dataOwnerOrgName" | "projectContacts"> {
  const linked = owners.map((o) => ({ ...o, officers: officers.filter((p) => p.orgOwnerId === o.id) }));
  const people = officers.map((p) => {
    const o = linked.find((x) => x.id === p.orgOwnerId);
    return p.orgOwnerId === null || p.orgOwnerId === undefined ? p : { ...p, organisation: o && o.type === "organisation" ? o.orgName.trim() : "" };
  });
  return {
    dataOwners: linked.map((o) => ({ ...o, officers: people.filter((p) => p.orgOwnerId === o.id) })),
    dataOwnerType: owners[0]?.type ?? "organisation",
    dataOwnerOrgName: owners[0]?.orgName ?? "",
    projectContacts: people,
  };
}

/** The next free officer id. */
export const nextOfficerId = (officers: ProjectContact[]) => Math.max(0, ...officers.map((p) => p.id)) + 1;

/** Every mandatory detail of the data owners and of the project officers, named the way the form labels it. */
export function missingOwnerFieldsV2(d: ProjectDetailsState): string[] {
  const owners = ownersOf(d);
  const officers = officersOf(d);
  const out: string[] = [];
  owners.forEach((o, oi) => {
    const of = owners.length > 1 ? ` (data owner ${oi + 1})` : "";
    if (o.type === "organisation" && !o.orgName.trim()) out.push(`Organisation / Institution name${of}`);
  });
  officers.forEach((p, i) => {
    // Each item names the field, then which officer it is, so the comma-separated alert reads one item at a time: "Officer 3 first name".
    const who = officers.length > 1 ? `Officer ${i + 1}` : "Project officer";
    if (!p.firstName.trim()) out.push(`${who} first name`);
    if (!p.lastName.trim()) out.push(`${who} last name`);
    if (!p.email.trim()) out.push(`${who} email`);
    if (!p.role) out.push(`${who} role in project`);
    else if (!contactRoleValid(p)) out.push(`${who} role in project, please specify`);
    if (p.orgOwnerId === null && !p.organisation.trim()) out.push(`${who} organisation / institution name`);
  });
  // No officer has to be a Project Manager: there is no prerequisite to be a data owner (the designer, 17 Nov 2026; before it, an
  // organisation needed one). The primary contact is one for the project, and `officersOf` always has one.
  return out.map((m) => m.charAt(0).toUpperCase() + m.slice(1));
}

export function missingMethodFieldsV2(c: DataCollectionState): string[] {
  const out: string[] = [];
  const has = (m: CollectionMethod) => c.collectionMethods.includes(m);
  if (c.collectionMethods.length === 0) out.push("Methodology");
  if (has("systematic")) {
    const chosen = c.methodologies ?? [];
    if (chosen.length === 0) out.push("At least one systematic methodology");
    if (chosen.some((m) => m.id === OTHER_METHODOLOGY && !m.other?.trim())) out.push("Other methodology (please name it)");
  }
  if (has("other") && !c.otherMethod?.trim()) out.push("Description of the methodology");
  if (has("analysis")) {
    const chosen = c.analyses ?? [];
    if (chosen.length === 0) out.push("At least one type of analysis or reporting");
    if (chosen.some((m) => m.id === OTHER_METHODOLOGY && !m.other?.trim())) out.push("Other analysis or reporting (please name it)");
  }
  return out;
}

function missingFieldsV2(id: SectionId, s: FormState): string[] | null {
  const d = s.details;
  switch (id) {
    case "owner":
      return missingOwnerFieldsV2(d);
    case "extent":
      return isGeoExtentComplete(s.collection.geographicExtent) ? [] : ["Geographic extent"];
    case "method":
      return missingMethodFieldsV2(s.collection);
    default:
      return null;
  }
}

/** A project saved before methodologies were a list (the project page's seed, version 1) holds its methodology as text. For editing
 *  it in the list, that text becomes one entry with the limitations as its note; nothing is rewritten until the list is changed. */
export function withLegacyMethodologies(c: DataCollectionState): DataCollectionState {
  if (!c.collectionMethods.includes("systematic") || c.methodologies || !c.methodDetails.trim()) return c;
  return { ...c, methodologies: [{ rid: 1, id: c.methodDetails.trim(), note: c.limitationsAndBiases }] };
}

/** The methodologies as text: names for `methodDetails`, and each note under its name for `limitationsAndBiases`. A project can hold more than one method, so
 *  these are the names and notes of every one chosen: the systematic methodologies, the kinds of analysis or reporting, and an Other method's description. */
export function methodologySummary(c: DataCollectionState): { names: string; notes: string } {
  const label = (m: MethodologyChoice) => (m.id === OTHER_METHODOLOGY && m.other?.trim() ? m.other.trim() : m.id);
  const chosen = [...(c.collectionMethods.includes("systematic") ? (c.methodologies ?? []) : []), ...(c.collectionMethods.includes("analysis") ? (c.analyses ?? []) : [])];
  const other = c.collectionMethods.includes("other") ? (c.otherMethod?.trim() ?? "") : "";
  return {
    names: [...chosen.map(label), ...(other ? [other] : [])].join(", "),
    notes: chosen
      .filter((m) => m.note.trim())
      .map((m) => `${label(m)}: ${m.note.trim()}`)
      .join("\n"),
  };
}

/** What a project accepts for a dataset, by method: each method it holds, with the methodologies chosen under it (Systematic: BAM, BCM, RAM; Analysis/Reporting: its kinds;
 *  Other: what it is). Shown on the dataset upload, so the person knows what is accepted before they add files. A method with nothing under it (Incidental observations)
 *  is a line of its own. */
export function acceptedMethodologies(c: DataCollectionState): { method: string; accepted: string[] }[] {
  const label = (m: MethodologyChoice) => (m.id === OTHER_METHODOLOGY && m.other?.trim() ? m.other.trim() : m.id);
  const withList = withLegacyMethodologies(c);
  return COLLECTION_METHOD_OPTIONS.filter((o) => withList.collectionMethods.includes(o.id)).map((o) => ({
    method: o.label,
    accepted: o.id === "systematic" ? (withList.methodologies ?? []).map(label) : o.id === "analysis" ? (withList.analyses ?? []).map(label) : o.id === "other" && withList.otherMethod?.trim() ? [withList.otherMethod.trim()] : [],
  }));
}

/** A version 2 form as the project page reads it: the contacts written out as the data owner's contacts (the primary
 *  first) and the project managers, and the methodologies as `methodDetails` and `limitationsAndBiases`. */
export function toSavedForm(s: FormState, version: FormVersion): FormState {
  if (version === 1) return s;
  const { names, notes } = methodologySummary(s.collection);
  return {
    ...s,
    restrictions: toSavedRestrictions(s.restrictions),
    details: toSavedDetails(s.details),
    collection: { ...s.collection, surveyType: null, methodDetails: names, limitationsAndBiases: notes },
  };
}

/** First Nations "Restricted - subject to IIA conditions" is a restriction on the project, and the project page already shows and edits one (the Cultural sensitivities card: the Indigenous Information Authority, its
 *  contact, what is expected and why), so it is saved as that kind too. Nothing else changes. */
export function toSavedRestrictions(r: RestrictionsState): RestrictionsState {
  if (firstNationsOf(r) !== "restricted" || r.enabledTypes.has("cultural")) return r;
  return { ...r, hasRestrictions: true, enabledTypes: new Set([...r.enabledTypes, "cultural" as const]) };
}

/** A project saved before owners were a list, as Add Project writes one (the designer, 1 Dec 2026: the project page's edit form for contacts "is inconsistent with what we have on the project creation form"). Its one owner and its
 *  contacts (the primary first, each with the role they hold) become the owner and the project officers, each in that owner's organisation, and its project managers become officers too, keeping the role they were given: the
 *  people are the same, in the one list the form edits. A project that is already a list is returned as it is. Nothing is saved by this: it is what the edit form opens with, and what saving writes (`toSavedDetails`). */
export function asOwnersList(d: ProjectDetailsState): ProjectDetailsState {
  if (d.dataOwners || d.projectContacts?.length) return d;
  const organisation = d.dataOwnerType === "organisation" ? d.dataOwnerOrgName.trim() : "";
  // A manager in the owner's organisation (or with none named) belongs to the owner; one in another organisation or team ("DEW Biodiversity Team") is "Other", with its name kept. A contact is the owner's: the page always showed them under it.
  const inOwner = (org: string | undefined): number | null => (!org?.trim() || org.trim() === organisation ? 1 : null);
  const contacts = d.dataOwnerContacts.map<ProjectContact>((c, i) => {
    const role = c.role !== undefined ? { role: c.role ?? null, roleOther: c.roleOther ?? "" } : i === 0 ? { role: d.roleOfWork, roleOther: d.roleOfWorkOther } : { role: null, roleOther: "" };
    return { id: c.id, firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, organisation, ...role, isPrimary: i === 0, isManager: false, orgOwnerId: 1 };
  });
  const next = Math.max(0, ...contacts.map((c) => c.id)) + 1;
  const managers = d.projectManagers.map<ProjectContact>((m, i) => ({ ...m, id: next + i, organisation: m.organisation || organisation, isPrimary: false, isManager: false, orgOwnerId: inOwner(m.organisation) }));
  return { ...d, projectContacts: [...contacts, ...managers] };
}

/** The people half of `toSavedForm`, also used when the project page's Published by card is saved. The project's primary
 *  contact is the first owner's. */
export function toSavedDetails(d: ProjectDetailsState): ProjectDetailsState {
  const people = officersOf(d);
  const primary = people.find((p) => p.isPrimary) ?? people[0];
  const ordered = primary ? [primary, ...people.filter((p) => p !== primary)] : people;
  return {
    ...d,
    // Saved as a list even when the owner section was never changed (a draft that kept the flat fields), so the project page
    // edits the owners as Add Project does.
    ...withOwners(ownersOf(d), people),
    roleOfWork: primary?.role ?? null,
    roleOfWorkOther: primary?.roleOther ?? "",
    dataOwnerContacts: ordered.map(({ id, firstName, lastName, email, phone, role, roleOther }) => ({ id, firstName, lastName, email, phone, role, roleOther })),
    projectManagers: people.filter(isManager).map(({ id, firstName, lastName, email, phone, organisation, role, roleOther, isPrimary }) => ({ id, firstName, lastName, email, phone, organisation, role, roleOther, isPrimary })),
    // What each person can do, as set on their officer card (a project manager is always Full control, so is not stored).
    projectAccess: Object.fromEntries(people.filter((p) => !isManager(p) && accessKey(p)).map((p) => [accessKey(p), accessOf(p)])),
  };
}

export function isSectionValid(id: SectionId, s: FormState, version: FormVersion = 1): boolean {
  if (version === 2) {
    if (id === "review") return visibleSections(s.restrictions).filter((sec) => sec !== "review").every((sec) => isSectionValid(sec, s, 2));
    const v2 = missingFieldsV2(id, s);
    if (v2) return v2.length === 0;
  }
  const d = s.details;
  const c = s.collection;
  switch (id) {
    case "basics":
      return d.shortTitle.trim().length > 0 && d.abstract.trim().length > 0 && !!d.startDate;
    case "owner":
      return (
        (d.dataOwnerType === "individual" || d.dataOwnerOrgName.trim().length > 0) &&
        contactValid(d.dataOwnerContacts[0]) &&
        // An individual owner is the person: they give their role here and have no project managers; an organisation names its managers.
        (d.dataOwnerType === "individual" ? roleValid(d) : d.projectManagers.some((m) => m.firstName.trim() && m.lastName.trim() && m.email.trim()))
      );
    case "extent":
      return isGeoExtentComplete(c.geographicExtent);
    case "method":
      return !!c.surveyType && c.collectionMethods.length > 0 && c.methodDetails.trim().length > 0 && (d.dataOwnerType === "individual" || roleValid(d));
    case "restrictions":
      // "Other restrictions" is explained on this page, so its explanation is part of it being complete.
      return (
        isFirstNationsValid(s.restrictions) &&
        (!s.restrictions.hasRestrictions ||
          (s.restrictions.enabledTypes.size > 0 &&
            (!s.restrictions.enabledTypes.has("other") || s.restrictions.otherRestrictions.trim().length > 0) &&
            (!s.restrictions.enabledTypes.has("species") || isTypeValid("species", s.restrictions)) &&
            (!s.restrictions.enabledTypes.has("embargo") || isTypeValid("embargo", s.restrictions))))
      );
    case "dataset":
      return true; // option 2's step answers for itself (with-dataset/dataset-step.tsx); here it asks for nothing, so a flow without it is unchanged
    case "review":
      return visibleSections(s.restrictions)
        .filter((sec) => sec !== "review")
        .every((sec) => isSectionValid(sec, s));
    default:
      return isTypeValid(id, s.restrictions);
  }
}

/** The whole form: every visible section valid (what "Create project" needs). */
export function isFormValid(s: FormState, version: FormVersion = 1): boolean {
  return isSectionValid("review", s, version);
}

/** The data owner half of the Data owner section: the owner and the primary contact. The project page edits
 *  it as its own card. */
export function missingOwnerFields(s: FormState): string[] {
  const d = s.details;
  const contact = d.dataOwnerContacts[0];
  const out: string[] = [];
  if (d.dataOwnerType === "organisation" && !d.dataOwnerOrgName.trim()) out.push("Organisation / Institution name");
  if (!contact || !contact.firstName.trim()) out.push("Primary contact first name");
  if (!contact || !contact.lastName.trim()) out.push("Primary contact last name");
  if (!contact || !contact.email.trim()) out.push("Primary contact email");
  return out;
}

/** The team half of the Data owner section (it was the Project team section): the managers of an organisation, or the role of an individual. */
export function missingTeamFields(s: FormState): string[] {
  const d = s.details;
  const out: string[] = [];
  if (d.dataOwnerType === "individual") {
    if (!d.roleOfWork) out.push("Your role");
    else if (d.roleOfWork === "other" && !d.roleOfWorkOther.trim()) out.push("Your role (please specify)");
  } else if (!d.projectManagers.some((m) => m.firstName.trim() && m.lastName.trim() && m.email.trim())) out.push("A project manager with a name and email");
  return out;
}

/** The mandatory details a section is still missing, named the way the form labels them. Shown in the
 *  "Details missing" alert when Continue is pressed. Empty exactly when `isSectionValid` is true. */
export function missingFields(id: SectionId, s: FormState, version: FormVersion = 1): string[] {
  if (version === 2) {
    if (id === "review") return visibleSections(s.restrictions).filter((sec) => sec !== "review" && !isSectionValid(sec, s, 2)).map((sec) => sectionMeta(sec, 2).title);
    const v2 = missingFieldsV2(id, s);
    if (v2) return v2;
  }
  const d = s.details;
  const c = s.collection;
  const r = s.restrictions;
  const out: string[] = [];
  const blank = (v: string) => !v.trim();
  switch (id) {
    case "basics":
      if (blank(d.shortTitle)) out.push("Project name");
      if (blank(d.abstract)) out.push("Abstract");
      if (!d.startDate) out.push("Start date");
      break;
    case "owner":
      out.push(...missingOwnerFields(s), ...missingTeamFields(s));
      break;
    case "extent":
      if (!isGeoExtentComplete(c.geographicExtent)) out.push("Geographic extent");
      break;
    case "method":
      if (!c.surveyType) out.push("Survey type");
      if (c.collectionMethods.length === 0) out.push("Method of data collection");
      if (blank(c.methodDetails)) out.push("Methodology");
      if (d.dataOwnerType === "organisation") {
        if (!d.roleOfWork) out.push("Your role");
        else if (d.roleOfWork === "other" && blank(d.roleOfWorkOther)) out.push("Your role (please specify)");
      }
      break;
    case "restrictions":
      if (r.hasRestrictions && r.enabledTypes.size === 0) out.push("At least one kind of restriction");
      if (r.hasRestrictions && r.enabledTypes.has("other") && blank(r.otherRestrictions)) out.push("Explanation of the other restrictions");
      if (r.hasRestrictions && r.enabledTypes.has("species") && !isTypeValid("species", r)) out.push("The species you are concerned about");
      if (r.hasRestrictions && r.enabledTypes.has("embargo")) {
        if (r.embargo.types.length === 0) out.push("Type of embargo");
        if (blank(r.embargo.reason)) out.push("Embargo justification");
        if (!r.embargo.endDate) out.push("Embargo end date");
      }
      if (firstNationsOf(r) === "authorised" && blank(r.iiaReference ?? "")) out.push("Indigenous Information Authority (IIA) name or reference");
      if (firstNationsOf(r) === "restricted") {
        const cu = culturalOf(r);
        if (blank(cu.authority)) out.push("Indigenous Information Authority");
        if (blank(cu.contact)) out.push("IIA contact details");
        if (blank(cu.justification)) out.push("Justification for the First Nations restriction");
      }
      break;
    case "embargo":
      if (r.embargo.types.length === 0) out.push("Type of embargo");
      if (blank(r.embargo.reason)) out.push("Embargo justification");
      if (!r.embargo.endDate) out.push("Embargo end date");
      break;
    case "species":
      if (r.species.length === 0) out.push("At least one species");
      else if (!isTypeValid("species", r)) out.push("Details for each restricted species");
      break;
    case "locations":
      if (r.locations.length === 0) out.push("At least one location");
      else {
        if (r.locations.some((l) => !l.name.trim())) out.push("A name for each location");
        if (r.locations.some((l) => !l.justification.trim())) out.push("A justification for each location");
      }
      break;
    case "cultural": {
      const cu = culturalOf(r);
      if (blank(cu.authority)) out.push("Indigenous Information Authority");
      if (blank(cu.contact)) out.push("IIA contact details");
      if (blank(cu.justification)) out.push("Justification");
      break;
    }
    case "all":
      if (blank(allRecordsOf(r).justification)) out.push("Justification");
      break;
    case "metadata":
      if (!isTypeValid("metadata", r)) out.push("A project detail to restrict, and the justification");
      break;
    case "other":
      if (blank(r.otherRestrictions)) out.push("Description of the restriction");
      break;
    case "review":
      for (const sec of visibleSections(r)) if (sec !== "review" && !isSectionValid(sec, s)) out.push(sectionMeta(sec).title);
      break;
  }
  return out;
}
