"use client";

import type { ReactNode } from "react";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { FormRow } from "@/app/pages/_shared/form-row";
import { DatasetRestrictions, type RestrictionsFrom } from "@/app/pages/_shared/dataset-upload/dataset-restrictions";
import type { RestrictionsState } from "@/app/pages/project-registration/types";
import {
  dataLicenceOptions,
  firstNationsOptions,
  needsIiaReference,
  type FirstNationsConsideration,
  type UploadDraft,
} from "@/app/pages/_shared/dataset-upload/dataset-data";

// What a person agrees to when they upload a dataset: its licence, the First Nations
// considerations (with the approving authority when there are some) and the privacy and restriction confirmation. The rows of
// the upload form's "Data upload acknowledgement" section (Figma YMproGZfrFB5jUqPHPxMhk node 67:33213), taken out of it so that
// a dataset added while a project is being created asks exactly the same questions in exactly the same words (0.9). The line
// under the privacy confirmation says where the project's own restrictions are, which is different in each place, so the caller gives it.
//
// 1 Dec 2026 (the designer): the licence is not chosen: every dataset is delivered under the department's CC-BY licence, so it is one ticked, disabled checkbox under an alert that says so (the alert first, the designer, 1 Dec 2026: "let's have the alert above the CC-BY checkbox"). And on the upload form the
// privacy row asks whether the dataset follows the project's restrictions or has its own, before the person confirms (`restrictions`).

export type Acknowledgement = Omit<UploadDraft, "files" | "kind">;

export const emptyAcknowledgement: Acknowledgement = { licence: "ccby", firstNations: "", iiaReference: "", permitNumber: "", uriDoi: "", privacyConfirmed: false };

export function AcknowledgementRows({
  answers,
  update,
  showErrors,
  privacyNote,
  restrictions,
}: {
  answers: Acknowledgement;
  update: (change: Partial<Acknowledgement>) => void;
  showErrors: boolean;
  /** The sentence under the confirmation, on where this project's own privacy and restrictions are set. */
  privacyNote?: ReactNode;
  /** The upload form gives the project's restrictions, and the row asks whether the dataset follows them or has its own; the First Nations row then goes (it is part of "its own"). Without it (a dataset added while a project is being created, whose restrictions are asked after the datasets) the rows are as they were. */
  restrictions?: { project: RestrictionsState; mode: RestrictionsFrom; onMode: (mode: RestrictionsFrom) => void; own: RestrictionsState; onOwn: (own: RestrictionsState) => void; showErrors: boolean };
}) {
  return (
    <>
      <FormRow title="Data licence" required description="The default for BioData SA data.">
        <AlertFullWidth contained wrap color="brand" title="Data will be delivered under the department's CC-BY licence." description={undefined} confirmLabel="" />
        <Checkbox size="sm" label={dataLicenceOptions.find((o) => o.id === "ccby")?.label} isSelected isDisabled />
      </FormRow>
      {!restrictions && (
        <FormRow title="First Nations considerations" titleLink required description="Select one." error={showErrors && !answers.firstNations ? "Select a First Nations consideration" : undefined}>
          <RadioGroup
            aria-label="First Nations considerations"
            value={answers.firstNations}
            onChange={(v) => update({ firstNations: v as FirstNationsConsideration, ...(needsIiaReference(v as FirstNationsConsideration) ? {} : { iiaReference: "" }) })}
          >
            {firstNationsOptions.map((o) => (
              <RadioButton key={o.id} value={o.id} label={o.label} />
            ))}
          </RadioGroup>
          {needsIiaReference(answers.firstNations) && (
            <div className="flex flex-col gap-3 pl-6">
              <p className="text-sm text-balance text-tertiary">
                <span className="font-medium text-secondary">Authorised or Restricted is selected.</span> Please specify the approving authority.
              </p>
              <Input
                label="Indigenous Information Authority (IIA) name"
                isRequired
                placeholder="The authority that cleared this data"
                value={answers.iiaReference}
                isInvalid={showErrors && !answers.iiaReference.trim()}
                hint={showErrors && !answers.iiaReference.trim() ? "Enter the authority's name" : undefined}
                onChange={(v) => update({ iiaReference: v })}
              />
            </div>
          )}
        </FormRow>
      )}
      <FormRow
        title="Privacy and restriction"
        required
        description={restrictions ? "Check the restrictions this dataset will be under." : undefined}
        error={showErrors && !answers.privacyConfirmed ? "Confirm you have reviewed the data licence, sensitivities and restrictions" : undefined}
      >
        {restrictions && (
          <DatasetRestrictions project={restrictions.project} mode={restrictions.mode} onMode={restrictions.onMode} own={restrictions.own} onOwn={restrictions.onOwn} showErrors={restrictions.showErrors} />
        )}
        {/* The declaration is a separate act from choosing where the restrictions come from (the designer, 1 Dec 2026: "separate out the radio buttons and the declaration checkbox ... visually too close"): a rule and room above it, where there are choices above it. */}
        <div className={restrictions ? "mt-2 border-t border-secondary pt-6" : undefined}>
          <Checkbox
            isSelected={answers.privacyConfirmed}
            onChange={(v) => update({ privacyConfirmed: v })}
            label="I confirm that I have reviewed the data licence, sensitivities and restrictions for this dataset and have read the BioData SA terms and conditions."
          />
        </div>
        {privacyNote}
      </FormRow>
    </>
  );
}
