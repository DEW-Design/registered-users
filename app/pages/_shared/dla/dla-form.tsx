"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { parseDate } from "@internationalized/date";
import { ArrowLeft, Trash01 } from "@untitledui/icons";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { DestructiveModal } from "@/components/application/modals/modal";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { InputDatePicker } from "@/components/custom/date-picker/input-date-picker";
import { useSampleContent } from "@/app/_prototype-tools/sample-content";
import { CURRENT_USER_NAME } from "@/app/pages/_shared/agreement-scope";
import { FormPage } from "@/app/pages/_shared/form-page";
import { FormRow, FORM_FIELD_WIDTH } from "@/app/pages/_shared/form-row";
import { deriveSectionStatus, FormSectionList, FormSidebar } from "@/app/pages/_shared/form-section-list";
import { NESTED_FIELDS } from "@/app/pages/_shared/nested-fields";
import { PARTNER_ORGANISATIONS } from "@/app/pages/project-registration/organisations";
import { fullName } from "@/app/pages/_shared/user-management/um-data";
import { useUsers } from "@/app/pages/_shared/user-management/um-store";
import { useRoleHref } from "@/lib/use-role-href";
import { cx } from "@/utils/cx";
import { DLA_ROOT, emptyDlaDraft, errorGroup, keyContactOf, requestorName, validateDla, type Dla, type DlaDraft, type DlaErrors, type DlaGroup } from "@/app/pages/_shared/dla/dla-data";
import { formatShortDate } from "@/app/pages/_shared/dsa/dsa-data";
import { StepCard, SummaryRow } from "@/app/pages/project-registration/option-2/review-section";
import { sampleDla } from "@/app/pages/_shared/dla/dla-sample";
import { sameOrganisation, useKeyContactOptions } from "@/app/pages/_shared/dla/dla-contacts";
import { useDlas } from "@/app/pages/_shared/dla/dla-store";

// The Restricted data access request form, one page (it was three steps until 7 Dec 2026). Step 1 (the locations
// and their access levels) and step 3 (the review and the terms) are gone; what is left is step 2, with less asked of the requester (the designer, 7 Dec 2026):
//
//   Purpose of Data Use  mandatory, and asks for the reason for the access, or that it is legislative compliance.
//   Agreement Period     one optional date, the start the person needs the access by. No end date: the agreement runs for one year from the start the
//                        business sets on approval.
//   Your Information     filled in from the person's account, for them to confirm or change for this request. The organisation is required, and so is a key
//                        contact at it, the person who agrees to the licence: a request is only made for an organisation with a key contact.
//
// Principles first (CONTRACTS 0.10): 1 Say less (three questions, no terms step, no end date), 4 Tell the truth (the details are the account's own, not asked
// again), 5 Make it obvious (what is required is marked, the key contact is a choice with its fields under it, 2.19), 7 Design every state (a new request, a draft,
// a request being edited, a renewal of a closed one, a person with no organisation on their account).
// Borrowed from: the earlier DLA form (the fields, the draft and discard rules) and Add Project's organisation combo box (a list to search, or a name typed).
//
// Two steps (the designer, 7 Dec 2026, on the one page with three sections listed in column 2: "if all three sections are on the same step, then why have the progress on the left? Step 1, add all info,
// then step 2 should be review"): step 1 is "Request details", the three questions together on one screen; step 2 is "Review", a card of the answers with an Edit button on each, then Submit. It is the
// pattern Add Project and the dataset upload already follow (CONTRACTS 4.1): column 2 lists the steps, Continue refuses to leave step 1 with mandatory details missing (a "Details missing" alert and the
// inline errors), jumping ahead in column 2 is refused the same way, Back a step is free, and the last step's primary action is the final one (Submit, or Save changes on a live request). Add Project's
// review rows are the ones used (`SummaryRow`, `StepCard`), so the review reads as it does there. The business cut the earlier review and terms step (2026-12-07-04); this one asks nothing new, it
// only shows what was asked.

type Attempt = null | "draft" | "submit";

type Step = "request" | "review";
const STEPS: { id: Step; title: string; description: string }[] = [
  { id: "request", title: "Request details", description: "Fields marked * are required to submit; a draft only needs your organisation." },
  { id: "review", title: "Review", description: "Check your answers, then submit your request. Use Edit on a row to change it." },
];

/** A section's anchor on the page: the row's spacing and divider live here, because `FormRow` styles itself as the first and last of its siblings. */
function Section({ id, children }: { id: DlaGroup; children: ReactNode }) {
  return (
    <div data-dla-section={id} className="scroll-mt-6 border-b border-secondary pt-6 first:pt-0 last:border-b-0">
      {children}
    </div>
  );
}

export function DlaForm({
  initial,
  renewFrom,
  onBack,
  onSaveDraft,
  onSubmit,
}: {
  /** The request being edited; omit for a new one. */
  initial?: Dla;
  /** A closed agreement being renewed: its purpose, the requestor and the key contact carry over into a new request. */
  renewFrom?: Dla;
  onBack: () => void;
  onSaveDraft: (draft: DlaDraft) => void;
  onSubmit: (draft: DlaDraft) => void;
}) {
  const users = useUsers();
  const account = users.find((u) => fullName(u) === CURRENT_USER_NAME);
  const roleHref = useRoleHref();
  const router = useRouter();

  const [draft, setDraft] = useState<DlaDraft>(() => {
    const blank = emptyDlaDraft();
    if (initial) {
      const { purpose, proposedStart, requestor, keyContact, validFrom, validTo, agreementFile, isCustom, customNote, rejectionReason } = initial;
      return structuredClone({ purpose, proposedStart, requestor, keyContact, validFrom, validTo, agreementFile, isCustom, customNote, rejectionReason });
    }
    if (renewFrom) {
      return { ...blank, purpose: renewFrom.purpose, requestor: { ...renewFrom.requestor }, keyContact: { ...renewFrom.keyContact } };
    }
    // A new request opens with the person's own details, to confirm or change. A registered user's account has no organisation, so that is asked.
    return {
      ...blank,
      requestor: { firstName: account?.firstName ?? "", lastName: account?.lastName ?? "", organisation: account?.organisation ?? "", email: account?.email ?? "", phone: account?.phone ?? "" },
    };
  });
  const [attempt, setAttempt] = useState<Attempt>(null);
  const [dirty, setDirty] = useState(false);

  // A new request opens with the person's organisation already chosen (REQ-10, 16 Dec 2026). The app holds no organisation on a registered user's account, so it is the one on the person's own
  // latest request (the same placeholder person as the list's "My requests"). It is read once the requests have loaded from this browser, only into an empty organisation, and is not an edit:
  // closing the form straight away does not ask whether to discard.
  const allDlas = useDlas();
  const ownOrganisation = useMemo(
    () =>
      allDlas
        .filter((d) => requestorName(d.requestor) === CURRENT_USER_NAME && d.requestor.organisation.trim())
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.requestor.organisation ?? "",
    [allDlas],
  );
  const organisationPrefilled = useRef(false);
  useEffect(() => {
    if (initial || renewFrom || organisationPrefilled.current || !ownOrganisation) return;
    organisationPrefilled.current = true;
    setDraft((d) => (d.requestor.organisation.trim() ? d : { ...d, requestor: { ...d.requestor, organisation: ownOrganisation } }));
  }, [initial, renewFrom, ownOrganisation]);
  const [confirmBack, setConfirmBack] = useState(false);
  const [step, setStep] = useState<Step>("request");
  const [visited, setVisited] = useState<Set<Step>>(new Set());
  const [sent, setSent] = useState(false);
  const page = useRef<HTMLDivElement>(null);

  const index = STEPS.findIndex((x) => x.id === step);
  const isLast = index === STEPS.length - 1;
  const isEditingLive = !!initial && initial.status !== "draft";
  const requestLabel = renewFrom ? `Renew ${renewFrom.id}` : initial ? (isEditingLive ? `Edit ${initial.id}` : `Edit draft ${initial.id}`) : "New request";

  // Inline errors appear only once the person has tried to submit (or save a draft): a section is never red while they are still on their first answer.
  const found: DlaErrors = validateDla(draft, "submit");
  const errors: DlaErrors = attempt ? validateDla(draft, attempt) : {};
  const missingCount = Object.keys(found).length;
  const submitPressed = attempt === "submit";

  const scrollTop = () => page.current?.closest<HTMLElement>(".overflow-y-auto")?.scrollTo({ top: 0 });
  /** Opens a step, leaving the one it was on marked as visited. A group says which part of step 1 to bring into view (an Edit on the review). */
  const goTo = (next: Step, group?: DlaGroup) => {
    setVisited((v) => new Set(v).add(step));
    setStep(next);
    requestAnimationFrame(() => (group ? page.current?.querySelector(`[data-dla-section="${group}"]`)?.scrollIntoView({ block: "start" }) : scrollTop()));
  };
  // Continue, and jumping ahead in column 2, refuse to leave step 1 with mandatory details missing: the alert names them and the fields turn on their errors (CONTRACTS 4.1 item 4).
  const proceed = (next: Step) => {
    if (STEPS.findIndex((x) => x.id === next) > index && missingCount > 0) {
      setAttempt("submit");
      requestAnimationFrame(scrollTop);
      return;
    }
    goTo(next);
  };

  const sectionItems = STEPS.map(({ id, title }) => ({
    id,
    title,
    // The review is done only once the request has been sent, so it is never ticked on the way.
    status: deriveSectionStatus({ isCurrent: id === step, isValid: id === "request" ? missingCount === 0 : false, visited: visited.has(id), attempted: id === "request" && submitPressed }),
    detail: id === "request" && submitPressed && missingCount > 0 && step !== "request" ? `${missingCount} to fix` : undefined,
  }));

  const update = (patch: Partial<DlaDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
  };
  const updateRequestor = (patch: Partial<DlaDraft["requestor"]>) => update({ requestor: { ...draft.requestor, ...patch } });
  const updateKeyContact = (patch: Partial<DlaDraft["keyContact"]>) => update({ keyContact: { ...draft.keyContact, ...patch } });

  // The key contact is one field: a person chosen from those at the organisation above (REQ-9, 16 Dec 2026). What is typed in it only searches; the name and email are set by choosing. A contact chosen
  // at one organisation is cleared when the organisation becomes another one, so a request never names someone from a different organisation than its own.
  const [contactText, setContactText] = useState(() => (initial ?? renewFrom)?.keyContact.name ?? "");
  const [contactOrg, setContactOrg] = useState(() => (initial ?? renewFrom)?.requestor.organisation ?? "");
  const setOrganisation = (organisation: string) => {
    const clears = !draft.keyContact.isRequestor && !!draft.keyContact.email && !sameOrganisation(organisation, contactOrg);
    update({ requestor: { ...draft.requestor, organisation }, ...(clears ? { keyContact: { ...draft.keyContact, name: "", email: "" } } : {}) });
    if (clears) setContactText("");
  };
  const keyContactOptions = useKeyContactOptions({
    organisation: draft.requestor.organisation,
    requestorName: `${draft.requestor.firstName} ${draft.requestor.lastName}`,
    saved: draft.keyContact.isRequestor ? { name: "", email: "" } : draft.keyContact,
  });
  const chosenContact = draft.keyContact.isRequestor ? undefined : keyContactOptions.find((o) => o.email === draft.keyContact.email);
  const contactQuery = contactText.trim().toLowerCase();
  // Typing narrows the list; a person already chosen shows the whole list again when the field is opened (as the organisation field does).
  // The items are made once per change to the list, not on every render: the organisation field's blur re-renders the form as the person clicks into this one, and a new array of items at that moment makes the
  // combo box close the list it has just opened.
  const contactItems = useMemo(() => {
    const listed = chosenContact || !contactQuery ? keyContactOptions : keyContactOptions.filter((o) => (o.name + " " + o.email).toLowerCase().includes(contactQuery));
    return listed.map((o) => ({ id: o.id, label: o.name, supportingText: o.email }));
  }, [keyContactOptions, chosenContact, contactQuery]);

  // The Pre-fill sample content switch (Prototype tools bar, CONTRACTS 3.14): every question, with the key contact as someone else so their fields are asked. Only a new request has it.
  const sampleKey = useSampleContent({
    value: { draft },
    onChange: (s) => {
      setDraft(s.draft);
      setContactText(s.draft.keyContact.name);
      setContactOrg(s.draft.requestor.organisation);
      setDirty(true);
    },
    sample: sampleDla,
    enabled: !initial && !renewFrom && !sent,
  });

  // A refused draft goes to the field it needs (the organisation); a refused submit (only possible if the answers were emptied) goes back to step 1 and its alert.
  const showProblems = (first: string, to: "alert" | "field") => {
    setVisited((v) => new Set(v).add(step));
    setStep("request");
    requestAnimationFrame(() => (to === "field" ? page.current?.querySelector(`[data-dla-section="${errorGroup(first)}"]`)?.scrollIntoView({ block: "start" }) : scrollTop()));
  };

  const submit = () => {
    setAttempt("submit");
    const first = Object.keys(found)[0];
    if (first) {
      showProblems(first, "alert");
      return;
    }
    setSent(true);
    onSubmit(draft);
  };

  const saveDraft = () => {
    setAttempt("draft");
    const missing = Object.keys(validateDla(draft, "draft"))[0];
    if (missing) {
      showProblems(missing, "field");
      return;
    }
    setSent(true);
    onSaveDraft(draft);
  };

  const goBack = () => (dirty ? setConfirmBack(true) : onBack());

  const problems = submitPressed ? [...new Set(Object.values(found))] : [];
  const orgQuery = draft.requestor.organisation.trim().toLowerCase();
  // Typing narrows the list; a name already chosen shows the whole list again when the field is opened (Add Project's organisation field).
  const listedOrganisations = PARTNER_ORGANISATIONS.includes(draft.requestor.organisation) ? PARTNER_ORGANISATIONS : PARTNER_ORGANISATIONS.filter((o) => o.toLowerCase().includes(orgQuery));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <FormSidebar>
        <FormSectionList
          heading="Data access request"
          groups={[{ sections: sectionItems }]}
          progress={{ done: sectionItems.filter((i) => i.status === "complete").length, total: STEPS.length }}
          onSelect={(id) => proceed(id as Step)}
        />
      </FormSidebar>

      <FormPage
        eyebrow={`${requestLabel} - Step ${index + 1} of ${STEPS.length}`}
        title={STEPS[index].title}
        subtitle={isLast && isEditingLive ? "Check your changes, then save them. Use Edit on a row to change it." : STEPS[index].description}
        onCancel={goBack}
        onBack={index > 0 ? () => goTo(STEPS[index - 1].id) : undefined}
        onSaveDraft={isEditingLive ? undefined : saveDraft}
        problems={step === "request" && problems.length > 0 ? { items: problems } : undefined}
        primaryLabel={isLast ? (isEditingLive ? "Save changes" : "Submit") : "Continue"}
        primaryIsContinue={!isLast}
        onPrimary={isLast ? submit : () => proceed(STEPS[index + 1].id)}
      >
        <div ref={page}>
          {step === "request" && (
            <>
          <Section id="purpose">
            <FormRow title="Purpose of Data Use" required description="The reason for this access, or whether it is for legislative compliance." error={errors.purpose}>
              <TextArea
                label="Describe your intended use"
                hideRequiredIndicator
                isRequired
                isInvalid={!!errors.purpose}
                rows={4}
                placeholder="Describe how this data supports your research or decision-making. E.g. monitoring biodiversity health, assessing threatened species distribution, etc"
                value={draft.purpose}
                onChange={(v) => update({ purpose: v })}
              />
            </FormRow>
          </Section>

          <Section id="period">
            <FormRow title="Agreement Period" description="Tell us if there is a date you need access by.">
              <InputDatePicker
                key={`start-${sampleKey}`}
                label="Proposed start date"
                isDisabled={isEditingLive}
                value={draft.proposedStart ? parseDate(draft.proposedStart) : null}
                onChange={(v) => update({ proposedStart: v ? v.toString() : "" })}
                hint="Optional. Access is granted for one year from the agreement start date, which the business confirms on approval."
              />
              {isEditingLive && (
                <AlertFullWidth
                  wrap
                  color="gray"
                  title="Proposed start date locked"
                  description="Set when this request was submitted and can't be changed here."
                  confirmLabel="Submit a new request"
                  onConfirm={() => router.push(roleHref(`${DLA_ROOT}/new`))}
                />
              )}
            </FormRow>
          </Section>

          <Section id="you">
            <FormRow title="Your Information" required description="Taken from your account. Confirm it, or change it for this request.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  isRequired
                  value={draft.requestor.firstName}
                  onChange={(v) => updateRequestor({ firstName: v })}
                  isInvalid={!!errors["requestor.firstName"]}
                  hint={errors["requestor.firstName"]}
                />
                <Input
                  label="Last Name"
                  isRequired
                  value={draft.requestor.lastName}
                  onChange={(v) => updateRequestor({ lastName: v })}
                  isInvalid={!!errors["requestor.lastName"]}
                  hint={errors["requestor.lastName"]}
                />
                <Input
                  label="Email"
                  isRequired
                  type="email"
                  value={draft.requestor.email}
                  onChange={(v) => updateRequestor({ email: v })}
                  isInvalid={!!errors["requestor.email"]}
                  hint={errors["requestor.email"]}
                />
                <Input label="Contact No." value={draft.requestor.phone} onChange={(v) => updateRequestor({ phone: v })} />
                <Select.ComboBox
                  label="Organisation"
                  isRequired
                  placeholder="Search, or type a name"
                  allowsCustomValue
                  validationBehavior="aria"
                  className="sm:col-span-2"
                  items={listedOrganisations.map((name) => ({ id: name, label: name }))}
                  inputValue={draft.requestor.organisation}
                  onInputChange={setOrganisation}
                  onSelectionChange={(k) => k != null && setOrganisation(String(k))}
                  isInvalid={!!errors["requestor.organisation"]}
                  hint={errors["requestor.organisation"]}
                >
                  {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select.ComboBox>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <p id="dla-key-contact" className="text-sm font-medium text-secondary">
                    Key contact<span className="text-brand-tertiary"> *</span>
                  </p>
                  <p className="text-sm text-balance text-tertiary">The person at your organisation who agrees to the licence.</p>
                </div>
                <RadioGroup aria-labelledby="dla-key-contact" value={draft.keyContact.isRequestor ? "me" : "other"} onChange={(v) => updateKeyContact({ isRequestor: v === "me" })}>
                  <RadioButton value="me" label="I am the key contact" />
                  <RadioButton value="other" label="Someone else at my organisation" />
                  {!draft.keyContact.isRequestor && (
                    <div className={NESTED_FIELDS}>
                      <Select.ComboBox
                        label="Key contact"
                        hideRequiredIndicator
                        isRequired
                        placeholder={draft.requestor.organisation.trim() ? "Search by name or email" : "Choose your organisation first"}
                        isDisabled={!draft.requestor.organisation.trim()}
                        validationBehavior="aria"
                        items={contactItems}
                        selectedKey={chosenContact?.id ?? null}
                        inputValue={contactText}
                        onInputChange={(v) => {
                          setContactText(v);
                          if (!v && draft.keyContact.email) updateKeyContact({ name: "", email: "" });
                        }}
                        onSelectionChange={(k) => {
                          const picked = keyContactOptions.find((o) => o.id === k);
                          if (!picked) return;
                          setContactText(picked.name);
                          setContactOrg(draft.requestor.organisation);
                          updateKeyContact({ name: picked.name, email: picked.email });
                        }}
                        isInvalid={!!(errors["keyContact.name"] || errors["keyContact.email"])}
                        hint={
                          errors["keyContact.name"] ||
                          errors["keyContact.email"] ||
                          (draft.requestor.organisation.trim() && keyContactOptions.length === 0 ? `No one from ${draft.requestor.organisation.trim()} is registered on BioData SA yet.` : chosenContact?.email)
                        }
                      >
                        {(item) => <Select.Item id={item.id} label={item.label} stacked trailingText={item.supportingText} />}
                      </Select.ComboBox>
                    </div>
                  )}
                </RadioGroup>
              </div>
            </FormRow>
          </Section>
            </>
          )}

          {step === "review" && (
            <div className={cx(FORM_FIELD_WIDTH, "flex flex-col gap-6")}>
              <StepCard title="Request details">
                <SummaryRow label="Purpose of data use" value={draft.purpose.trim()} full onEdit={() => goTo("request", "purpose")} />
                <SummaryRow label="Proposed start date" value={draft.proposedStart ? formatShortDate(draft.proposedStart) : ""} onEdit={() => goTo("request", "period")} />
                <SummaryRow label="Name" value={`${draft.requestor.firstName} ${draft.requestor.lastName}`.trim()} onEdit={() => goTo("request", "you")} />
                <SummaryRow label="Email" value={draft.requestor.email.trim()} onEdit={() => goTo("request", "you")} />
                <SummaryRow label="Contact no." value={draft.requestor.phone.trim()} onEdit={() => goTo("request", "you")} />
                <SummaryRow label="Organisation" value={draft.requestor.organisation.trim()} onEdit={() => goTo("request", "you")} />
                <SummaryRow
                  label="Key contact"
                  value={(() => {
                    const k = keyContactOf(draft);
                    return [k.name ? `${k.name}${k.isRequestor ? " (you)" : ""}` : "", k.email].filter(Boolean).join(", ");
                  })()}
                  onEdit={() => goTo("request", "you")}
                />
              </StepCard>
            </div>
          )}
        </div>
      </FormPage>

      <DestructiveModal
        confirmIcon={Trash01}
        cancelIcon={ArrowLeft}
        isOpen={confirmBack}
        onOpenChange={setConfirmBack}
        title="Discard your request?"
        description={isEditingLive ? "You have unsaved changes to this request. Leaving now will lose them." : "You have unsaved changes to this request. Save a draft to keep them, or discard them."}
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        secondaryLabel={isEditingLive ? undefined : "Save draft"}
        onSecondary={() => {
          setConfirmBack(false);
          saveDraft();
        }}
        onConfirm={() => {
          setConfirmBack(false);
          onBack();
        }}
      />
    </div>
  );
}
