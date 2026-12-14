"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Key } from "react-aria-components";
import { parseDate } from "@internationalized/date";
import { ArrowNarrowLeft, CheckCircle, ClockRewind, Download01, Edit05, FileCheck02, Grid01, PauseCircle, PlayCircle, SlashCircle01, Trash01, XCircle } from "@untitledui/icons";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { DestructiveModal, FormModal } from "@/components/application/modals/modal";
import { Tab, TabList, TabPanel, Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { InputFile } from "@/components/base/input/input-file";
import { TextArea } from "@/components/base/textarea/textarea";
import { InputDatePicker } from "@/components/custom/date-picker/input-date-picker";
import { useSampleContent } from "@/app/_prototype-tools/sample-content";
import { sampleFile } from "@/app/_prototype-tools/sample-files";
import { AuditFeed } from "@/app/pages/_shared/audit-feed";
import { AuditLog, milestones } from "@/app/pages/_shared/audit-log";
import { RejectModal } from "@/app/pages/_shared/agreement-modals";
import { RecordActionBar, type RecordAction } from "@/app/pages/_shared/record-action-bar";
import { RecordBackLink, RecordHero } from "@/app/pages/_shared/record-hero";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useRoleHref } from "@/lib/use-role-href";
import { cx } from "@/utils/cx";
import { DLA_ROOT, formatShortDate, isDlaEditable, keyContactOf, MAX_AGREEMENT_FILE_BYTES, oneYearFrom, dlaStatusMeta, requestorName, todayIso, type Dla, type DlaAgreementFile, type DlaApproveInput } from "@/app/pages/_shared/dla/dla-data";
import { DLA_SECTION_LABEL } from "@/lib/registered-user-nav";
import { sampleApproval } from "@/app/pages/_shared/dla/dla-sample";

// A Restricted data access request's page and its approval, for the simplified request (7 Dec 2026). The Locations & Access tab is gone,
// the Overview tab shows what the request now holds (the purpose, the proposed start, who is asking and their organisation, and the key contact), and the
// reviewer's approval is: read the request, set the start, attach the physical agreement, approve. The agreement runs for one year from its start, so the modal
// asks for no end date (it says where it ends). The Agreement tab is there from Approved on, since the reviewer has attached the agreement by then.
// Principles (CONTRACTS 0.10): 3 One system (the same record page, hero, tabs and audit log), 1 Say less (one start date, the end follows).

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="text-sm font-medium text-tertiary">{label}</p>
      <div className="text-sm text-primary">{children}</div>
    </div>
  );
}

function MetaField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="font-barlow text-xs font-semibold tracking-wide text-white uppercase">{label}</p>
      <div className="text-sm text-white">{children}</div>
    </div>
  );
}

const NotProvided = () => <span className="text-quaternary">Not provided</span>;

/** Reads a picked file's own bytes into an agreement file (a base64 `data:` URL), so the download hands back the real file. */
function readAgreementFile(file: File): Promise<DlaAgreementFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, size: file.size, dataUrl: String(reader.result) });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function downloadAgreementFile(file: DlaAgreementFile) {
  const a = document.createElement("a");
  a.href = file.dataUrl;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/** The agreement's start, its one-year end, and the signed agreement. Approve moves straight to Active if the start has arrived, otherwise to Approved until it does. */
function ApproveModal({ dla, isOpen, onOpenChange, onApprove, canSample }: { dla: Dla; isOpen: boolean; onOpenChange: (open: boolean) => void; onApprove: (input: DlaApproveInput) => void; canSample: boolean }) {
  const [validFrom, setValidFrom] = useState(dla.proposedStart || todayIso());
  const [agreementFile, setAgreementFile] = useState<DlaAgreementFile | null>(null);
  const [fileError, setFileError] = useState("");
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [isCustom, setIsCustom] = useState(false);
  const [customNote, setCustomNote] = useState("");
  const validTo = oneYearFrom(validFrom);
  const willBeActiveNow = !!validFrom && validFrom <= todayIso();
  const missingFile = attempted && !agreementFile && !fileError;

  const takeFile = (file: File) => {
    if (file.size > MAX_AGREEMENT_FILE_BYTES) {
      setFileError(`"${file.name}" is over 2MB - choose a smaller file.`);
      setAgreementFile(null);
      return;
    }
    setFileError("");
    setIsReadingFile(true);
    readAgreementFile(file)
      .then(setAgreementFile)
      .catch(() => setFileError(`Couldn't read "${file.name}" - try again.`))
      .finally(() => setIsReadingFile(false));
  };

  // The Pre-fill sample content switch (Prototype tools bar, CONTRACTS 3.14): the start, the Custom DLA branch with its note, and the signed agreement as a file.
  const sampleKey = useSampleContent({
    value: { validFrom, isCustom, customNote },
    onChange: (s) => {
      setValidFrom(s.validFrom);
      setIsCustom(s.isCustom);
      setCustomNote(s.customNote);
      setFileError("");
    },
    sample: () => {
      const { validFrom: from, isCustom: custom, customNote: note } = sampleApproval(dla.proposedStart);
      return { validFrom: from, isCustom: custom, customNote: note };
    },
    enabled: canSample,
    files: {
      sample: () => [sampleFile("sample-signed-agreement.pdf", 64)],
      add: (files) => files[0] && takeFile(files[0]),
      remove: (names) => setAgreementFile((f) => (f && names.includes(f.name) ? null : f)),
    },
  });

  return (
    <FormModal
      submitIcon={CheckCircle}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      icon={CheckCircle}
      iconColor="success"
      title="Approve request"
      description={
        willBeActiveNow
          ? "The start date has already arrived, so this request moves straight to Active."
          : validFrom
            ? `This request moves to Approved and becomes Active on ${formatShortDate(validFrom)}.`
            : "Set the agreement start date and approve this request."
      }
      submitLabel="Upload and Approve"
      size="sm"
      isSubmitLoading={isReadingFile}
      onSubmit={() => {
        if (isReadingFile) return;
        setAttempted(true);
        if (!validFrom || !agreementFile) return;
        onApprove({ validFrom, validTo, agreementFile, isCustom, customNote });
      }}
    >
      <InputDatePicker
        key={`from-${sampleKey}`}
        label="Agreement start date"
        isRequired
        value={validFrom ? parseDate(validFrom) : null}
        onChange={(v) => setValidFrom(v ? v.toString() : "")}
        hint={validTo ? `The agreement runs for one year, to ${formatShortDate(validTo)}.` : undefined}
      />
      <InputFile
        label="Attach signed agreement"
        isRequired
        placeholder={agreementFile?.name ?? "Choose a file"}
        buttonText="Browse"
        acceptedFileTypes={["application/pdf", "image/png", "image/jpeg"]}
        hint={fileError || (missingFile ? "Attach the signed agreement" : "PDF, PNG, JPG (max. 2mb)")}
        isInvalid={!!fileError || missingFile}
        isLoading={isReadingFile}
        onChange={(files) => {
          const file = files?.[0];
          if (file) takeFile(file);
        }}
      />
      <Checkbox label="Custom DLA" hint={isCustom ? undefined : "This is a custom DLA…"} isSelected={isCustom} onChange={setIsCustom} />
      {isCustom && <TextArea placeholder="Describe what makes this DLA custom" rows={2} value={customNote} onChange={setCustomNote} />}
    </FormModal>
  );
}

export function DlaDetail({
  dla,
  onEdit,
  onDeleteDraft,
  onStartReview,
  onHold,
  onResume,
  onApprove,
  onReject,
  onCancel,
}: {
  dla: Dla;
  onEdit: () => void;
  onDeleteDraft: () => void;
  onStartReview: () => void;
  onHold: () => void;
  onResume: () => void;
  onApprove: (input: DlaApproveInput) => void;
  onReject: (reason: string) => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const roleHref = useRoleHref();
  const canApprove = useFeatureAccess("dlaApproval");
  const [tab, setTab] = useState<Key>("overview");
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState<null | "cancel" | "delete">(null);

  const meta = dlaStatusMeta[dla.status];
  const isDraft = dla.status === "draft";
  const canEdit = isDlaEditable(dla.status);
  const canCancel = dla.status !== "closed" && dla.status !== "rejected" && dla.status !== "cancelled";
  const showAgreement = dla.status === "approved" || dla.status === "active" || dla.status === "closed";
  const isPendingReview = dla.status === "under_review" && canApprove;
  const isReviewer = canApprove && (dla.status === "submitted" || dla.status === "under_review" || dla.status === "on_hold");
  const keyContact = keyContactOf(dla);

  // One primary (the next workflow step), the natural alternative beside it, the rest in "..." (RecordActionBar): the product's own arrangement.
  const editAction: RecordAction = { id: "edit", label: isDraft ? "Edit draft" : "Edit request", icon: Edit05, onPress: onEdit };
  const actions: { primary?: RecordAction; secondary: RecordAction[]; menu: RecordAction[] } = { secondary: [], menu: [] };
  if (isDraft) actions.primary = editAction;
  else if (dla.status === "submitted" && canApprove) actions.primary = { id: "start", label: "Start review", icon: PlayCircle, onPress: onStartReview };
  else if (dla.status === "under_review" && canApprove) actions.primary = { id: "approve", label: "Approve", icon: CheckCircle, onPress: () => setApproveOpen(true) };
  else if (dla.status === "on_hold" && canApprove) actions.primary = { id: "resume", label: "Resume review", icon: PlayCircle, onPress: onResume };
  if (showAgreement)
    actions.secondary.push({ id: "download", label: "Download PDF", icon: Download01, isDisabled: !dla.agreementFile, onPress: () => dla.agreementFile && downloadAgreementFile(dla.agreementFile) });
  if (dla.status === "under_review" && canApprove) actions.secondary.push({ id: "reject", label: "Reject", icon: XCircle, onPress: () => setRejectOpen(true) });
  if (canEdit && !isDraft) (isReviewer ? actions.menu : actions.secondary).push(editAction);
  if (dla.status === "under_review" && canApprove) actions.menu.unshift({ id: "hold", label: "Put on hold", icon: PauseCircle, onPress: onHold });
  if (isDraft) actions.menu.push({ id: "delete", label: "Delete draft", icon: Trash01, destructive: true, onPress: () => setCancelConfirm("delete") });
  if (canCancel && !isDraft) actions.menu.push({ id: "cancel", label: "Cancel request", icon: SlashCircle01, destructive: true, onPress: () => setCancelConfirm("cancel") });

  // The card's Agreement Period never just says "Not set" for a request that has not been granted yet: it says what was proposed, labelled as such.
  const periodSummary =
    dla.validFrom && dla.validTo ? `${formatShortDate(dla.validFrom)} to ${formatShortDate(dla.validTo)}` : dla.proposedStart ? `From ${formatShortDate(dla.proposedStart)} (proposed)` : "Not set";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <RecordBackLink href={roleHref(DLA_ROOT)}>Back to requests</RecordBackLink>

      <RecordHero eyebrow={DLA_SECTION_LABEL} title={dla.id} actions={<RecordActionBar onDark {...actions} />}>
        <MetaField label="Organisation">{dla.requestor.organisation || "Not provided"}</MetaField>
        <MetaField label="Key contact">{keyContact.name || "Not provided"}</MetaField>
        <MetaField label="Agreement Period">{periodSummary}</MetaField>
        <MetaField label="Status">
          <Badge size="sm" color={meta.badgeColor}>
            {meta.label}
          </Badge>
        </MetaField>
      </RecordHero>

      {/* One notice, saying where the request stands: neutral statements of fact, since the requester and the reviewer both read this page. */}
      <div className="shrink-0 px-6 pt-4 empty:hidden">
        {dla.status === "under_review" && !isPendingReview && (
          <AlertFullWidth color="warning" title="Under review" description="This request is being assessed. The requester will be notified once a decision is made." confirmLabel="Noted" contained wrap />
        )}
        {dla.status === "on_hold" && (
          <AlertFullWidth
            color="warning"
            title="On hold"
            description={canApprove ? "This review is paused pending information from the requester. Resume once you have what you need." : "This request is on hold pending further information. You'll be notified once the review resumes."}
            confirmLabel="Noted"
            contained
            wrap
          />
        )}
        {dla.status === "rejected" && <AlertFullWidth color="error" title="Rejected" description={dla.rejectionReason || "No reason was provided."} confirmLabel="Noted" contained wrap />}
        {dla.status === "cancelled" && <AlertFullWidth color="gray" title="Cancelled" description="This request was cancelled and is no longer active." confirmLabel="Noted" contained wrap />}
        {dla.status === "closed" && (
          <AlertFullWidth
            color="gray"
            title="Closed"
            description={dla.validTo ? `This agreement closed on ${formatShortDate(dla.validTo)}. Renew to continue accessing the restricted data.` : "This agreement is closed. Renew to continue accessing the restricted data."}
            confirmLabel="Renew licence"
            onConfirm={() => router.push(roleHref(`${DLA_ROOT}/new?renewFrom=${dla.id}`))}
            contained
            wrap
          />
        )}
      </div>

      <Tabs selectedKey={tab} onSelectionChange={setTab} className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-6 pt-4">
          <TabList aria-label="Request sections" type="underline" size="md">
            <Tab id="overview" label="Overview" icon={Grid01} />
            {showAgreement && <Tab id="agreement" label="Agreement" icon={FileCheck02} />}
            <Tab id="audit" label="Audit Log" icon={ClockRewind} />
          </TabList>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <TabPanel id="overview">
            <div className="flex flex-col rounded-lg border border-secondary">
              <div className="flex flex-col gap-2 border-b border-secondary p-6">
                <p className="font-barlow text-xs font-semibold tracking-wide text-quaternary uppercase">Purpose of Data Use</p>
                <p className={cx("text-sm", dla.purpose ? "text-secondary" : "text-quaternary")}>{dla.purpose || "Not provided"}</p>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-secondary p-6">
                <span className="text-sm text-tertiary">Proposed start date</span>
                <span className="text-sm font-medium text-primary">{dla.proposedStart ? formatShortDate(dla.proposedStart) : <NotProvided />}</span>
              </div>
              <div className="flex flex-col gap-3 border-b border-secondary p-6">
                <p className="font-barlow text-xs font-semibold tracking-wide text-quaternary uppercase">Data Requestor</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Name">{requestorName(dla.requestor) || <NotProvided />}</Field>
                  <Field label="Organisation">{dla.requestor.organisation || <NotProvided />}</Field>
                  <Field label="Email">{dla.requestor.email || <NotProvided />}</Field>
                  <Field label="Phone">{dla.requestor.phone || <NotProvided />}</Field>
                </div>
              </div>
              <div className="flex flex-col gap-3 p-6">
                <p className="font-barlow text-xs font-semibold tracking-wide text-quaternary uppercase">Key Contact</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Name">
                    {keyContact.name ? (
                      <>
                        {keyContact.name}
                        {keyContact.isRequestor && <span className="text-tertiary"> (the requestor)</span>}
                      </>
                    ) : (
                      <NotProvided />
                    )}
                  </Field>
                  <Field label="Email">{keyContact.email || <NotProvided />}</Field>
                </div>
              </div>
            </div>
          </TabPanel>

          {showAgreement && (
            <TabPanel id="agreement">
              <div className="flex flex-col rounded-lg border border-secondary">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-secondary p-6">
                  <span className="text-sm text-tertiary">Agreement period</span>
                  <span className="text-sm font-medium text-primary">{dla.validFrom && dla.validTo ? `${formatShortDate(dla.validFrom)} to ${formatShortDate(dla.validTo)}` : <NotProvided />}</span>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 p-6">
                  <span className="text-sm text-tertiary">Signed agreement</span>
                  <span className={cx("text-sm font-medium", dla.agreementFile ? "text-primary" : "text-quaternary")}>{dla.agreementFile?.name ?? "Not provided"}</span>
                </div>
              </div>
            </TabPanel>
          )}

          <TabPanel id="audit">
            <AuditLog id={dla.id} idLabel="DLA ID" items={milestones(dla.history, { label: "Activated", is: (e) => e.status === "active" }, { created: dla.submittedAt, updated: dla.updatedAt })}>
              <AuditFeed events={dla.history} statusMeta={dlaStatusMeta} noun="request" />
            </AuditLog>
          </TabPanel>
        </div>
      </Tabs>

      <ApproveModal dla={dla} isOpen={approveOpen} onOpenChange={setApproveOpen} onApprove={(input) => { onApprove(input); setApproveOpen(false); }} canSample={isPendingReview} />
      <RejectModal id={dla.id} isOpen={rejectOpen} onOpenChange={setRejectOpen} onReject={(reason) => { onReject(reason); setRejectOpen(false); }} />

      <DestructiveModal
        confirmIcon={cancelConfirm === "delete" ? Trash01 : SlashCircle01}
        isOpen={cancelConfirm !== null}
        onOpenChange={(open) => !open && setCancelConfirm(null)}
        title={cancelConfirm === "delete" ? `Delete draft ${dla.id}?` : `Cancel ${dla.id}?`}
        description={cancelConfirm === "delete" ? "The draft is removed and can't be recovered." : "This request or agreement moves to Cancelled and can't be reversed here."}
        confirmLabel={cancelConfirm === "delete" ? "Delete draft" : "Cancel request"}
        onConfirm={() => {
          const action = cancelConfirm;
          setCancelConfirm(null);
          if (action === "delete") onDeleteDraft();
          else onCancel();
        }}
      />
    </div>
  );
}

export function DlaNotFound({ id }: { id: string }) {
  const roleHref = useRoleHref();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center">
      <h1 className="text-lg font-semibold text-primary">Request not found</h1>
      <p className="max-w-sm text-sm text-balance text-tertiary">There is no request {id}. It may have been deleted, or created in another browser.</p>
      <Button color="link-color" size="sm" href={roleHref(DLA_ROOT)} iconLeading={ArrowNarrowLeft}>
        Back to requests
      </Button>
    </div>
  );
}
