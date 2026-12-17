"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Plus, Trash01 } from "@untitledui/icons";
import { Badge, CountBadge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { HintText } from "@/components/base/input/hint-text";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { MultiSelect } from "@/components/base/select/multi-select";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { InputDatePicker } from "@/components/custom/date-picker/input-date-picker";
import { FormRow } from "@/app/pages/_shared/form-row";
import { NESTED_FIELDS } from "@/app/pages/_shared/nested-fields";
import { BentoCard } from "@/app/pages/_shared/bento-card";
import { ANALYSIS_REPORTING_OPTIONS, COLLECTION_METHOD_OPTIONS, COLLECTION_METHOD_OPTIONS_V2, REGISTRATION_SPECIES, ROLE_IN_PROJECT_OPTIONS, ROLE_OF_WORK_OPTIONS } from "../data";
import { GeoExtentMapFirst } from "@/app/pages/_shared/geo-extent/geo-extent-map-first";
import { ProjectAccessSelect } from "../project-access";
import { BCM_METHODOLOGY, OTHER_METHODOLOGY, useMethodologyOptions } from "../methodology-fields";
import { ManagerCard } from "../step-1-project-details";
import { OFFERED_RESTRICTION_TYPES, RESTRICTION_TYPE_META, RestrictionTypeFields } from "../step-3-privacy-restrictions";
import { SpeciesOfConcern, StatewideRestrictedSpeciesDialog } from "../species-restriction";
import { firstNationsOptions } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { emptyContact, emptyDataOwner, firstNationsOf, type FirstNationsChoice, emptyProjectContact, officersOf, ownersOf, type DataOwner, emptyProjectManager, type CollectionMethod, type DataCollectionState, type MethodologyChoice, type ProjectContact, type ProjectDetailsState, type ProjectManager, type RestrictionsState } from "../types";
import { branchesFor, PARTNER_ORGANISATIONS } from "../organisations";
import { nextOfficerId, PROJECT_NAME_MAX, withOwners, type FormState, type FormVersion, type SectionId } from "./sections";

// One component per section of the second Add Project layout. Every field is a real DEW component
// (`Input`, `TextArea`, `Select`, `MultiSelect`, `RadioGroup`, `Checkbox`, `Accordion`); the one
// custom piece, the calendar date picker, is the same one the first layout uses, since DEW has no
// calendar picker yet. Required fields show an
// inline message only after the person tries to move on (`showErrors`), never while they are still
// typing their first answer.

export interface SectionProps {
  state: FormState;
  onChange: (next: FormState) => void;
  /** True once Continue/Create was pressed on this section with something missing. */
  showErrors: boolean;
  /** Option 2's version (see `FormVersion` in sections.ts). Defaults to 1, which the project page's edit form also uses. */
  version?: FormVersion;
}

const SPECIES_ITEMS = REGISTRATION_SPECIES.map((s) => ({ id: s.id, label: `${s.commonName} (${s.species})` }));
const REQUIRED = "This field is required";

/** A typed organisation that nothing on the list matches, or "Other" chosen: carry on, an admin approves it (the designer, 30 Nov 2026). Shown where the name is asked, once. A warning, yellow, not a blocker (the designer, 1 Dec 2026); the form's other notices are the primary colour. */
function UnlistedOrganisationNotice() {
  return <AlertFullWidth color="warning" title="Your organisation isn't on our usual list." description="Carry on with the form. An admin will review it and approve your organisation." confirmLabel="" contained wrap />;
}

/** True when the typed name is something, and no listed organisation contains it (so nothing is left to choose from). */
const isUnlisted = (name: string) => name.trim() !== "" && !PARTNER_ORGANISATIONS.some((o) => o.toLowerCase().includes(name.trim().toLowerCase()));

function useSectionPatches(state: FormState, onChange: (next: FormState) => void) {
  return {
    patchDetails: (p: Partial<ProjectDetailsState>) => onChange({ ...state, details: { ...state.details, ...p } }),
    patchCollection: (p: Partial<DataCollectionState>) => onChange({ ...state, collection: { ...state.collection, ...p } }),
    patchRestrictions: (p: Partial<RestrictionsState>) => onChange({ ...state, restrictions: { ...state.restrictions, ...p } }),
  };
}

// ── Step 1 ──

function BasicsSection({ state, onChange, showErrors, version = 1 }: SectionProps) {
  const { patchDetails } = useSectionPatches(state, onChange);
  const d = state.details;
  const [showFullTitle, setShowFullTitle] = useState(!d.sameAsShortTitle);
  const nameMissing = showErrors && !d.shortTitle.trim();
  const fullTitle = (
    <>
      <Checkbox
        size="sm"
        label="The full official title is different"
        isSelected={showFullTitle}
        onChange={(v) => {
          setShowFullTitle(v);
          patchDetails({ sameAsShortTitle: !v, fullTitle: v ? d.fullTitle : "" });
        }}
      />
      {showFullTitle && (
        <Input label="Full title" placeholder="The project's complete or official name" value={d.fullTitle} onChange={(v) => patchDetails({ fullTitle: v })} />
      )}
    </>
  );

  return (
    <>
      {version === 2 ? (
        // Version 2: the name is a short title with a hard limit (PROJECT_NAME_MAX), and a live count says so while it is typed.
        // A longer official name goes in Full title, which is what makes the limit easy to live with.
        <FormRow title="Project name" required description={`A short title, shown on project cards, lists and search. Up to ${PROJECT_NAME_MAX} characters.`}>
          <Input
            aria-label="Project name"
            isRequired
            maxLength={PROJECT_NAME_MAX}
            className="[&>[slot=description]]:self-stretch [&>[slot=errorMessage]]:self-stretch"
            placeholder="Coorong Wetlands Bird Monitoring"
            value={d.shortTitle}
            onChange={(v) => patchDetails({ shortTitle: v })}
            isInvalid={nameMissing}
            hint={
              <span className="flex w-full justify-between gap-4">
                <span>{nameMissing ? "Enter a project name" : d.shortTitle.length >= PROJECT_NAME_MAX ? "That is the limit. Put the full name in Full title." : "Keep it short. Add the full official title below if it is longer."}</span>
                <span className="shrink-0 tabular-nums">
                  {d.shortTitle.length}/{PROJECT_NAME_MAX} characters
                </span>
              </span>
            }
          />
          {fullTitle}
        </FormRow>
      ) : (
        <FormRow title="Project name" required description="A short, user-facing name people see first.">
          <Input
            aria-label="Project name"
            isRequired
            placeholder="Biodiversity Monitoring of the Coorong Wetlands 2025"
            value={d.shortTitle}
            onChange={(v) => patchDetails({ shortTitle: v })}
            isInvalid={nameMissing}
            hint={nameMissing ? "Enter a project name" : undefined}
          />
          {fullTitle}
        </FormRow>
      )}
      <FormRow title="Abstract" required description="Include background, aims and objectives.">
        <TextArea
          aria-label="Abstract"
          isRequired
          rows={6}
          placeholder="Please include background, aims and objectives."
          value={d.abstract}
          onChange={(v) => patchDetails({ abstract: v })}
          isInvalid={showErrors && !d.abstract.trim()}
          hint={showErrors && !d.abstract.trim() ? "Enter an abstract" : undefined}
        />
      </FormRow>
      <FormRow title="Project dates" required description="Leave the end date blank while the project is ongoing.">
        <div className="grid gap-4 sm:grid-cols-2">
          <InputDatePicker
            label="Start date"
            isRequired
            value={d.startDate}
            onChange={(v) => patchDetails({ startDate: v })}
            isInvalid={showErrors && !d.startDate}
            hint={showErrors && !d.startDate ? "Choose a start date" : undefined}
          />
          <InputDatePicker label="End date" value={d.endDate} onChange={(v) => patchDetails({ endDate: v })} minValue={d.startDate ?? undefined} />
        </div>
      </FormRow>
    </>
  );
}

// Your role: one value (`roleOfWork`), asked once. An organisation owner is asked it in Step 2's Method and details; an individual
// owner is the person, so it is asked in the Data owner section (the designer, 6 Oct 2026).
function RoleRow({ state, onChange, showErrors }: SectionProps) {
  const { patchDetails } = useSectionPatches(state, onChange);
  const d = state.details;
  const roleMissing = showErrors && (!d.roleOfWork || (d.roleOfWork === "other" && !d.roleOfWorkOther.trim()));

  return (
    <FormRow title="Your role" required description="Helps us understand who is contributing to BioData SA.">
      <Select
        aria-label="Your role or type of work"
        isRequired
        placeholder="Select role or type of work"
        items={ROLE_OF_WORK_OPTIONS}
        selectedKey={d.roleOfWork}
        onSelectionChange={(key) => patchDetails({ roleOfWork: key as string, roleOfWorkOther: key === "other" ? d.roleOfWorkOther : "" })}
        isInvalid={showErrors && !d.roleOfWork}
        hint={showErrors && !d.roleOfWork ? "Select your role" : undefined}
      >
        {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
      </Select>
      {d.roleOfWork === "other" && (
        <Input
          label="Please specify"
          isRequired
          placeholder="Describe your role or type of work"
          value={d.roleOfWorkOther}
          onChange={(v) => patchDetails({ roleOfWorkOther: v })}
          isInvalid={roleMissing && !d.roleOfWorkOther.trim()}
          hint={roleMissing && !d.roleOfWorkOther.trim() ? REQUIRED : undefined}
        />
      )}
    </FormRow>
  );
}

function OwnerSection(props: SectionProps) {
  if (props.version === 2)
    return (
      <>
        <DataOwnersRow {...props} />
      </>
    );
  return (
    <>
      <OwnerRows {...props} />
      {props.state.details.dataOwnerType === "individual" ? <RoleRow {...props} /> : <TeamRows {...props} />}
    </>
  );
}

// The data owner and its organisation name. Both versions ask it. The logo upload was taken out (the designer, 25 Oct 2026).
function DataOwnerRow({ state, onChange, showErrors }: SectionProps) {
  const { patchDetails } = useSectionPatches(state, onChange);
  const d = state.details;
  const missing = (v: string) => showErrors && !v.trim();

  return (
    <FormRow title="Data owner" required description="The organisation or person responsible for this project's data.">
      <RadioGroup
        aria-label="Data owner type"
        orientation="horizontal"
        className="gap-6"
        value={d.dataOwnerType}
        onChange={(v) => patchDetails({ dataOwnerType: v as ProjectDetailsState["dataOwnerType"] })}
      >
        <RadioButton value="organisation" label="Organisation / Institution" />
        <RadioButton value="individual" label="Unaffiliated individual" />
      </RadioGroup>
      {d.dataOwnerType === "organisation" && (
        <Input
          label="Organisation / Institution name"
          isRequired
          placeholder="Department for Housing and Urban Development"
          value={d.dataOwnerOrgName}
          onChange={(v) => patchDetails({ dataOwnerOrgName: v })}
          isInvalid={missing(d.dataOwnerOrgName)}
          hint={missing(d.dataOwnerOrgName) ? "Enter the organisation name" : undefined}
        />
      )}
    </FormRow>
  );
}

function OwnerRows(props: SectionProps) {
  const { state, onChange, showErrors } = props;
  const { patchDetails } = useSectionPatches(state, onChange);
  const d = state.details;
  const contact = d.dataOwnerContacts[0];
  const updateContact = (id: number, p: Partial<typeof contact>) => patchDetails({ dataOwnerContacts: d.dataOwnerContacts.map((c) => (c.id === id ? { ...c, ...p } : c)) });
  const addContact = () => patchDetails({ dataOwnerContacts: [...d.dataOwnerContacts, emptyContact(Math.max(0, ...d.dataOwnerContacts.map((c) => c.id)) + 1)] });
  const missing = (v: string) => showErrors && !v.trim();

  return (
    <>
      <DataOwnerRow {...props} />
      <FormRow title="Primary contact" required description="Who people should contact about this data.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" isRequired placeholder="Olivia" value={contact.firstName} onChange={(v) => updateContact(contact.id, { firstName: v })} isInvalid={missing(contact.firstName)} hint={missing(contact.firstName) ? REQUIRED : undefined} />
          <Input label="Last name" isRequired placeholder="Wyatt" value={contact.lastName} onChange={(v) => updateContact(contact.id, { lastName: v })} isInvalid={missing(contact.lastName)} hint={missing(contact.lastName) ? REQUIRED : undefined} />
        </div>
        <Input label="Email" type="email" isRequired placeholder="olivia.wyatt@example.com" value={contact.email} onChange={(v) => updateContact(contact.id, { email: v })} isInvalid={missing(contact.email)} hint={missing(contact.email) ? REQUIRED : undefined} />
        <Input label="Phone number" placeholder="08 5550 0123" value={contact.phone} onChange={(v) => updateContact(contact.id, { phone: v })} />
        {d.dataOwnerContacts.slice(1).map((c, i) => (
          <div key={c.id} className="flex flex-col gap-4 border-t border-secondary pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-primary">Contact {i + 2}</p>
              <ButtonUtility color="tertiary" size="xs" icon={Trash01} tooltip="Remove contact" aria-label={`Remove contact ${i + 2}`} onClick={() => patchDetails({ dataOwnerContacts: d.dataOwnerContacts.filter((x) => x.id !== c.id) })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" placeholder="Phoenix" value={c.firstName} onChange={(v) => updateContact(c.id, { firstName: v })} />
              <Input label="Last name" placeholder="Baker" value={c.lastName} onChange={(v) => updateContact(c.id, { lastName: v })} />
              <Input label="Email" type="email" placeholder="phoenix.baker@example.com" value={c.email} onChange={(v) => updateContact(c.id, { email: v })} />
              <Input label="Phone number" placeholder="08 5550 0123" value={c.phone} onChange={(v) => updateContact(c.id, { phone: v })} />
              <Input label="Organisation" placeholder="Their team or organisation" value={c.organisation ?? ""} onChange={(v) => updateContact(c.id, { organisation: v })} className="sm:col-span-2" />
            </div>
          </div>
        ))}
        <Button color="link-color" size="sm" iconLeading={Plus} className="w-max" onClick={addContact}>
          Add another contact
        </Button>
      </FormRow>
    </>
  );
}

// Version 2's data owners and, in a section of their own below, their project officers. The designer, 30 Nov 2026: "Data owners and Project officers
// can be separate sections stacked one below the other", so several organisations can be added, "Add another data owner" sits under the
// organisation / institution name, the name is a combo box (search and list), a Branch dropdown (optional) sits beside it, and each officer has an
// "Organisation / Institution" dropdown of the owners entered above, with Other for one that is not an owner (a field then asks for its name).
// Earlier (the designer, 9 Oct 2026: the separate Primary contact and Project managers blocks became one list, each person with a role in the project,
// one the primary contact; 16 Oct 2026: Project Manager is a role, not a tick; 16 Nov 2026: several owners, each with its officers). The primary
// contact is now the project's: one tick across every officer (the tick only works with two or more; one officer is the primary contact). Nobody has to
// be a Project Manager: there is no prerequisite to be a data owner (the designer, 17 Nov 2026). The role belongs to the officer (CONTRACTS 4.7).
// `showAccess` adds what each officer can do on the project; only `/proto/project-access` turns it on, since Project access was archived (16 Nov 2026:
// not a tranche 1 feature, not in the approved wireframes or the BRD). Also the project page's Published by editor.
export function DataOwnersRow({ state, onChange, showErrors, showAccess = false }: SectionProps & { showAccess?: boolean }) {
  const { patchDetails } = useSectionPatches(state, onChange);
  const owners = ownersOf(state.details);
  const officers = officersOf(state.details);
  const set = (nextOwners: DataOwner[], nextOfficers: ProjectContact[] = officers) => patchDetails(withOwners(nextOwners, nextOfficers));
  const updateOwner = (id: number, p: Partial<DataOwner>) => set(owners.map((o) => (o.id === id ? { ...o, ...p } : o)));
  // A new officer starts in the first organisation entered: the dropdown defaults to what the section above holds.
  const defaultOwner = owners.find((o) => o.type === "organisation") ?? owners[0];
  const addOwner = () => set([...owners, emptyDataOwner(Math.max(0, ...owners.map((o) => o.id)) + 1)]);
  const removeOwner = (owner: DataOwner) =>
    // An officer in the removed owner keeps their organisation, as a typed name under Other, so nobody is moved to another organisation.
    set(
      owners.filter((o) => o.id !== owner.id),
      officers.map((p) => (p.orgOwnerId === owner.id ? { ...p, orgOwnerId: null, organisation: owner.type === "organisation" ? owner.orgName.trim() : "" } : p)),
    );
  const setOfficers = (next: ProjectContact[]) => set(owners, next);
  const removeOfficer = (id: number) => {
    const removingPrimary = officers.find((m) => m.id === id)?.isPrimary;
    const rest = officers.filter((m) => m.id !== id);
    // The one officer left is the primary contact, whatever was ticked before.
    setOfficers(removingPrimary || rest.length === 1 ? rest.map((m, i) => ({ ...m, isPrimary: i === 0 })) : rest);
  };
  const addOfficer = () => setOfficers([...officers, { ...emptyProjectContact(nextOfficerId(officers)), orgOwnerId: defaultOwner?.id ?? null }]);
  const many = owners.length > 1;

  return (
    <>
      <FormRow
        title={many ? "Data owners" : "Data owner"}
        required
        description="A data owner can be an organisation or an individual. Enter the details that match your circumstances."
      >
        {owners.map((owner, oi) => {
          const title = many ? `Data owner ${oi + 1}` : "Data owner";
          // One owner is asked what it is; with several, each card is told apart by its number.
          const heading = many ? title : "Is the data owner for this project an organisation or individual?";
          const isLast = oi === owners.length - 1;
          return (
            <BentoCard key={owner.id} className="gap-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-primary">{heading}</p>
                {many && <Button color="secondary" size="sm" iconLeading={Trash01} aria-label={`Remove ${title.toLowerCase()}`} onClick={() => removeOwner(owner)} />}
              </div>
              <RadioGroup
                aria-label={`${title} type`}
                orientation="horizontal"
                className="gap-6"
                value={owner.type}
                onChange={(v) => updateOwner(owner.id, { type: v as DataOwner["type"] })}
              >
                <RadioButton value="organisation" label="Organisation / Institution" />
                <RadioButton value="individual" label="Unaffiliated individual" />
              </RadioGroup>
              {owner.type === "organisation" ? (
                <OrganisationFields owner={owner} showErrors={showErrors} onChange={(p) => updateOwner(owner.id, p)} />
              ) : (
                <p className="text-sm text-tertiary">You will need to provide the contact details for this individual as the primary contact under the Project Officers section below</p>
              )}
              {isLast && (
                <Button color="link-color" size="sm" iconLeading={Plus} className="w-max" onClick={addOwner}>
                  Add another data owner
                </Button>
              )}
            </BentoCard>
          );
        })}
      </FormRow>

      <FormRow title="Project officers" required description="Who should we talk to about this project's data? We'll only get in touch if we need to know more.">
        {/* Who can see the contacts, said above them (the designer, 1 Dec 2026: an alert callout above Project officers, human, friendly and inviting, on one line like the other alerts). It matches the page's note, "Only visible to you and admins". */}
        <AlertFullWidth color="brand" title="Your details stay between us." description="Only you, your project officers and BioDataSA admin can see them" confirmLabel="" contained inline />
        <BentoCard className="gap-0">
          <div className="flex flex-col">
            {officers.map((person, i) => (
              <OfficerFields
                key={person.id}
                person={person}
                title={officers.length > 1 ? `Project officer ${i + 1}` : "Project officer"}
                owners={owners}
                showErrors={showErrors}
                showAccess={showAccess}
                canRemove={officers.length > 1}
                canChoosePrimary={officers.length > 1}
                onChange={(p) => setOfficers(officers.map((m) => (m.id === person.id ? { ...m, ...p } : m)))}
                onRemove={() => removeOfficer(person.id)}
                onSetPrimary={() => setOfficers(officers.map((m) => ({ ...m, isPrimary: m.id === person.id })))}
              />
            ))}
            <div className="flex flex-col items-start gap-3 pt-5">
              <Button color="link-color" size="sm" iconLeading={Plus} onClick={addOfficer}>
                Add project officer
              </Button>
            </div>
          </div>
        </BentoCard>
      </FormRow>
    </>
  );
}

/** The organisation's name, a combo box (search the list, or type one that is not on it), and its optional Branch beside it. */
function OrganisationFields({ owner, showErrors, onChange }: { owner: DataOwner; showErrors: boolean; onChange: (p: Partial<DataOwner>) => void }) {
  const missing = showErrors && !owner.orgName.trim();
  const query = owner.orgName.trim().toLowerCase();
  // Typing narrows the list; a name already chosen shows the whole list again when the field is opened.
  const listed = PARTNER_ORGANISATIONS.includes(owner.orgName) ? PARTNER_ORGANISATIONS : PARTNER_ORGANISATIONS.filter((o) => o.toLowerCase().includes(query));
  const branches = branchesFor(owner.orgName);
  const NO_BRANCH = "none";
  return (
    <>
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
      <Select.ComboBox
        label="Organisation / Institution name"
        isRequired
        placeholder="Search, or type a name"
        allowsCustomValue
        validationBehavior="aria"
        items={listed.map((name) => ({ id: name, label: name }))}
        inputValue={owner.orgName}
        onInputChange={(v) => onChange({ orgName: v, branch: branchesFor(v).includes(owner.branch ?? "") ? owner.branch : "" })}
        onSelectionChange={(k) => k != null && onChange({ orgName: String(k), branch: branchesFor(String(k)).includes(owner.branch ?? "") ? owner.branch : "" })}
        isInvalid={missing}
        hint={missing ? "Enter the organisation name" : undefined}
      >
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
      </Select.ComboBox>
      <Select
        label="Branch"
        placeholder={branches.length ? "Select a branch" : "None listed"}
        isDisabled={branches.length === 0}
        items={[{ id: NO_BRANCH, label: "No branch" }, ...branches.map((b) => ({ id: b, label: b }))]}
        selectedKey={owner.branch ? owner.branch : null}
        onSelectionChange={(k) => onChange({ branch: k === NO_BRANCH ? "" : String(k) })}
      >
        {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
      </Select>
    </div>
    {/* Nothing on the list matches what was typed: say so once, here, where the name is asked. */}
    {isUnlisted(owner.orgName) && <UnlistedOrganisationNotice />}
    </>
  );
}

function OfficerFields({
  person,
  title,
  showErrors,
  owners,
  showAccess,
  canRemove,
  canChoosePrimary,
  onChange,
  onRemove,
  onSetPrimary,
}: {
  person: ProjectContact;
  title: string;
  /** The data owners entered above: what the Organisation / Institution dropdown offers. */
  owners: DataOwner[];
  showErrors: boolean;
  showAccess: boolean;
  canRemove: boolean;
  /** False with only one officer, who is the primary contact. */
  canChoosePrimary: boolean;
  onChange: (p: Partial<ProjectContact>) => void;
  onRemove: () => void;
  onSetPrimary: () => void;
}) {
  const missing = (v: string) => showErrors && !v.trim();
  const roleMissing = showErrors && !person.role;
  const otherMissing = showErrors && person.role === "other" && !person.roleOther.trim();
  // The dropdown: each data owner as it is named above, then Other. An owner not yet named is told apart by its number.
  const orgItems = [
    ...owners.map((o, i) => ({
      id: String(o.id),
      label: o.type === "organisation" ? o.orgName.trim() || `Organisation ${i + 1}, name not entered yet` : `Unaffiliated individual${owners.length > 1 ? ` ${i + 1}` : ""}`,
    })),
    { id: "other", label: "Other" },
  ];
  const orgKey = person.orgOwnerId === null ? "other" : String(person.orgOwnerId ?? owners[0]?.id ?? "other");
  const orgOtherMissing = showErrors && person.orgOwnerId === null && !person.organisation.trim();

  return (
    <div className="flex flex-col gap-4 border-b border-secondary py-5 first:pt-0">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-secondary">{title}</p>
        <div className="flex items-center gap-4">
          <Checkbox size="sm" label="Primary contact" isSelected={person.isPrimary} isDisabled={!canChoosePrimary} onChange={(on) => (on ? onSetPrimary() : onChange({ isPrimary: false }))} />
          {canRemove && <ButtonUtility color="tertiary" size="xs" icon={Trash01} tooltip={`Remove ${title.toLowerCase()}`} aria-label={`Remove ${title.toLowerCase()}`} onClick={onRemove} />}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" isRequired placeholder="Olivia" value={person.firstName} onChange={(v) => onChange({ firstName: v })} isInvalid={missing(person.firstName)} hint={missing(person.firstName) ? REQUIRED : undefined} />
        <Input label="Last name" isRequired placeholder="Wyatt" value={person.lastName} onChange={(v) => onChange({ lastName: v })} isInvalid={missing(person.lastName)} hint={missing(person.lastName) ? REQUIRED : undefined} />
        <Input label="Email" type="email" isRequired placeholder="olivia.wyatt@example.com" value={person.email} onChange={(v) => onChange({ email: v })} isInvalid={missing(person.email)} hint={missing(person.email) ? REQUIRED : undefined} />
        <Input label="Phone number" placeholder="08 5550 0123" value={person.phone} onChange={(v) => onChange({ phone: v })} />
        {/* Role and access side by side: what the officer does, and what that lets them do. */}
        <Select
          label="Role in project"
          isRequired
          placeholder="Select a role"
          // A role the form no longer offers (Research, Management, Student) stays in the list while the person holds it, so it shows and is not asked for again.
          items={ROLE_IN_PROJECT_OPTIONS.some((o) => o.id === person.role) || !person.role ? ROLE_IN_PROJECT_OPTIONS : [...ROLE_IN_PROJECT_OPTIONS, ...ROLE_OF_WORK_OPTIONS.filter((o) => o.id === person.role)]}
          selectedKey={person.role}
          onSelectionChange={(key) => onChange({ role: key as string, roleOther: key === "other" ? person.roleOther : "" })}
          isInvalid={roleMissing}
          hint={roleMissing ? "Select a role" : undefined}
        >
          {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
        </Select>
        <Select
          label="Organisation / Institution"
          isRequired
          placeholder="Select an organisation"
          items={orgItems}
          selectedKey={orgKey}
          onSelectionChange={(key) => onChange(key === "other" ? { orgOwnerId: null, organisation: person.orgOwnerId === null ? person.organisation : "" } : { orgOwnerId: Number(key) })}
        >
          {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
        </Select>
        {showAccess && <ProjectAccessSelect person={person} onChange={(access) => onChange({ access })} />}
        {person.orgOwnerId === null && (
          <Input
            label="Organisation / Institution name"
            isRequired
            placeholder="Birds SA"
            value={person.organisation}
            onChange={(v) => onChange({ organisation: v })}
            isInvalid={orgOtherMissing}
            hint={orgOtherMissing ? "Enter the organisation name" : undefined}
          />
        )}
        {person.orgOwnerId === null && (
          <div className="sm:col-span-2">
            <UnlistedOrganisationNotice />
          </div>
        )}
        {person.role === "other" && (
          <Input label="Please specify" isRequired placeholder="Describe their role in the project" value={person.roleOther} onChange={(v) => onChange({ roleOther: v })} isInvalid={otherMissing} hint={otherMissing ? REQUIRED : undefined} className="sm:col-span-2" />
        )}
      </div>
    </div>
  );
}

// The project managers. They were part of a "Project team" section with your role; the section went into the
// Data owner section (the designer, 2 Oct 2026), and your role moved on to Step 2's Method and details
// (the designer, 6 Oct 2026), so this is rendered by the Data owner section.
function TeamRows({ state, onChange, showErrors }: SectionProps) {
  const { patchDetails } = useSectionPatches(state, onChange);
  const d = state.details;
  const updateManager = (id: number, p: Partial<ProjectManager>) => patchDetails({ projectManagers: d.projectManagers.map((m) => (m.id === id ? { ...m, ...p } : m)) });
  const removeManager = (id: number) => {
    const removingPrimary = d.projectManagers.find((m) => m.id === id)?.isPrimary;
    const remaining = d.projectManagers.filter((m) => m.id !== id);
    patchDetails({ projectManagers: removingPrimary && remaining.length ? remaining.map((m, i) => (i === 0 ? { ...m, isPrimary: true } : m)) : remaining });
  };
  const managersMissing = showErrors && !d.projectManagers.some((m) => m.firstName.trim() && m.lastName.trim() && m.email.trim());

  return (
    <>
      <FormRow title="Project managers" required description="Add at least one manager. Organisation, role and phone are optional." error={managersMissing ? "Add at least one manager with a name and email." : undefined}>
        {d.projectManagers.map((manager, i) => (
          <ManagerCard
            key={manager.id}
            manager={manager}
            index={i}
            canRemove={d.projectManagers.length > 1}
            onChange={(p) => updateManager(manager.id, p)}
            onRemove={() => removeManager(manager.id)}
            onSetPrimary={() => patchDetails({ projectManagers: d.projectManagers.map((m) => ({ ...m, isPrimary: m.id === manager.id })) })}
          />
        ))}
        <Button color="link-color" size="sm" iconLeading={Plus} className="w-max" onClick={() => patchDetails({ projectManagers: [...d.projectManagers, emptyProjectManager(Math.max(0, ...d.projectManagers.map((m) => m.id)) + 1)] })}>
          Add another manager
        </Button>
      </FormRow>
    </>
  );
}

// ── Step 2 ──

function ExtentSection({ state, onChange, showErrors }: SectionProps) {
  const { patchCollection } = useSectionPatches(state, onChange);
  const c = state.collection;
  const extentMissing = showErrors && !(c.geographicExtent.method && (c.geographicExtent.boundary || c.geographicExtent.parkId || c.geographicExtent.shapefileName));

  return (
    <>
      <FormRow title="Geographic extent" required description="The area this project's data collection covers." error={extentMissing ? "Define the geographic extent" : undefined}>
        {/* The map first: draw on it here, or Expand it to add a place, coordinates or a file and to edit the numbers (the designer, 18 Nov 2026). */}
        <GeoExtentMapFirst value={c.geographicExtent} onChange={(geographicExtent) => patchCollection({ geographicExtent })} />
      </FormRow>
    </>
  );
}

/** Targeted taxon (it was Targeted species, in an accordion under Optional details): a combo box of its own, above Methodology (the designer, 19 Nov 2026). */
export function TargetedTaxonRow({ state, onChange }: Pick<SectionProps, "state" | "onChange">) {
  const { patchCollection } = useSectionPatches(state, onChange);
  const c = state.collection;
  return (
    <FormRow title="Targeted taxon" description="Only add this if it applies to this project.">
      {/* Why to add one, as an information alert above the field (the designer, 30 Nov 2026), not a line of help text. */}
      <AlertFullWidth color="brand" title="Selecting key species for your project" description="at this stage will allow better metadata discovery." confirmLabel="" contained inline />
      <MultiSelect
        aria-label="Targeted taxon"
        placeholder="Search and select species"
        items={SPECIES_ITEMS}
        selectedKeys={new Set(c.targetedSpeciesIds)}
        onSelectionChange={(keys) => patchCollection({ targetedSpeciesIds: Array.from(keys as Set<string>) })}
        onReset={() => patchCollection({ targetedSpeciesIds: [] })}
        onSelectAll={() => patchCollection({ targetedSpeciesIds: SPECIES_ITEMS.map((o) => o.id) })}
      >
        {(item) => <MultiSelect.Item {...item} selectionIndicator="checkbox" selectionIndicatorAlign="left" />}
      </MultiSelect>
    </FormRow>
  );
}

// Version 2's methodologies, from the Survey methodology vocabulary (BIODATA-117), asked only for a Systematic project and
// shown right under that choice, indented to its label, so they read as part of it (the designer, 9 Oct 2026). Added one at a
// time, each with its own field for any variation, limitation or bias, as trap types are on the trap effort editor
// (project-detail/trap-effort.tsx). The list grows as the admins add to the vocabulary, so the picker is the searchable
// single select (MultiSelect selectionMode="single", as the Observers field) instead of a menu: it lists only what is not added
// yet (Other can be added more than once, each with its own name), and clears after each pick. A row's remove icon is always
// shown, as every other remove in the form is (11 Nov 2026; it showed on hover or focus only). An Analysis/Reporting project adds its kinds of analysis or reporting the same
// way (the designer, 25 Oct 2026), from a fixed list plus Other, kept apart so switching between the two loses neither.
function MethodologyList({ state, onChange, showErrors, kind }: SectionProps & { kind: "systematic" | "analysis" }) {
  const { patchCollection } = useSectionPatches(state, onChange);
  const analysis = kind === "analysis";
  const chosen = (analysis ? state.collection.analyses : state.collection.methodologies) ?? [];
  const methodologyOptions = useMethodologyOptions(chosen.map((m) => m.id));
  const options = analysis ? [...ANALYSIS_REPORTING_OPTIONS, OTHER_METHODOLOGY] : methodologyOptions;
  const set = (list: MethodologyChoice[]) => patchCollection(analysis ? { analyses: list } : { methodologies: list });
  const update = (rid: number, patch: Partial<MethodologyChoice>) => set(chosen.map((m) => (m.rid === rid ? { ...m, ...patch } : m)));
  const add = (id: string) => set([...chosen, { rid: Math.max(0, ...chosen.map((m) => m.rid ?? 0)) + 1, id, note: "" }]);
  // BCM stands alone (designer, 17 Dec 2026): once it is chosen nothing more is added, and it is offered only while nothing else is chosen.
  const hasBcm = !analysis && chosen.some((m) => m.id === BCM_METHODOLOGY);
  const addable = options.filter(
    (name) => (name === OTHER_METHODOLOGY || !chosen.some((m) => m.id === name)) && (analysis || name !== BCM_METHODOLOGY || chosen.length === 0),
  );
  // The picker is out of the way behind "Add a methodology" (or "Add another ..." once one is added) and opens when it is pressed, so the group opens as one quiet action,
  // not a field to fill (the designer, 30 Nov 2026: "that systematic bit should just be a '+ Add a methodology', no?").
  const [adding, setAdding] = useState(false);
  const noneYet = chosen.length === 0;
  const noun = analysis ? "type of analysis or reporting" : "methodology";

  return (
    // Under its choice as a group: a guide line hangs from the middle of the checkbox (8px in, the checkbox is 16px) and the list starts 16px past the label's text,
    // so the line says what it belongs to and the fields do not run into the next choice (the designer, 19 Nov 2026: "make the indent visually pleasing").
    <div className={NESTED_FIELDS}>
      {chosen.map((m, i) => {
        const isOther = m.id === OTHER_METHODOLOGY;
        const name = isOther ? m.other?.trim() || (analysis ? "other analysis or reporting" : "other methodology") : m.id;
        const otherMissing = showErrors && isOther && !m.other?.trim();
        return (
          <div key={m.rid ?? i} className="group/methodology relative flex items-start gap-2">
            {/* The entry's number, in the space between the guide line and the fields, so no field moves (the designer, 8 Dec 2026). The design system's `CountBadge` in solid brand, as `NumberedSteps` numbers a list: 20px on the 20px label line, 8px before the fields. */}
            <span aria-hidden="true" className="absolute top-0 -left-7">
              <CountBadge count={i + 1} color="brand-solid" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              {isOther && (
                <Input
                  label={analysis ? "Other analysis or reporting" : "Other methodology"}
                  isRequired
                  placeholder={analysis ? "Name the analysis or reporting" : "Name the methodology"}
                  value={m.other ?? ""}
                  onChange={(other) => update(m.rid, { other })}
                  isInvalid={otherMissing}
                  hint={otherMissing ? REQUIRED : undefined}
                />
              )}
              {/* A visible heading for the Other methodology's second box (the business, 3 Dec 2026: "can't see what these boxes are after entry - maybe they could have headings"): the name box has its label and this one had only a hidden one. */}
              <TextArea
                label={isOther ? "Variations, limitations and biases" : m.id}
                rows={2}
                placeholder="Optional: describe any variation, limitation or bias in how you used it"
                value={m.note}
                onChange={(note) => update(m.rid, { note })}
              />
            </div>
            <ButtonUtility color="tertiary" size="xs" icon={Trash01} tooltip="Remove" aria-label={`Remove ${name}`} onClick={() => set(chosen.filter((x) => x.rid !== m.rid))} className="mt-6" />
          </div>
        );
      })}
      {hasBcm ? (
        <AlertFullWidth
          color="brand"
          title="BCM is a project of its own"
          description="No other methodology can be added to this project. To use another methodology, remove BCM first."
          confirmLabel=""
          contained
          wrap
        />
      ) : adding ? (
        <MultiSelect
          aria-label={`Add a ${noun}`}
          selectionMode="single"
          defaultOpen
          onOpenChange={(open) => !open && setAdding(false)}
          placeholder={`Search and add ${noneYet ? "a" : "another"} ${noun}`}
          emptyStateTitle={analysis ? "No type found" : "No methodology found"}
          emptyStateDescription="Pick Other and name it."
          items={addable.map((name) => ({ id: name, label: name }))}
          selectedKeys={new Set<string>()}
          onSelectionChange={(keys) => {
            const picked = keys === "all" ? undefined : Array.from(keys)[0];
            if (picked !== undefined) add(String(picked));
          }}
          className="w-[calc(100%-2.75rem)]"
        >
          {(item) => <MultiSelect.Item {...item} />}
        </MultiSelect>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Button color="link-color" size="sm" iconLeading={Plus} className="w-max" onClick={() => setAdding(true)}>
            {`Add ${noneYet ? "a" : "another"} ${noun}`}
          </Button>
          {showErrors && noneYet && <HintText isInvalid>{REQUIRED}</HintText>}
        </div>
      )}
    </div>
  );
}

// Data collection methodology (it was Method and details). Targeted taxon, then Methodology. The focus areas, and the permits and the URI / DOI number, are not asked
// here any more (the designer, 19 Nov 2026): the permit number and the URI / DOI are asked on the dataset upload. A project can use more than one method, so the
// methodology is a list of checkboxes, each with its own list under it.
function MethodSectionV2(props: SectionProps) {
  const { state, onChange } = props;

  return (
    <>
      <TargetedTaxonRow state={state} onChange={onChange} />
      <MethodologyRow {...props} />
    </>
  );
}

/** The Methodology question: every method the project uses, as checkboxes (more than one can apply), with the Systematic and Analysis/Reporting lists under their
 *  choices. Also the project page's edit form, so editing a project asks it exactly as Add Project does (the designer, 25 Oct 2026). A project that holds Unknown keeps it
 *  as a choice, so a saved answer never disappears. */
export function MethodologyRow(props: SectionProps) {
  const { state, onChange, showErrors } = props;
  const { patchCollection } = useSectionPatches(state, onChange);
  const c = state.collection;
  const held = c.collectionMethods;
  const has = (m: CollectionMethod) => held.includes(m);
  const otherMissing = showErrors && has("other") && !c.otherMethod?.trim();
  const error = !showErrors
    ? undefined
    : held.length === 0
      ? "Choose at least one method"
      : has("systematic") && (c.methodologies ?? []).length === 0
        ? "Add at least one systematic methodology"
        : has("analysis") && (c.analyses ?? []).length === 0
          ? "Add at least one type of analysis or reporting"
          : otherMissing
            ? "Describe the methodology"
            : undefined;
  const offered = COLLECTION_METHOD_OPTIONS.filter((o) => COLLECTION_METHOD_OPTIONS_V2.includes(o) || held.includes(o.id));
  const toggle = (id: CollectionMethod, on: boolean) => patchCollection({ collectionMethods: on ? [...held, id] : held.filter((m) => m !== id) });

  return (
    <FormRow title="Methodology" required description="Select any methodologies that are relevant to your current dataset or expected for future loads in this project." error={error}>
      <div role="group" aria-label="Methodology" className="flex flex-col gap-3">
        {offered.map((option) => (
          <Fragment key={option.id}>
            <Checkbox size="sm" label={option.label} hint={option.description} isSelected={has(option.id)} onChange={(on) => toggle(option.id, on)} />
            {option.id === "systematic" && has("systematic") && <MethodologyList {...props} kind="systematic" />}
            {option.id === "analysis" && has("analysis") && <MethodologyList {...props} kind="analysis" />}
            {option.id === "other" && has("other") && (
              <div className={NESTED_FIELDS}>
                <TextArea
                  label="Describe the methodology"
                  isRequired
                  rows={3}
                  placeholder="How the data was or will be collected"
                  value={c.otherMethod ?? ""}
                  onChange={(otherMethod) => patchCollection({ otherMethod })}
                  isInvalid={otherMissing}
                />
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </FormRow>
  );
}

// ── Step 3 ──

type RestrictionKind = (typeof RESTRICTION_TYPE_META)[number]["key"];

/** The kinds of restriction as checkboxes, each with what it does under it and, when ticked, the fields that kind asks for (`below`). No row of its own: Add Project's Data distribution section puts it in a form row
 *  (`RestrictionKindsRow`), and a dataset's own restrictions put it under a choice (`DatasetRestrictions`), so the same list asks the same way in both (0.9). `locked` kinds stay ticked and cannot be changed. */
export function RestrictionKindsList({
  enabled,
  onToggle,
  locked,
  types = OFFERED_RESTRICTION_TYPES,
  below,
}: {
  /** The kinds listed. Default: every kind that can be switched on. Add Project lists fewer (19 Nov 2026). */
  types?: { key: RestrictionKind; title: string; description: string }[];
  /** Under a kind's checkbox, when it is ticked: the field that kind asks for. */
  below?: (key: RestrictionKind) => ReactNode;
  enabled: Set<RestrictionKind>;
  onToggle: (key: RestrictionKind, on: boolean) => void;
  locked?: Set<RestrictionKind>;
}) {
  return (
    <>
      {types.map(({ key, title, description: hint }) => (
        <Fragment key={key}>
          <Checkbox size="sm" label={title} hint={hint || undefined} isSelected={enabled.has(key)} isDisabled={locked?.has(key)} onChange={(on) => onToggle(key, on)} />
          {enabled.has(key) && below?.(key)}
        </Fragment>
      ))}
    </>
  );
}

/** The "Kinds of restriction" row: one list for Add Project's Restrictions section and the project page's "Add a restriction" card, so the two cannot drift (the designer, 11 Nov 2026: "the same lift and
 *  shift from the restriction list"). */
export function RestrictionKindsRow({
  enabled,
  onToggle,
  description,
  required,
  error,
  locked,
  types = OFFERED_RESTRICTION_TYPES,
  notice,
  below,
}: {
  types?: { key: RestrictionKind; title: string; description: string }[];
  /** Above the list: what ticking a kind means. */
  notice?: ReactNode;
  below?: (key: RestrictionKind) => ReactNode;
  enabled: Set<RestrictionKind>;
  onToggle: (key: RestrictionKind, on: boolean) => void;
  description: string;
  required?: boolean;
  error?: string;
  locked?: Set<RestrictionKind>;
}) {
  return (
    <FormRow title="Kinds of restriction" required={required} description={description} error={error}>
      {notice}
      <RestrictionKindsList enabled={enabled} onToggle={onToggle} locked={locked} types={types} below={below} />
    </FormRow>
  );
}

// The kinds of restriction Add Project offers for now (the designer, 19 Nov 2026: species, cultural sensitivities, locations and all records were hidden "for next
// week's test"): an Embargo, which has its own section, and Other restrictions, explained on this page. Species came back on 1 Dec 2026, answered on this page (the statewide list, and whether it covers the
// person's concerns). A kind a saved draft already ticked stays in the list, so it can still be unticked.
const SHOWN_KINDS: RestrictionKind[] = ["embargo", "species", "other"];
const OTHER_KIND = { key: "other" as const, title: "Other restrictions", description: "" };
// Species in this list is "Species" (the designer, 1 Dec 2026), not the project page's "Restrict data based on Species". The line under it is a DRAFT, for the designer to correct.
const SPECIES_KIND = { key: "species" as const, title: "Species", description: "Some of the species recorded in this project are sensitive." };

/** The kinds a person can tick on Add Project and on a dataset's own restrictions: Embargo, Species, Other restrictions (the designer, 1 Dec 2026: "these are the three options"). A kind a saved draft already ticked stays.
 *  `of` says what the restriction is on, so the line under a kind says "this dataset" where it is one. */
export function shownRestrictionKinds(enabled: Set<RestrictionKind>, of: "project" | "dataset" = "project") {
  const species = of === "dataset" ? { ...SPECIES_KIND, description: "Some of the species recorded in this dataset are sensitive." } : SPECIES_KIND;
  return [...OFFERED_RESTRICTION_TYPES.map((m) => (m.key === "species" ? species : m.key === "embargo" && of === "dataset" ? { ...m, description: "Temporarily hide this dataset from public distribution until a specified date" } : m)), OTHER_KIND].filter(
    (m) => SHOWN_KINDS.includes(m.key) || enabled.has(m.key),
  );
}

/** What a ticked kind asks for, under its checkbox, on the guide line (CONTRACTS 2.19): Species, the statewide list and whether it covers the person's concerns; Other restrictions, its explanation; and, only where the
 *  caller has no section for it (a dataset's own restrictions), the embargo's fields. `where` says what the nomination follows: creating the project, uploading the dataset, or saving on the project page. */
export function RestrictionKindDetails({
  kind,
  r,
  onChange,
  showErrors,
  where = "project",
  inlineEmbargo = false,
}: {
  kind: RestrictionKind;
  r: RestrictionsState;
  onChange: (patch: Partial<RestrictionsState>) => void;
  showErrors: boolean;
  where?: "project" | "dataset" | "project-page";
  inlineEmbargo?: boolean;
}) {
  if (kind === "other") {
    const missing = showErrors && !r.otherRestrictions.trim();
    return (
      // Under its choice, on the guide line, as every group that belongs to a choice is (CONTRACTS 2.19); it was a plain indent.
      <div className={NESTED_FIELDS}>
        <TextArea
          label="Tell us any other data sensitivities that relate to your project and what are the risks of releasing the data"
          isRequired
          rows={4}
          placeholder="Tell us the risk(s) of releasing your data or any privacy concerns you might have"
          value={r.otherRestrictions}
          onChange={(otherRestrictions) => onChange({ otherRestrictions })}
          isInvalid={missing}
          hint={missing ? REQUIRED : undefined}
        />
      </div>
    );
  }
  if (kind === "species")
    return (
      <div className={NESTED_FIELDS}>
        <SpeciesOfConcern r={r} onChange={onChange} showErrors={showErrors} where={where} />
      </div>
    );
  if (kind === "embargo" && inlineEmbargo)
    return (
      <div className={NESTED_FIELDS}>
        <RestrictionTypeFields typeKey="embargo" value={r} onChange={(next) => onChange(next)} showErrors={showErrors} />
      </div>
    );
  return null;
}

const FIRST_NATIONS_OPTION = Object.fromEntries(firstNationsOptions.map((o) => [o.id, o.label])) as Record<"none" | "authorised" | "restricted", string>;

/** First Nations considerations (the designer, 1 Dec 2026): three options, as the dataset upload's acknowledgement asks them. The first does nothing; "Authorised" brings the approving authority (mandatory);
 *  "Restricted" brings the fields of a cultural restriction (the Indigenous Information Authority, and why). They were steps of their own and are in one screen to save a click.
 *  Each is a group under its choice, on the guide line (CONTRACTS 2.19). No row of its own: Add Project wraps it in one (`FirstNationsRow`), a dataset's own restrictions put it under a choice. */
export function FirstNationsFields({ r, onChange, showErrors }: { r: RestrictionsState; onChange: (patch: Partial<RestrictionsState>) => void; showErrors: boolean }) {
  const choice = firstNationsOf(r);
  const iiaMissing = showErrors && !(r.iiaReference ?? "").trim();
  return (
    <RadioGroup aria-label="First Nations considerations" value={choice} onChange={(v) => onChange({ firstNations: v as FirstNationsChoice })}>
      <RadioButton value="none" label={FIRST_NATIONS_OPTION.none} />
      <RadioButton value="authorised" label={FIRST_NATIONS_OPTION.authorised} />
      {choice === "authorised" && (
        <div className={NESTED_FIELDS}>
          <Input
            label="Indigenous Information Authority (IIA) name"
            isRequired
            placeholder="The authority that cleared this data"
            value={r.iiaReference ?? ""}
            onChange={(iiaReference) => onChange({ iiaReference })}
            isInvalid={iiaMissing}
            hint={iiaMissing ? "Enter the authority's name" : undefined}
          />
        </div>
      )}
      <RadioButton value="restricted" label={FIRST_NATIONS_OPTION.restricted} />
      {choice === "restricted" && (
        <div className={NESTED_FIELDS}>
          <RestrictionTypeFields typeKey="cultural" value={r} onChange={(next) => onChange(next)} showErrors={showErrors} />
        </div>
      )}
    </RadioGroup>
  );
}

export function FirstNationsRow({ state, onChange, showErrors }: SectionProps) {
  const { patchRestrictions } = useSectionPatches(state, onChange);
  return (
    <FormRow title="First Nations considerations" titleLink required description="Let us know if First Nations considerations apply to this project's data. Select one.">
      <FirstNationsFields r={state.restrictions} onChange={patchRestrictions} showErrors={showErrors} />
    </FormRow>
  );
}

function RestrictionsSection(props: SectionProps) {
  const { state, onChange, showErrors } = props;
  const { patchRestrictions } = useSectionPatches(state, onChange);
  const r = state.restrictions;
  const [showSpecies, setShowSpecies] = useState(false);
  const toggleType = (key: RestrictionKind, on: boolean) => {
    const enabledTypes = new Set(r.enabledTypes);
    if (on) enabledTypes.add(key);
    else enabledTypes.delete(key);
    // Un-ticking Other takes its explanation with it, as un-ticking an embargo's Other type does; un-ticking Species takes its answer.
    patchRestrictions({ enabledTypes, ...(key === "other" && !on ? { otherRestrictions: "" } : {}), ...(key === "species" && !on ? { speciesCovered: null, speciesOfConcern: [] } : {}) });
  };
  const linkClass = "relative z-10 font-medium text-brand-tertiary underline underline-offset-2 outline-focus-ring hover:text-brand-secondary focus-visible:outline-2";

  return (
    <>
      <FormRow title="Data distribution sensitivities" required description="Whether some or all of this project's data needs protecting.">
        {/* No sensitivities or restrictions is the default (the form starts on it) and is the recommended answer. */}
        <RadioGroup aria-label="Data distribution sensitivities" value={r.hasRestrictions ? "yes" : "no"} onChange={(v) => patchRestrictions({ hasRestrictions: v === "yes" })}>
          <RadioButton
            value="no"
            label={
              <span className="inline-flex items-center gap-2">
                No sensitivities / restrictions
                <Badge size="sm" color="brand">
                  Recommended
                </Badge>
              </span>
            }
            hint={
              <>
                {/* The business's wording (feedback doc, 3 Dec 2026): "Everything is released in accordance with the Department's Data Sharing Framework, which includes restrictions for this list of Environmentally Sensitive Species".
                    It was one line (the designer, 1 Dec 2026) and is longer now, so it wraps. `relative z-10` lifts a link above the radio's invisible hit area, which would otherwise take the press. The framework link has nowhere to go yet
                    (the policy link before it had none either, 19 Nov 2026): its address is not known, so none is made up. The list of species opens the list (1 Dec 2026). */}
                Everything is released in accordance with the Department&apos;s{" "}
                <a href="#" onClick={(e) => e.preventDefault()} className={linkClass}>
                  Data Sharing Framework
                </a>
                , which includes restrictions for this{" "}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowSpecies(true);
                  }}
                  className={linkClass}
                >
                  list of Environmentally Sensitive Species
                </a>
              </>
            }
          />
          {/* The line under Yes names the three kinds (the designer, 1 Dec 2026: "the goal is to deter the users from a design perspective to add any sensitivities / restrictions to a project"): it says what Yes
              leads to, and nothing that makes it the easy answer. */}
          <RadioButton value="yes" label="Yes, there are project specific sensitivities" hint="Do you need to add an embargo or describe any other restrictions" />
        </RadioGroup>
        <StatewideRestrictedSpeciesDialog isOpen={showSpecies} onClose={() => setShowSpecies(false)} />
      </FormRow>
      {r.hasRestrictions && (
        <RestrictionKindsRow
          required
          description="Tick each kind that applies."
          error={showErrors && r.enabledTypes.size === 0 ? "Select at least one kind of restriction" : undefined}
          enabled={r.enabledTypes}
          onToggle={toggleType}
          types={shownRestrictionKinds(r.enabledTypes)}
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
          below={(key) => <RestrictionKindDetails kind={key} r={r} onChange={patchRestrictions} showErrors={showErrors} inlineEmbargo />}
        />
      )}
      <FirstNationsRow {...props} />
    </>
  );
}

// One kind of restriction, laid out as every other section is: a form row per field group, the label and help on the left and the field on the
// right (CONTRACTS 4.1 item 3). Until 11 Nov 2026 these five sections were a flat stack with the labels above. The row's title is the field's own label.
function RestrictionTypeSection({ typeKey, state, onChange, showErrors }: { typeKey: (typeof RESTRICTION_TYPE_META)[number]["key"] } & Pick<SectionProps, "state" | "onChange" | "showErrors">) {
  return (
    <RestrictionTypeFields
      typeKey={typeKey}
      value={state.restrictions}
      onChange={(restrictions) => onChange({ ...state, restrictions })}
      showErrors={showErrors}
      row={({ title, required, children }) => (
        <FormRow key={title} title={title} required={required}>
          {children}
        </FormRow>
      )}
    />
  );
}

/** The fields for one section (everything except Review, which the page renders itself). */
export function SectionFields({ id, ...props }: SectionProps & { id: Exclude<SectionId, "review" | "dataset"> }) {
  switch (id) {
    case "basics":
      return <BasicsSection {...props} />;
    case "owner":
      return <OwnerSection {...props} />;
    case "extent":
      return <ExtentSection {...props} />;
    case "method":
      return <MethodSectionV2 {...props} />;
    case "restrictions":
      return <RestrictionsSection {...props} />;
    default:
      return <RestrictionTypeSection typeKey={id} state={props.state} onChange={props.onChange} showErrors={props.showErrors} />;
  }
}
