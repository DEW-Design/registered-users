"use client";

// Step 3, redesigned the same way as Steps 1 and 2 - a one-question-at-a-time sequence built on
// the shared `TypeformCard`/`ChoiceTile` shell, per direct feedback that the original single
// Yes/No radio + boxed-Accordion screen didn't match the other two steps' experience. The 5 real
// restriction types (Figma node 2298:179004) are unchanged - only how they're asked changed:
//
// Sequence: "Any restrictions?" (No / Yes tiles) -> [Yes only] "Which kinds?" (multi-select tiles)
// -> one focused card per selected type, in fixed order (Embargo, Species, Locations, Project
// Metadata, Other) -> Review (summary + edit-jump links, "Create Project").
//
// The card list is derived from state every render, so each card is tracked by id rather than by
// index - toggling a type on/off on the "Which kinds?" card changes how many cards follow it, and
// an index would silently point at the wrong card afterwards. Deselecting a type never clears its
// own form state (same as the accordion version), so re-selecting it brings the answers back.

import { useState, type ReactNode } from "react";
import { today, getLocalTimeZone } from "@internationalized/date";
import { Database01, DotsHorizontal, Edit05, Feather, Globe01, Hourglass03, Lock01, LockKeyholeCircle, MarkerPin04, Users03 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { MultiSelect } from "@/components/base/select/multi-select";
import { InputDatePicker } from "@/components/custom/date-picker/input-date-picker";
import { Input } from "@/components/base/input/input";
import { HintText } from "@/components/base/input/hint-text";
import { TextArea } from "@/components/base/textarea/textarea";
import { RecordRow } from "@/app/pages/_shared/record-hero";
import { TypeformCard, ChoiceTile } from "./typeform-card";
import { EMBARGO_TYPE_OPTIONS, PROJECT_METADATA_CONCEPTS, REGISTRATION_SPECIES, SPECIES_CONCEPTS, canAssignEmbargoTypes, maxEmbargoMonths, formatEmbargoDuration } from "./data";
import { SpeciesRestrictionSection, isSpeciesEntryValid } from "./species-restriction";
import { useUserRole } from "@/lib/use-user-role";
import { LocationRestrictionSection, isLocationEntryValid } from "./location-restriction";
import { ExpectationSelect, JustificationField, expectationLabel } from "./restriction-fields";
import { ConceptRows, isConceptRowsValid, conceptLabel } from "./concept-rows";
import { allRecordsOf, culturalOf, firstNationsOf, type EmbargoType, type ExpectedRestriction, type RestrictionTypeKey, type RestrictionsState } from "./types";

// Each type says its longest period, as a pill at the far right of its row in the list (the designer, 1 Dec 2026); a type with no fixed maximum says what it is instead ("Ongoing", "Temporary").
// An admin-assigned type (Cultural, Sensitivity review) is left out for a role that cannot assign it, unless the project already holds it, so it still reads and can be taken off (the business, 3 Dec 2026).
const embargoTypeItems = (role: string, held: readonly string[]) =>
    EMBARGO_TYPE_OPTIONS.filter((o) => !o.adminAssigned || canAssignEmbargoTypes(role) || held.includes(o.id)).map((o) => ({
        id: o.id,
        label: o.label,
        pill: o.maxMonths === null ? (o.openLabel ?? "No maximum") : `Max ${formatEmbargoDuration(o.maxMonths)}`,
    }));

export const RESTRICTION_TYPE_META: { key: RestrictionTypeKey; title: string; description: string; icon: typeof Lock01 }[] = [
    { key: "embargo", title: "Embargo", description: "Temporarily hide this project from public distribution until a specified date", icon: Hourglass03 },
    { key: "species", title: "Restrict data based on Species", description: "Select any species that you want restricted for your project", icon: Feather },
    { key: "cultural", title: "Restrict data based on Cultural Sensitivities", description: "Name the Indigenous Information Authority for this project's culturally sensitive data", icon: Users03 },
    { key: "locations", title: "Restrict data based on Locations", description: "Manage protection rules for sensitive locations recorded in this project", icon: MarkerPin04 },
    { key: "all", title: "Restrict all records within this Project", description: "Every record in this project is restricted", icon: LockKeyholeCircle },
    { key: "metadata", title: "Restrict data based on Project Metadata", description: "Set protection rules for project data such as collection methods and observer details", icon: Database01 },
    { key: "other", title: "Other restrictions", description: "Request protection rules for any other restrictions associated with this project", icon: DotsHorizontal },
];

/** The kinds of restriction a person can switch on (the designer, 25 Oct 2026): Embargo, Species, Cultural Sensitivities,
 *  Locations and All records. "Other restrictions" (hidden 2 Oct 2026) and Project Metadata (replaced by All records, 25 Oct
 *  2026) are no longer offered: a project that already has one still shows and edits it, nothing new can add one. */
export const OFFERED_RESTRICTION_TYPES = RESTRICTION_TYPE_META.filter((m) => m.key !== "other" && m.key !== "metadata");

export function isEmbargoValid(embargo: RestrictionsState["embargo"]): boolean {
    return (
        embargo.types.length > 0 &&
        embargo.reason.trim().length > 0 &&
        !!embargo.endDate
    );
}

export function isTypeValid(key: RestrictionTypeKey, r: RestrictionsState): boolean {
    if (key === "embargo") return isEmbargoValid(r.embargo);
    // A "restrict by species/location" choice with nothing nominated restricts nothing - the
    // accordion version let this through silently; each now needs at least one real entry.
    // Add Project's Species kind (1 Dec 2026) is answered, not nominated: whether the species already restricted statewide cover the person's concerns. A project that names species of its own is checked entry by entry.
    if (key === "species") return r.species.length > 0 ? r.species.every(isSpeciesEntryValid) : (r.speciesOfConcern?.length ?? 0) > 0 || r.speciesCovered === "yes" || r.speciesCovered === "no";
    if (key === "locations") return r.locations.length > 0 && r.locations.every(isLocationEntryValid);
    if (key === "cultural") {
        const c = culturalOf(r);
        return !!c.authority.trim() && !!c.contact.trim() && !!c.justification.trim();
    }
    if (key === "all") return !!allRecordsOf(r).justification.trim();
    if (key === "metadata") return isConceptRowsValid(r.metadata.concepts, PROJECT_METADATA_CONCEPTS, true);
    return r.otherRestrictions.trim().length > 0;
}

/** First Nations considerations (1 Dec 2026): "Authorised" needs the approving authority named; "Restricted" needs the Indigenous Information Authority, how to reach it, and a justification. "None" asks nothing. */
export function isFirstNationsValid(r: RestrictionsState): boolean {
    const choice = firstNationsOf(r);
    if (choice === "authorised") return !!(r.iiaReference ?? "").trim();
    if (choice === "restricted") {
        const c = culturalOf(r);
        return !!c.authority.trim() && !!c.contact.trim() && !!c.justification.trim();
    }
    return true;
}

/** The restrictions as plain lines, each a label and what it says, for a callout or a summary (the dataset upload, 1 Dec 2026): the kinds that are on, in their short names, then First Nations considerations
 *  when there are any (the choice, and the authority it names). Nothing when nothing applies. Plain text, so it can be kept on a dataset. */
export function restrictionLines(r: RestrictionsState): { label: string; value: string }[] {
    return restrictionLinesWithTreatment(r).map(({ label, value }) => ({ label, value }));
}

/** What a restriction does to the data, said once for the dataset page's "Project restrictions" table (the business, 3 Dec 2026: "an extra column that says the treatment, ie govt eyes only or 10km accuracy"). It is what the person
 *  EXPECTED (an admin decides the level after review), so it is shown as an expected treatment, never a decision. An embargo hides the project from public distribution, which is its treatment; a kind that holds an expectation (species and
 *  locations entries, all records) says it; the rest have none, and say who decides. OPEN with the business: whether a blank would be preferred for those. */
const TREATMENT_EMBARGO = "Hidden from public distribution";
const TREATMENT_UNDECIDED = "Decided by a BioData Admin after review";
function treatmentFor(key: RestrictionTypeKey | "firstNations", r: RestrictionsState): string {
    if (key === "embargo") return TREATMENT_EMBARGO;
    const expected = (items: { expectation?: ExpectedRestriction | null }[]) => [...new Set(items.map((x) => expectationLabel(x.expectation)).filter(Boolean))].join(", ");
    const said = key === "species" ? expected(r.species) : key === "locations" ? expected(r.locations) : key === "all" ? expectationLabel(allRecordsOf(r).expectation) : "";
    return said || TREATMENT_UNDECIDED;
}

/** `restrictionLines`, each with its expected treatment. The stored shape of a dataset's own restriction lines is `restrictionLines`' (label and value), so the treatment is not part of it. */
export function restrictionLinesWithTreatment(r: RestrictionsState): { label: string; value: string; treatment: string }[] {
    const first = firstNationsOf(r);
    const cultural = culturalOf(r);
    const lines = r.hasRestrictions || r.enabledTypes.size > 0
        ? RESTRICTION_TYPE_META.filter((m) => r.enabledTypes.has(m.key) && !(m.key === "cultural" && first === "restricted")).map((m) => ({
              label: m.key === "species" ? "Species" : m.key === "cultural" ? "Cultural sensitivities" : m.title,
              value: restrictionSummaryFor(m.key, r),
              treatment: treatmentFor(m.key, r),
          }))
        : [];
    if (first !== "none") {
        const authority = first === "authorised" ? (r.iiaReference ?? "").trim() : cultural.authority.trim();
        lines.push({
            label: "First Nations considerations",
            value: [first === "authorised" ? "Authorised Open Data under Indigenous Information Authority (IIA) clearance" : "IIA approved restriction", authority].filter(Boolean).join(", "),
            treatment: treatmentFor("firstNations", r),
        });
    }
    return lines;
}

/** What a dataset's own restrictions still need (the dataset upload, 1 Dec 2026): one kind, or First Nations considerations, and every kind's own details, named as the form names them. Empty when complete. */
export function ownRestrictionsMissing(r: RestrictionsState): string[] {
    const out: string[] = [];
    const first = firstNationsOf(r);
    if (r.enabledTypes.size === 0 && first === "none") out.push("At least one kind of restriction, or First Nations considerations");
    if (r.enabledTypes.has("embargo") && !isEmbargoValid(r.embargo)) out.push("Embargo details");
    if (r.enabledTypes.has("species") && !isTypeValid("species", r)) out.push("The species you are concerned about");
    if (r.enabledTypes.has("other") && !r.otherRestrictions.trim()) out.push("Explanation of the other restrictions");
    if (first === "authorised" && !(r.iiaReference ?? "").trim()) out.push("Indigenous Information Authority (IIA) name or reference");
    if (first === "restricted") {
        const c = culturalOf(r);
        if (!c.authority.trim()) out.push("Indigenous Information Authority");
        if (!c.contact.trim()) out.push("IIA contact details");
        if (!c.justification.trim()) out.push("Justification for the First Nations restriction");
    }
    return out;
}

/** The person ticked Species on Add Project and said the species already restricted statewide do not cover their concerns, and has named none of their own: a sensitive species nomination is still to be made, and the
 *  project page says so (the designer, 1 Dec 2026: "you mentioned you had species restrictions, please fill out the sensitive nomination form"). */
export function speciesNominationNeeded(r: RestrictionsState): boolean {
    return r.hasRestrictions && r.enabledTypes.has("species") && r.speciesCovered === "no" && r.species.length === 0;
}

/** The species the person named that the statewide list does not cover, by id (the scientific name the nomination form opens on). Empty where no nomination is needed. */
export function speciesIdsNeedingNomination(r: RestrictionsState): string[] {
    if (!speciesNominationNeeded(r)) return [];
    return (r.speciesOfConcern ?? []).filter((id) => {
        const s = REGISTRATION_SPECIES.find((x) => x.id === id);
        return !!s && !s.alreadySensitive;
    });
}

/** The common names of the species the person named that the statewide list does not cover, for the project page's notice ("Bush Stone-curlew needs a nomination"). Empty where no nomination is needed. */
export function speciesNeedingNomination(r: RestrictionsState): string[] {
    return speciesIdsNeedingNomination(r).flatMap((id) => REGISTRATION_SPECIES.find((x) => x.id === id)?.commonName ?? []);
}

export function isStep3Valid(restrictions: RestrictionsState): boolean {
    if (!isFirstNationsValid(restrictions)) return false;
    if (!restrictions.hasRestrictions) return true;
    if (restrictions.enabledTypes.size === 0) return false;
    return Array.from(restrictions.enabledTypes).every((key) => isTypeValid(key, restrictions));
}

type CardId = "any" | "types" | RestrictionTypeKey | "review";

export const TYPE_CARD_TITLES: Record<RestrictionTypeKey, { title: string; description: string }> = {
    embargo: { title: "Tell us about the embargo", description: "Choose why this project is embargoed and when it should become available." },
    species: { title: "Which species need protecting?", description: "Nominate every species whose records in this project should be treated as sensitive." },
    cultural: { title: "Which cultural sensitivities apply?", description: "Name the Indigenous Information Authority and tell us why the data is restricted." },
    locations: { title: "Which locations are sensitive?", description: "Nominate every location whose records in this project should be protected." },
    all: { title: "Restrict every record", description: "Every record in this project is restricted. Tell us why." },
    metadata: { title: "Which project details should be restricted?", description: "Pick the concepts to protect, and tell us why." },
    other: { title: "Describe any other restriction", description: "Anything not covered by the other restriction types." },
};

/** One enabled restriction type's own summary line - shared by the review card below and by any
 *  external read-only display of a `RestrictionsState` (e.g. project-detail/option-3's own
 *  Overview stage, which shows this same summary before the user opens the real editor). */
export function restrictionSummaryFor(key: RestrictionTypeKey, value: RestrictionsState): string {
    if (key === "embargo") {
        const labels = value.embargo.types.map((t) => EMBARGO_TYPE_OPTIONS.find((o) => o.id === t)?.label ?? t).join(", ");
        const until = value.embargo.endDate ? ` - until ${value.embargo.endDate.toDate(getLocalTimeZone()).toLocaleDateString("en-AU")}` : "";
        return `${labels}${until}`;
    }
    if (key === "species" && value.species.length === 0) {
        const chosen = (value.speciesOfConcern ?? []).map((id) => REGISTRATION_SPECIES.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s);
        if (chosen.length > 0) {
            const needs = chosen.filter((s) => !s.alreadySensitive);
            return `${chosen.map((s) => s.commonName).join(", ")}${needs.length > 0 ? `. A sensitive species nomination is still to be made for ${needs.map((s) => s.commonName).join(", ")}` : ". Already restricted statewide"}`;
        }
        return value.speciesCovered === "no" ? "A sensitive species nomination is still to be made" : value.speciesCovered === "yes" ? "The species already restricted statewide cover this project" : "";
    }
    if (key === "species")
        return value.species
            .map((s) => {
                const name = REGISTRATION_SPECIES.find((r) => r.id === s.speciesId)?.commonName ?? s.speciesId;
                const scope = s.scope === "all" ? "all concepts" : s.concepts.map((c) => conceptLabel(c, SPECIES_CONCEPTS)).join(", ");
                return `${name} (${scope})`;
            })
            .join("; ");
    if (key === "locations") return value.locations.map((l) => l.name).join(", ");
    if (key === "cultural") {
        const c = culturalOf(value);
        // The authority only: the form no longer asks what is expected for a cultural restriction (3 Dec 2026), and a value saved earlier is not shown.
        return c.authority;
    }
    if (key === "all") return expectationLabel(allRecordsOf(value).expectation) || "All records";
    if (key === "metadata") return value.metadata.concepts.filter((c) => c.concept).map((c) => conceptLabel(c, PROJECT_METADATA_CONCEPTS)).join(", ");
    return value.otherRestrictions;
}

/** Every enabled restriction type's own row (title/icon/summary), in the same fixed order the
 *  wizard itself uses - the one shared source both the wizard's own review card and an external
 *  read-only display build their rows from, so the two can never list restrictions differently. */
export function restrictionsSummaryRows(value: RestrictionsState): { key: RestrictionTypeKey; title: string; icon: typeof Lock01; summary: string }[] {
    return RESTRICTION_TYPE_META.filter((m) => value.enabledTypes.has(m.key)).map((m) => ({ key: m.key, title: m.title, icon: m.icon, summary: restrictionSummaryFor(m.key, value) }));
}

/** One restriction type's own field set, extracted out of the wizard sequence below so it can be
 *  reused standalone - `project-detail/option-3`'s own per-type editable cards render exactly this,
 *  the same fields the wizard itself asks, rather than a second, hand-rolled copy of the same form.
 *  Owns its own local "has the user touched the embargo end date" tracking (reset per mount, which
 *  is correct here - each standalone edit session starts fresh) rather than depending on the
 *  wizard's own step-level state, since a standalone caller never has that state to hand down. */
/** How a caller lays one field group out. Add Project passes its form row (label and help on the left, the field on the right, CONTRACTS 4.1
 *  item 3); without it the fields stack under their own labels, as the project page's cards show them. */
export type RestrictionRow = (row: { title: string; required?: boolean; children: ReactNode }) => ReactNode;

export function RestrictionTypeFields({
    typeKey,
    value,
    onChange,
    showErrors = false,
    row,
}: {
    typeKey: RestrictionTypeKey;
    value: RestrictionsState;
    onChange: (value: RestrictionsState) => void;
    /** True once the person tried to move on with something missing: the newer kinds mark their empty fields. */
    showErrors?: boolean;
    /** Opt-in: lay each field group out as a row of the caller's form. The row's title is then the field's label, so the field carries it as its
     *  accessible name only. */
    row?: RestrictionRow;
}) {
    const patch = (partial: Partial<RestrictionsState>) => onChange({ ...value, ...partial });
    const inRows = !!row;
    // One field group: the caller's row, or the group as it is.
    const group = (title: string, required: boolean, children: ReactNode) => (row ? row({ title, required, children }) : children);
    // A field's label: its own when stacked, the row's title (so only an accessible name here) in a row.
    const named = (label: string) => (inRows ? { "aria-label": label } : { label });
    const stack = (children: ReactNode) => (inRows ? <>{children}</> : <div className="flex flex-col gap-4">{children}</div>);

    const [embargoEndDateTouched, setEmbargoEndDateTouched] = useState(false);
    const role = useUserRole();
    const embargoItems = embargoTypeItems(role, value.embargo.types);
    const embargoMaxMonths = maxEmbargoMonths(value.embargo.types);
    const embargoMaxDate = value.embargo.types.length > 0 && embargoMaxMonths !== null ? today(getLocalTimeZone()).add({ months: embargoMaxMonths }) : null;

    const handleEmbargoTypesChange = (keys: Set<string>) => {
        const types = Array.from(keys) as EmbargoType[];
        const newMax = maxEmbargoMonths(types);
        const newMaxDate = types.length > 0 && newMax !== null ? today(getLocalTimeZone()).add({ months: newMax }) : null;
        const endDate = !newMaxDate
            ? value.embargo.endDate
            : !embargoEndDateTouched
              ? newMaxDate
              : value.embargo.endDate && value.embargo.endDate.compare(newMaxDate) > 0
                ? newMaxDate
                : value.embargo.endDate;
        patch({ embargo: { ...value.embargo, types, endDate } });
    };

    if (typeKey === "embargo")
        return stack(
            <>
                {group(
                    "Type of embargo",
                    true,
                    <>
                        <MultiSelect
                            {...named("Type of embargo")}
                            placeholder="Select embargo type(s)"
                            isRequired
                            items={embargoItems}
                            selectedKeys={new Set(value.embargo.types)}
                            onSelectionChange={(keys) => handleEmbargoTypesChange(keys as Set<string>)}
                            onReset={() => handleEmbargoTypesChange(new Set())}
                            onSelectAll={() => handleEmbargoTypesChange(new Set(embargoItems.map((o) => o.id)))}
                        >
                            {(item) => <MultiSelect.Item {...item} selectionIndicator="checkbox" selectionIndicatorAlign="left" />}
                        </MultiSelect>
                        {value.embargo.types.length > 0 && (
                            // What each chosen type means: one row per type in a bordered card, the type on the left and its meaning on the right (the
                            // record pages' own label and value row, as the review uses), in the order they were chosen. They were four loose sentences
                            // with nothing saying which type each was about.
                            <div className="overflow-hidden rounded-xl border border-secondary bg-primary">
                                {value.embargo.types.map((t) => {
                                    const option = EMBARGO_TYPE_OPTIONS.find((o) => o.id === t);
                                    return (
                                        <RecordRow key={t} label={option?.label ?? t}>
                                            <span className="text-balance">{option?.description}</span>
                                        </RecordRow>
                                    );
                                })}
                            </div>
                        )}
                    </>,
                )}
                {/* "Justification", as every other kind of restriction asks it (the designer, 25 Oct 2026; it was "Reason"). */}
                {group("Justification", true, <JustificationField value={value.embargo.reason} onChange={(v) => patch({ embargo: { ...value.embargo, reason: v } })} showErrors={showErrors} hideLabel={inRows} />)}
                {group(
                    "Embargo end date",
                    true,
                    <div className="flex w-full max-w-xs flex-col gap-1.5">
                        <InputDatePicker
                            {...named("Embargo end date")}
                            isRequired
                            value={value.embargo.endDate}
                            onChange={(v) => {
                                setEmbargoEndDateTouched(true);
                                patch({ embargo: { ...value.embargo, endDate: v } });
                            }}
                            minValue={today(getLocalTimeZone())}
                            maxValue={embargoMaxDate ?? undefined}
                        />
                        {embargoMaxDate && embargoMaxMonths !== null && (
                            <HintText>
                                Maximum embargo period for the selected type{value.embargo.types.length > 1 ? "s" : ""}: {formatEmbargoDuration(embargoMaxMonths)}
                            </HintText>
                        )}
                        {value.embargo.types.length > 0 && embargoMaxMonths === null && <HintText>No fixed maximum for the selected type{value.embargo.types.length > 1 ? "s" : ""}.</HintText>}
                    </div>,
                )}
            </>,
        );

    if (typeKey === "cultural") {
        // The designer's four fields (25 Oct 2026): who speaks for the data and how to reach them, then the restriction itself.
        const c = culturalOf(value);
        const set = (p: Partial<typeof c>) => patch({ cultural: { ...c, ...p } });
        const missing = (v: string) => showErrors && !v.trim();
        return stack(
            <>
                {group(
                    "Indigenous Information Authority",
                    true,
                    <Input
                        {...named("Indigenous Information Authority")}
                        isRequired
                        placeholder="The community, organisation or person who speaks for this information"
                        value={c.authority}
                        onChange={(authority) => set({ authority })}
                        isInvalid={missing(c.authority)}
                        hint={missing(c.authority) ? "Enter the Indigenous Information Authority" : undefined}
                    />,
                )}
                {group(
                    "IIA contact details",
                    true,
                    <TextArea
                        {...named("IIA contact details")}
                        isRequired
                        rows={2}
                        placeholder="Name, email and phone number"
                        hint={missing(c.contact) ? "Enter the contact details" : undefined}
                        value={c.contact}
                        onChange={(contact) => set({ contact })}
                        isInvalid={missing(c.contact)}
                    />,
                )}
                {/* No "Expectations data restrictions" here (the business, 3 Dec 2026: "take away this whole box", checked with Amy): the Indigenous Information Authority's restriction is decided with the authority, not expected by the person. Species, locations and all records still ask it. */}
                {group("Justification", true, <JustificationField value={c.justification} onChange={(justification) => set({ justification })} showErrors={showErrors} hideLabel={inRows} />)}
            </>,
        );
    }

    if (typeKey === "all") {
        const a = allRecordsOf(value);
        const set = (p: Partial<typeof a>) => patch({ allRecords: { ...a, ...p } });
        return stack(
            <>
                {group("Expectations data restrictions", false, <ExpectationSelect value={a.expectation} onChange={(expectation) => set({ expectation })} hideLabel={inRows} />)}
                {group("Justification", true, <JustificationField value={a.justification} onChange={(justification) => set({ justification })} showErrors={showErrors} hideLabel={inRows} />)}
            </>,
        );
    }

    if (typeKey === "species") return group("Species", true, <SpeciesRestrictionSection entries={value.species} onChange={(species) => patch({ species })} />);
    if (typeKey === "locations") return group("Locations", true, <LocationRestrictionSection entries={value.locations} onChange={(locations) => patch({ locations })} showErrors={showErrors} />);

    if (typeKey === "metadata")
        return group(
            "Concepts",
            true,
            <div className="flex flex-col gap-4">
                <ConceptRows rows={value.metadata.concepts} onChange={(concepts) => patch({ metadata: { ...value.metadata, concepts } })} options={PROJECT_METADATA_CONCEPTS} justifyEach />
            </div>,
        );

    return group(
        "Other restrictions",
        true,
        <TextArea
            {...named("Other restrictions")}
            placeholder="Provide reasons why this restriction is needed to this project..."
            isRequired
            rows={4}
            value={value.otherRestrictions}
            onChange={(v) => patch({ otherRestrictions: v })}
            autoFocus
        />,
    );
}

export function Step3PrivacyRestrictions({
    value,
    onChange,
    onBackToPreviousStep,
    onComplete,
    reviewNextLabel = "Create Project",
    reviewTitle = "Ready to create your project",
}: {
    value: RestrictionsState;
    onChange: (value: RestrictionsState) => void;
    /** Back from the first card - returns to Step 2 (its own review card). */
    onBackToPreviousStep: () => void;
    /** Called from the review card's own primary action. */
    onComplete: () => void;
    /** The review card's own primary-action label and heading - both default to the real wizard's
     *  own "Create Project" copy, but a caller reusing this flow to *edit* an existing project's
     *  restrictions (rather than create a new one) passes something honest for that context
     *  instead, e.g. `reviewNextLabel="Save changes"` / `reviewTitle="Review restrictions"`. */
    reviewNextLabel?: string;
    reviewTitle?: string;
}) {
    const patch = (partial: Partial<RestrictionsState>) => onChange({ ...value, ...partial });
    const [cardId, setCardId] = useState<CardId>("any");

    const enabledOrdered = RESTRICTION_TYPE_META.map((m) => m.key).filter((k) => value.enabledTypes.has(k));
    const cards: CardId[] = value.hasRestrictions ? ["any", "types", ...enabledOrdered, "review"] : ["any", "review"];
    // A type deselected on its own card's "Which kinds?" jump-back can leave `cardId` pointing at a
    // card no longer in the list - fall back to the review card rather than rendering nothing.
    const currentId: CardId = cards.includes(cardId) ? cardId : "review";
    const position = cards.indexOf(currentId);
    const totalQuestions = cards.length - 1;
    const next = () => setCardId(cards[Math.min(cards.length - 1, position + 1)]);
    const back = () => (position === 0 ? onBackToPreviousStep() : setCardId(cards[position - 1]));

    const toggleType = (key: RestrictionTypeKey) => {
        const enabledTypes = new Set(value.enabledTypes);
        if (enabledTypes.has(key)) enabledTypes.delete(key);
        else enabledTypes.add(key);
        patch({ enabledTypes });
    };

    const kicker = "Privacy and restrictions";

    if (currentId === "any") {
        return (
            <TypeformCard
                cardKey="any"
                step={1}
                totalSteps={totalQuestions}
                kicker={kicker}
                title="Does your project have any restrictions on its distribution to users?"
                description="BDBSA data is open access by default. Choose Yes if some or all of this project's data needs protecting."
                onNext={next}
                onBack={back}
            >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <ChoiceTile icon={Globe01} label="No restrictions" hint="Everything in this project is openly available" isSelected={!value.hasRestrictions} onClick={() => patch({ hasRestrictions: false })} />
                    <ChoiceTile icon={Lock01} label="Yes, apply restrictions" hint="Embargo, or restricting species, cultural sensitivities, locations or all records" isSelected={value.hasRestrictions} onClick={() => patch({ hasRestrictions: true })} />
                </div>
            </TypeformCard>
        );
    }

    if (currentId === "types") {
        return (
            <TypeformCard
                cardKey="types"
                step={position + 1}
                totalSteps={totalQuestions}
                kicker={kicker}
                title="Which kinds of restriction apply?"
                description="Select all that apply - you'll set each one up next."
                nextDisabled={value.enabledTypes.size === 0}
                onNext={next}
                onBack={back}
            >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {OFFERED_RESTRICTION_TYPES.map(({ key, title, description, icon }) => (
                        <ChoiceTile key={key} icon={icon} label={title} hint={description} isSelected={value.enabledTypes.has(key)} onClick={() => toggleType(key)} />
                    ))}
                </div>
            </TypeformCard>
        );
    }

    if (currentId !== "review") {
        const key = currentId;
        const meta = RESTRICTION_TYPE_META.find((m) => m.key === key)!;
        return (
            <TypeformCard
                cardKey={key}
                step={position + 1}
                totalSteps={totalQuestions}
                kicker={`${kicker}, ${meta.title}`}
                title={TYPE_CARD_TITLES[key].title}
                description={TYPE_CARD_TITLES[key].description}
                nextDisabled={!isTypeValid(key, value)}
                onNext={next}
                onBack={back}
            >
                <RestrictionTypeFields typeKey={key} value={value} onChange={onChange} />
            </TypeformCard>
        );
    }

    // Review - same shape as Steps 1 and 2's own closing card: one summary row per answer with an
    // edit-jump link, then the review card's own primary action (real wizard's own "Create
    // Project", or a caller-supplied label when this flow is reused to edit an existing project).
    const rows: { label: string; value: string; goTo: CardId }[] = [
        { label: "Restrictions", value: value.hasRestrictions ? "Yes, apply restrictions" : "No restrictions", goTo: "any" },
        ...enabledOrdered.map((key) => ({ label: RESTRICTION_TYPE_META.find((m) => m.key === key)!.title, value: restrictionSummaryFor(key, value), goTo: key as CardId })),
    ];

    return (
        <TypeformCard
            cardKey="review"
            step={totalQuestions}
            totalSteps={totalQuestions}
            kicker="Review"
            title={reviewTitle}
            description={
                value.hasRestrictions
                    ? "Review the restrictions below before saving."
                    : "This project's data will be openly available to every BioData SA user."
            }
            showQuestionCount={false}
            nextLabel={reviewNextLabel}
            nextDisabled={!isStep3Valid(value)}
            onNext={onComplete}
            onBack={back}
        >
            <div className="flex flex-col rounded-xl border border-secondary [&>*+*]:border-t [&>*+*]:border-[var(--ui-border-secondary)]">
                {rows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 px-4 py-3">
                        <div className="flex min-w-0 flex-col">
                            <p className="text-xs font-semibold text-quaternary uppercase">{row.label}</p>
                            <p className="truncate text-sm text-secondary">{row.value || "-"}</p>
                        </div>
                        <Button color="link-gray" size="sm" iconLeading={Edit05} aria-label={`Edit ${row.label}`} onClick={() => setCardId(row.goTo)} />
                    </div>
                ))}
            </div>
        </TypeformCard>
    );
}
