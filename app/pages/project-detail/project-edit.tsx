"use client";

// Editing one card of the Overview tab in the edit drawer. The cards and their titles are the same as
// the page shows (Project details, Published by, Project managers, Geographic extent, Focus, species
// and method, Permits and identifiers, and one card per restriction). Each card's form is built from
// the Add Project registration's own pieces (`SectionFields` for Project details and each
// restriction, `MethodologyRow`, `GeoExtentPicker`, `ManagerCard`, the same option lists), so fields,
// add and remove controls and rules match registration. Save changes applies the one card; Cancel
// asks before discarding.
//
// Data owner contacts each carry their own role (CONTRACTS 4.6). There is no separate role field for
// whoever registered the project anywhere on this page.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Save01, Trash01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Select } from "@/components/base/select/select";
import { toast } from "@/components/application/toast/toast";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { DestructiveModal } from "@/components/application/modals/modal";
import { FormPage } from "@/app/pages/_shared/form-page";
import { FormRow } from "@/app/pages/_shared/form-row";
import { ROLE_OF_WORK_OPTIONS } from "@/app/pages/project-registration/data";
import { GeoExtentPicker } from "@/app/pages/project-registration/geo-extent-picker";
import { DataOwnersRow, FirstNationsRow, MethodologyRow, RestrictionKindDetails, RestrictionKindsRow, SectionFields, shownRestrictionKinds, TargetedTaxonRow } from "@/app/pages/project-registration/option-2/form-sections";
import { isSectionValid, methodologySummary, missingFields, missingMethodFieldsV2, missingOwnerFields, missingOwnerFieldsV2, asOwnersList, toSavedDetails, toSavedRestrictions, withLegacyMethodologies } from "@/app/pages/project-registration/option-2/sections";
import { RESTRICTION_TYPE_META } from "@/app/pages/project-registration/step-3-privacy-restrictions";
import { firstNationsOf, isGeoExtentComplete, type ProjectDetailsState, type RestrictionTypeKey } from "@/app/pages/project-registration/types";
import { useSampleContent } from "@/app/_prototype-tools/sample-content";
import { EditDrawer } from "./edit-drawer";
import { flashSavedCard } from "./flash";
import { PROJECT_STATUSES, useEditStore, type ProjectState, type ProjectStatus } from "./edit-store";
import { sampleProjectCard } from "./project-edit-sample";

/** The cards of the Overview tab. Restriction cards use the registration's restriction keys. */
export type ProjectCardId = "details" | "owner" | "extent" | "collection" | "add-restriction" | RestrictionTypeKey;

export const CARD_TITLES: Record<ProjectCardId, string> = {
  details: "Project details",
  owner: "Published by",
  extent: "Geographic extent",
  collection: "Methodology",
  "add-restriction": "Add a restriction",
  embargo: "Embargo",
  species: "Species restriction",
  cultural: "Cultural sensitivities restriction",
  locations: "Location restriction",
  all: "All records restriction",
  metadata: "Project metadata restriction",
  other: "Other restriction",
};

const CARD_GROUP: Record<ProjectCardId, string> = {
  details: "Overview",
  owner: "Overview",
  extent: "Data collection and methodology",
  collection: "Data collection and methodology",
  "add-restriction": "Privacy and restrictions",
  embargo: "Privacy and restrictions",
  species: "Privacy and restrictions",
  cultural: "Privacy and restrictions",
  locations: "Privacy and restrictions",
  all: "Privacy and restrictions",
  metadata: "Privacy and restrictions",
  other: "Privacy and restrictions",
};

const STATUS_ITEMS = PROJECT_STATUSES.map((s) => ({ id: s, label: s }));

/** A data owner contact's role: its own, or for the first contact the registration's `roleOfWork`. */
export function contactRole(d: ProjectDetailsState, index: number): { role: string | null; roleOther: string } {
  const c = d.dataOwnerContacts[index];
  if (!c) return { role: null, roleOther: "" };
  if (c.role !== undefined) return { role: c.role ?? null, roleOther: c.roleOther ?? "" };
  return index === 0 ? { role: d.roleOfWork, roleOther: d.roleOfWorkOther } : { role: null, roleOther: "" };
}

export function roleLabel(role: string | null, other: string): string {
  if (role === "other") return other || "Other";
  return ROLE_OF_WORK_OPTIONS.find((o) => o.id === role)?.label ?? "";
}

const blank = (v: string) => !v.trim();

/** What a card still needs before it can be saved. Empty = valid. */
export function cardMissing(id: ProjectCardId, s: ProjectState): string[] {
  const d = s.details;
  const c = s.collection;
  const out: string[] = [];
  switch (id) {
    case "details":
      return missingFields("basics", s);
    case "owner": {
      // A project with its owners saved as a list (Add Project since 16 Nov 2026) is checked as Add Project checks it.
      if (d.dataOwners) return missingOwnerFieldsV2(d);
      out.push(...missingOwnerFields(s));
      const primary = contactRole(d, 0);
      if (!primary.role) out.push("Primary contact role");
      else if (primary.role === "other" && blank(primary.roleOther)) out.push("Primary contact role (please specify)");
      return out;
    }
    case "extent":
      if (!isGeoExtentComplete(c.geographicExtent)) out.push("Geographic extent");
      return out;
    case "collection":
      // Survey type is optional (16 Oct 2026): Add Project stopped asking it, so a project created there is complete without it.
      // The methodology is checked as Add Project checks it (the designer, 25 Oct 2026).
      return missingMethodFieldsV2(withLegacyMethodologies(c));
    case "add-restriction":
      return out;
    default:
      return isSectionValid(id, s) ? [] : missingFields(id, s);
  }
}

// ── Card forms ──

interface FormProps {
  draft: ProjectState;
  update: (next: ProjectState) => void;
  showErrors: boolean;
}

function DetailsForm({ draft, update, showErrors }: FormProps) {
  return (
    <>
      <FormRow title="Status" required description="Where the project is in its life. Only Active and Completed projects appear in public search.">
        <Select aria-label="Status" items={STATUS_ITEMS} selectedKey={draft.status} onSelectionChange={(key) => key && update({ ...draft, status: key as ProjectStatus })}>
          {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
        </Select>
      </FormRow>
      <SectionFields id="basics" state={draft} onChange={(next) => update({ ...draft, ...next })} showErrors={showErrors} />
    </>
  );
}

function OwnerForm({ draft, update, showErrors }: FormProps) {
  const d = draft.details;
  // A project saved before owners were a list is opened as one (`asOwnersList`), so every project is edited with the same two sections Add Project has (the designer, 1 Dec 2026: the old Contacts form "is inconsistent
  // with what we have on the project creation form"): the form shows it as a list at once, and the draft becomes one, so the rules that check it are Add Project's. Cancelling saves nothing.
  const asList = !d.dataOwners;
  useEffect(() => {
    if (asList) update({ ...draft, details: toSavedDetails(asOwnersList(d)) });
    // Once, when the form opens on a project saved before the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Written back as creating a project writes the owners, so the Published by card and Project access read the change.
  const shown = asList ? { ...draft, details: toSavedDetails(asOwnersList(d)) } : draft;
  return <DataOwnersRow state={shown} onChange={(next) => update({ ...draft, details: toSavedDetails(next.details) })} showErrors={showErrors} />;
}

function ExtentForm({ draft, update, showErrors }: FormProps) {
  const c = draft.collection;
  return (
    <FormRow title="Geographic extent" required description="The area this project's data collection covers." error={showErrors && !isGeoExtentComplete(c.geographicExtent) ? "Define the geographic extent" : undefined}>
      <GeoExtentPicker value={c.geographicExtent} onChange={(geographicExtent) => update({ ...draft, collection: { ...c, geographicExtent } })} />
    </FormRow>
  );
}

function CollectionForm({ draft, update, showErrors }: FormProps) {
  const c = draft.collection;
  return (
    <>
      <TargetedTaxonRow state={draft} onChange={(next) => update({ ...draft, collection: next.collection })} />
      {/* Asked as Add Project asks it (the designer, 25 Oct 2026). The page reads the methodology as text, so a change to the
          list is written back as `methodDetails` and `limitationsAndBiases`, as creating a project does (toSavedForm). Focus areas and the permits and identifiers are not on this page any more (the designer, 19 Nov 2026): a permit number is on each dataset and is rolled up here. */}
      <MethodologyRow
        state={{ ...draft, collection: withLegacyMethodologies(c) }}
        onChange={(next) => {
          const { names, notes } = methodologySummary(next.collection);
          update({ ...draft, collection: { ...next.collection, methodDetails: names, limitationsAndBiases: notes } });
        }}
        showErrors={showErrors}
      />
    </>
  );
}

// What Add Project's Data distribution section asks, from its own parts so the two cannot drift (the designer, 8 Dec 2026: "update this against the current project form"): the kinds it offers
// (`shownRestrictionKinds`), each with its fields under its tick, then First Nations considerations. A kind the project already has stays ticked and locked here: it is edited and taken off from its
// own card. First Nations is left out where the project already has that restriction, for the same reason.
function AddRestrictionForm({ draft, update, showErrors }: FormProps) {
  const { project } = useEditStore();
  const r = draft.restrictions;
  const saved = new Set(project.restrictions.hasRestrictions ? project.restrictions.enabledTypes : []);
  const enabled = new Set(r.hasRestrictions ? r.enabledTypes : []);
  const patch = (next: Partial<typeof r>) => update({ ...draft, restrictions: { ...r, ...next } });
  return (
    <>
      <RestrictionKindsRow
        description="Tick each kind that applies."
        enabled={enabled}
        locked={saved}
        types={shownRestrictionKinds(enabled)}
        onToggle={(key, on) => {
          const enabledTypes = new Set(enabled);
          if (on) enabledTypes.add(key);
          else enabledTypes.delete(key);
          patch({ enabledTypes, hasRestrictions: enabledTypes.size > 0, ...(key === "other" && !on ? { otherRestrictions: "" } : {}), ...(key === "species" && !on ? { speciesCovered: null, speciesOfConcern: [] } : {}) });
        }}
        notice={
          <AlertFullWidth
            color="warning"
            title="Your project stays restricted until its sensitivities are set"
            description="We will get back to you within two weeks. You will be notified when the restrictions have been assessed."
            confirmLabel=""
            contained
            wrap
          />
        }
        below={(key) => (saved.has(key) ? null : <RestrictionKindDetails kind={key} r={r} onChange={patch} showErrors={showErrors} inlineEmbargo where="project-page" />)}
      />
      {!saved.has("cultural") && <FirstNationsRow state={draft} onChange={(next) => update({ ...draft, ...next })} showErrors={showErrors} />}
    </>
  );
}

/** What is still missing before restrictions can be added, as Add Project checks it, for what this card adds: the newly ticked kinds, and First Nations where its answer changed. */
function missingNewRestrictions(project: ProjectState, draft: ProjectState): string[] {
  const added = new Set([...draft.restrictions.enabledTypes].filter((k) => !(project.restrictions.hasRestrictions && project.restrictions.enabledTypes.has(k))));
  const firstNationsChanged = firstNationsOf(draft.restrictions) !== firstNationsOf(project.restrictions);
  return missingFields("restrictions", {
    ...draft,
    restrictions: { ...draft.restrictions, enabledTypes: added, hasRestrictions: added.size > 0 || !firstNationsChanged, firstNations: firstNationsChanged ? draft.restrictions.firstNations : "none" },
  });
}

/** The project as the add card saves it: First Nations "Restricted" is also the cultural restriction, as Add Project saves it. */
const withAddedRestrictions = (draft: ProjectState): ProjectState => ({ ...draft, restrictions: toSavedRestrictions(draft.restrictions) });

/** Editing a Species or Other restriction asks it as the add card and Add Project do: the kind, ticked, with its fields under it. */
function KindForm({ kind, draft, update, showErrors }: FormProps & { kind: "species" | "other" }) {
  const only = new Set([kind]);
  const patch = (next: Partial<ProjectState["restrictions"]>) => update({ ...draft, restrictions: { ...draft.restrictions, ...next } });
  return (
    <RestrictionKindsRow
      description="This restriction's details."
      enabled={only}
      locked={only}
      types={shownRestrictionKinds(only).filter((m) => m.key === kind)}
      onToggle={() => {}}
      below={() => <RestrictionKindDetails kind={kind} r={draft.restrictions} onChange={patch} showErrors={showErrors} where="project-page" />}
    />
  );
}

function CardForm({ id, ...props }: FormProps & { id: ProjectCardId }) {
  switch (id) {
    case "details":
      return <DetailsForm {...props} />;
    case "owner":
      return <OwnerForm {...props} />;
    case "extent":
      return <ExtentForm {...props} />;
    case "collection":
      return <CollectionForm {...props} />;
    case "add-restriction":
      return <AddRestrictionForm {...props} />;
    case "other":
      return <KindForm kind="other" {...props} />;
    case "species":
      // A project saved with the older species rules (each species with the details it restricts) keeps their editor, so none of it is hidden.
      return props.draft.restrictions.species.length === 0 ? <KindForm kind="species" {...props} /> : <SectionFields id="species" state={props.draft} onChange={(next) => props.update({ ...props.draft, ...next })} showErrors={props.showErrors} />;
    default:
      // A kind of restriction. Its fields are form rows now (label left, field right), like this page's other cards, so they take the card's width
      // as those do: the 720px wrapper that held the old flat stack squeezed each row's field into about 460px (the species table lost its actions).
      return <SectionFields id={id} state={props.draft} onChange={(next) => props.update({ ...props.draft, ...next })} showErrors={props.showErrors} />;
  }
}

function CardDrawer({ id, onClose, onOpenNext }: { id: ProjectCardId; onClose: () => void; onOpenNext: (next: ProjectCardId) => void }) {
  const { project, saveProject, meta } = useEditStore();
  const [draft, setDraft] = useState<ProjectState>(project);
  const [dirty, setDirty] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const missing = id === "add-restriction" ? missingNewRestrictions(project, draft) : cardMissing(id, draft);
  const title = CARD_TITLES[id];

  const update = (next: ProjectState) => {
    setDraft(next);
    setDirty(true);
  };
  // The Pre-fill sample content switch (Prototype tools): the card's answers, down the fullest branch. Off puts the project's own values back.
  const sampleKey = useSampleContent({
    value: draft,
    onChange: (next) => {
      setDraft(next);
      setDirty(next !== project);
    },
    sample: () => sampleProjectCard(id, draft),
  });
  const save = () => {
    if (missing.length > 0) {
      setAttempted(true);
      return;
    }
    saveProject(id === "add-restriction" ? withAddedRestrictions(draft) : draft);
    toast.success(`${title} saved`, { description: "Changes are kept for this session only. This preview has no backend." });
    // A restriction added just now has no details yet: go straight to its own card.
    const added = RESTRICTION_TYPE_META.map((m) => m.key).filter((k) => draft.restrictions.enabledTypes.has(k) && !project.restrictions.enabledTypes.has(k) && !isSectionValid(k, draft));
    onClose();
    if (added.length > 0) onOpenNext(added[0]);
    else flashSavedCard(`card-${id}`);
  };

  return (
    <EditDrawer isOpen title={`Edit ${title}`} context={`Project ${meta.code} - ${project.details.shortTitle}`} isDirty={dirty} onClose={onClose}>
      {(requestClose): ReactNode => (
        <FormPage
          eyebrow={`Edit ${CARD_GROUP[id].toLowerCase()}`}
          title={title}
          onCancel={requestClose}
          problems={attempted && missing.length > 0 ? { items: missing } : undefined}
          primaryLabel={id === "add-restriction" ? "Add restrictions" : "Save changes"}
          onPrimary={save}
        >
          <CardForm key={sampleKey} id={id} draft={draft} update={update} showErrors={attempted} />
        </FormPage>
      )}
    </EditDrawer>
  );
}

/** Opens the drawer for one card of the Overview tab; `null` closes it. */
export function ProjectCardDrawer({ card, onChange }: { card: ProjectCardId | null; onChange: (next: ProjectCardId | null) => void }) {
  if (!card) return null;
  // Keyed so each card starts from the current saved project, never a stale draft.
  return <CardDrawer key={card} id={card} onClose={() => onChange(null)} onOpenNext={(next) => onChange(next)} />;
}

/**
 * Version 3: the same card form, edited inline in the card itself instead of the drawer. The fields,
 * rules and "Details missing" alert are exactly the drawer's; Cancel and Save changes sit at the foot of
 * the card being edited, pinned to the bottom of the window while the card runs past it. Cancel asks
 * before discarding changes.
 *
 * Designer override of CONTRACTS 4.1, logged in CONTEXT.md: an edit form that does not render
 * FormPage, because the designer asked for inline editing on the project's own cards (as on records).
 * Designer override of CONTRACTS 4.8 item 4 (30 Oct 2026): Cancel and Save changes are in each editing card,
 * not in a page footer a person has to look for ("easy to miss, bad UX").
 */
export function InlineCardEditor({
  id,
  alsoIds = [],
  title: titleOverride,
  focusLabel,
  footer,
  onClose,
  onOpenNext,
}: {
  id: ProjectCardId;
  /** Other cards edited in the same form, one draft and one Cancel and Save changes: a whole section at once (the designer, 30 Nov 2026: "why not let the user edit the whole section").
   *  Each is checked, sampled and flashed as its own card. */
  alsoIds?: ProjectCardId[];
  /** What the toast calls what was saved, where it is more than one card. */
  title?: string;
  /** The field whose edit icon was pressed: scrolled to and focused. */
  focusLabel?: string;
  /** Where Cancel and Save go: the foot of the card being edited. */
  footer: HTMLElement | null;
  onClose: () => void;
  onOpenNext: (next: ProjectCardId) => void;
}) {
  const { project, saveProject } = useEditStore();
  const [draft, setDraft] = useState<ProjectState>(project);
  const [dirty, setDirty] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ids = [id, ...alsoIds];
  const missing = [...new Set(ids.flatMap((i) => (i === "add-restriction" ? missingNewRestrictions(project, draft) : cardMissing(i, draft))))];
  const title = titleOverride ?? CARD_TITLES[id];
  const rootRef = useRef<HTMLDivElement>(null);

  // Open at the field whose edit icon was pressed: the row whose title matches its label (or holds
  // it, for a contact's name), scrolled into view with its first input focused.
  useEffect(() => {
    const t = setTimeout(() => {
      const root = rootRef.current;
      if (!root) return;
      const want = focusLabel?.trim().toLowerCase();
      const titles = [...root.querySelectorAll<HTMLElement>("p, label, span")];
      const hit = want ? titles.find((el) => el.textContent?.replace("*", "").trim().toLowerCase() === want) : undefined;
      // A contact is found by its name: the whole name, or the first name in a split first / last field.
      const values = [...root.querySelectorAll<HTMLInputElement>("input")];
      const first = want?.split(/\s+/)[0];
      const byValue = want && !hit ? (values.find((i) => i.value.trim().toLowerCase() === want) ?? values.find((i) => i.value.trim().toLowerCase() === first)) : undefined;
      // The first field after the matching label (a row can hold more than one field).
      const inputs = [...root.querySelectorAll<HTMLElement>("input:not([type=hidden]):not([type=checkbox]), textarea, button[aria-haspopup]")];
      const after = hit ? inputs.find((i) => hit.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING) : undefined;
      const target = byValue ?? after;
      (target ?? root).scrollIntoView({ block: "center" });
      target?.focus({ preventScroll: true });
    }, 80);
    return () => clearTimeout(t);
  }, [focusLabel]);

  const update = (next: ProjectState) => {
    setDraft(next);
    setDirty(true);
  };
  // The Pre-fill sample content switch (Prototype tools), as in the drawer: the card's answers, and the project's own values back when it is off.
  const sampleKey = useSampleContent({
    value: draft,
    onChange: (next) => {
      setDraft(next);
      setDirty(next !== project);
    },
    sample: () => ids.reduce((acc, i) => sampleProjectCard(i, acc), draft),
  });
  const save = () => {
    if (missing.length > 0) {
      setAttempted(true);
      rootRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    saveProject(id === "add-restriction" ? withAddedRestrictions(draft) : draft);
    toast.success(`${title} saved`, { description: "Changes are kept for this session only. This preview has no backend." });
    const added = RESTRICTION_TYPE_META.map((m) => m.key).filter((k) => draft.restrictions.enabledTypes.has(k) && !project.restrictions.enabledTypes.has(k) && !isSectionValid(k, draft));
    onClose();
    if (added.length > 0) onOpenNext(added[0]);
    else ids.forEach((i) => flashSavedCard(`card-${i}`));
  };

  // The card's own corner is 12px with a 1px border, so the bar's is 11px (concentric, CONTRACTS 2.13).
  const bar = (
    <div className="flex items-center justify-end gap-3 rounded-b-[calc(var(--radius-xl)-1px)] border-t border-secondary bg-primary px-5 py-4">
      {dirty && <p className="mr-auto text-sm text-tertiary">Unsaved changes</p>}
      <Button iconLeading={XClose} color="secondary" onClick={() => (dirty ? setConfirm(true) : onClose())}>
        Cancel
      </Button>
      <Button iconLeading={Save01} color="primary" onClick={save}>
        {id === "add-restriction" ? "Add restrictions" : "Save changes"}
      </Button>
    </div>
  );

  return (
    <div ref={rootRef} className="flex scroll-mt-4 flex-col gap-4">
      {attempted && missing.length > 0 && (
        <div role="alert">
          <AlertFullWidth contained tintedBackground wrap color="error" className="max-w-none rounded-lg border border-error-300 bg-error-50" title="Details missing" description={`Complete these to save: ${missing.join(", ")}.`} confirmLabel="OK" />
        </div>
      )}
      {ids.map((i) => (
        <div key={`${sampleKey}-${i}`} className="border-t border-secondary pt-6 first:border-t-0 first:pt-0">
          <CardForm id={i} draft={draft} update={update} showErrors={attempted} />
        </div>
      ))}
      {footer && createPortal(bar, footer)}
      <DestructiveModal confirmIcon={Trash01} cancelIcon={ArrowLeft}
        isOpen={confirm}
        onOpenChange={setConfirm}
        title="Discard your changes?"
        description="You have changes that haven't been saved. Leaving now will lose them."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirm(false);
          onClose();
        }}
      />
    </div>
  );
}
