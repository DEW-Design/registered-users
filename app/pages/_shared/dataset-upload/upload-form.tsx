"use client";

import { useRef, useState } from "react";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { DestructiveModal } from "@/components/application/modals/modal";
import { FormPage } from "@/app/pages/_shared/form-page";
import { AcceptedMethodologiesAlert, methodologyOptions } from "@/app/pages/_shared/dataset-upload/methodology-choice";
import { TemplateUploadCard, type TemplateUpload } from "@/app/pages/_shared/dataset-upload/template-upload";
import { FormRow } from "@/app/pages/_shared/form-row";
import { FormSectionList, FormSidebar, deriveSectionStatus } from "@/app/pages/_shared/form-section-list";
import { useFileQueue } from "@/app/pages/_shared/dataset-upload/upload-dropzone";
import { AcknowledgementRows, emptyAcknowledgement, type Acknowledgement } from "@/app/pages/_shared/dataset-upload/acknowledgement-rows";
import { ProjectRestrictionsCallout, type RestrictionsFrom } from "@/app/pages/_shared/dataset-upload/dataset-restrictions";
import { useProjectRestrictions, useProjectStatus } from "@/app/pages/_shared/dataset-upload/project-restrictions";
import { culturalOf, firstNationsOf, initialRestrictions, type RestrictionsState } from "@/app/pages/project-registration/types";
import { ownRestrictionsMissing, restrictionLines, speciesNeedingNomination, speciesNominationNeeded } from "@/app/pages/project-registration/step-3-privacy-restrictions";
import type { AcceptedMethodology } from "@/app/pages/_shared/dataset-upload/accepted-methodologies";
import {
  emptyUploadDraft,
  isAcceptedFile,
  isSpreadsheet,
  kindOfFiles,
  missingForUpload,
  uploadSectionOrder,
  uploadSections,
  type UploadDraft,
  type UploadSection,
} from "@/app/pages/_shared/dataset-upload/dataset-data";
import { useDatasets } from "@/app/pages/_shared/dataset-upload/dataset-store";
import { describePlace, useDetectedConcepts } from "@/app/pages/_shared/dataset-upload/custom-concepts";
import { CustomConceptRows } from "@/app/pages/_shared/dataset-upload/custom-concepts-views";
import { sampleAcknowledgement, sampleDatasetFiles } from "@/app/pages/_shared/dataset-upload/dataset-sample";
import { useFormDraft } from "@/app/pages/_shared/form-draft-store";
import { useSampleContent } from "@/app/_prototype-tools/sample-content";
import { ArrowLeft, Plus, Trash01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";

// The upload-dataset form, fitted from the wireframe (Figma YMproGZfrFB5jUqPHPxMhk node 67:33213)
// into the shared form pattern (FormPage, sections in column 2, CONTRACTS 4.1). The wireframe's one
// screen becomes two sections: Upload files (instructions, the drop area and queue, the recommended
// templates) and Data upload acknowledgement (licence, First Nations, privacy),
// ending in "Confirm and upload". Departures from the wireframe, on purpose:
//   - the three "select one" groups are radio buttons, not checkboxes (a checkbox lets two be ticked);
//   - there is no Save draft: a draft has nothing to save before validation (the workflow sheet's
//     "Save draft" comes after validation passes);
//   - the templates have no images or downloads, because there are no template files yet.
// Only the standard templates are uploaded here, so only spreadsheets are taken (the designer, 30 Nov 2026: tranche 2 is "uploading attachments in this step", and "Adding only templates here").
// Unstructured data (PDFs, images, Word, audio, video: 10 MB each) was added in the same queue until then, and the queue, `kindOfFiles` and the unstructured run still handle it for when it returns.
// Mandatory details block Continue for the section being left, never ahead of it.
// The Pre-fill sample content switch on the Prototype tools bar adds a real workbook (with columns the vocabularies do not have, so the Custom concepts
// section shows) and a PDF, and answers the acknowledgement down its fullest branch (dataset-sample.ts). Switching it off takes those files out again.
// The Custom concepts section has nothing to decide before the upload: it lists the columns, and a BioData admin approves each one afterwards.

// Template uploads only at this stage (the designer, 30 Nov 2026: "tweak the wording to reflect that we're accepting template uploads only at this stage"). The third line, that PDFs, images, Word, audio and
// video can be added too, is tranche 2 and is not shown.
export function UploadForm({
  project,
  accepted = [],
  onCancel,
  onSubmit,
}: {
  project: { id: string; code: string; name: string };
  /** The methodologies the project accepts, from its registration: said before the files are added. None is nothing to say. */
  accepted?: AcceptedMethodology[];
  onCancel: () => void;
  onSubmit: (draft: UploadDraft) => void;
}) {
  useDatasets(); // loads the saved datasets before this one is added
  const queue = useFileQueue("spreadsheets");
  // The answers, the section and the sections gone through are a draft for this project that survives a refresh (form-draft-store.ts). The files are not kept: a file
  // cannot be stored, so after a refresh they are added again.
  const saved = useFormDraft<{ answers: Acknowledgement; section: UploadSection; visited: UploadSection[] }>({
    key: `upload-dataset:${project.id}`,
    initial: () => ({ answers: emptyAcknowledgement, section: "files", visited: [] }),
    encode: JSON.stringify,
    decode: (raw) => ({ ...{ answers: emptyAcknowledgement, section: "files" as UploadSection, visited: [] }, ...JSON.parse(raw) }),
  });
  const { answers, section, visited: visitedList } = saved.value;
  const visited = new Set(visitedList);
  const setAnswers = (next: React.SetStateAction<Acknowledgement>) => saved.set((d) => ({ ...d, answers: typeof next === "function" ? next(d.answers) : next }));
  const setSection = (next: UploadSection) => saved.set((d) => ({ ...d, section: next }));
  const [blocked, setBlocked] = useState<Set<UploadSection>>(new Set());
  const [submitPressed, setSubmitPressed] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const update = (change: Partial<typeof answers>) => setAnswers((a) => ({ ...a, ...change }));
  // The methodologies the project accepts, one list. The files are added as template uploads (`TemplateUploadCard`): each has its methodology (with only one, it is the answer without being asked) and its own
  // permit number and URI or DOI, so two uploaded together have two sets (the designer, 30 Nov 2026). Files dropped together become one template upload each. The queue keeps the files; each carries the
  // `slot` of the upload it was added to. The Pre-fill sample sets the first methodology on the file it adds.
  const methodologies = methodologyOptions(accepted);
  const keys = useRef(1);
  const blank = (over: Partial<TemplateUpload> = {}): TemplateUpload => ({ key: `upload-${keys.current++}`, permitNumber: "", uriDoi: "", ...over });
  const [uploads, setUploads] = useState<TemplateUpload[]>(() => [{ key: "upload-0", permitNumber: "", uriDoi: "" }]);
  const changeUpload = (key: string, change: Partial<TemplateUpload>) => setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...change } : u)));
  const fileOf = (key: string) => queue.files.find((f) => f.slot === key);
  const addToUpload = (incoming: File[], key: string, methodology?: string) => {
    const taken = incoming.filter((f) => isAcceptedFile(f.name, "spreadsheets"));
    if (taken.length === 0) return queue.add(incoming);
    const more = taken.slice(1).map(() => blank(methodology ? { methodology } : {}));
    setUploads((list) => [...list.map((u) => (u.key === key && methodology && !u.methodology ? { ...u, methodology } : u)), ...more]);
    queue.add(incoming, [key, ...more.map((u) => u.key)]);
  };
  const removeUpload = (key: string) => {
    const file = fileOf(key);
    if (file) queue.remove(file.id);
    setUploads((list) => (list.length > 1 ? list.filter((u) => u.key !== key) : list.map((u) => (u.key === key ? { key, permitNumber: "", uriDoi: "" } : u))));
  };
  const methodologyOfFile = (slot?: string) => uploads.find((u) => u.key === slot)?.methodology ?? (methodologies.length === 1 ? methodologies[0].name : undefined);
  // The Pre-fill sample content switch (Prototype tools): a workbook with custom concepts, and every acknowledgement answer down its fullest branch.
  useSampleContent({
    value: answers,
    onChange: setAnswers,
    sample: sampleAcknowledgement,
    files: {
      sample: async () => (await sampleDatasetFiles()).filter((f) => isSpreadsheet(f.name)),
      add: (files: File[]) => addToUpload(files, (uploads.find((u) => !fileOf(u.key)) ?? uploads[0]).key, methodologies[0]?.name),
      remove: (names: string[]) => {
        const slots = queue.files.filter((f) => names.includes(f.name)).map((f) => f.slot);
        queue.removeByName(names);
        setUploads((list) => (list.filter((u) => !slots.includes(u.key)).length > 0 ? list.filter((u) => !slots.includes(u.key)) : [blank()]));
      },
    },
  });
  // The project's restrictions, and whether this dataset follows them or has its own (the designer, 1 Dec 2026). A dataset's own restrictions are kept here, not in the draft that survives a refresh: they hold dates and a set, which that draft cannot.
  const projectRestrictions = useProjectRestrictions(project.id);
  const projectStatus = useProjectStatus(project.id);
  const [restrictionsFrom, setRestrictionsFrom] = useState<RestrictionsFrom>("project");
  const [ownRestrictions, setOwnRestrictions] = useState<RestrictionsState>(() => ({ ...initialRestrictions(), hasRestrictions: true }));
  const effective = restrictionsFrom === "own" ? ownRestrictions : projectRestrictions;
  const effectiveFirstNations = firstNationsOf(effective);
  const effectiveAuthority = effectiveFirstNations === "authorised" ? (effective.iiaReference ?? "").trim() : effectiveFirstNations === "restricted" ? culturalOf(effective).authority.trim() : "";
  const draft: UploadDraft = { ...emptyUploadDraft, ...answers, licence: "ccby", firstNations: effectiveFirstNations, iiaReference: effectiveAuthority, restrictionsFrom, ...(restrictionsFrom === "own" ? { restrictionLines: restrictionLines(ownRestrictions), speciesNominationNeeded: speciesNominationNeeded(ownRestrictions), nominationSpecies: speciesNeedingNomination(ownRestrictions) } : {}), ...(kindOfFiles(queue.files) === "unstructured" ? { kind: "unstructured" as const } : {}), files: queue.files.filter((f) => f.status === "complete").map((f) => { const u = uploads.find((x) => x.key === f.slot); const methodology = methodologyOfFile(f.slot); return { name: f.name, size: f.size, ...(f.sheets ? { sheets: f.sheets } : {}), ...(methodology ? { methodology } : {}), ...(u?.permitNumber.trim() ? { permitNumber: u.permitNumber.trim() } : {}), ...(u?.uriDoi.trim() ? { uriDoi: u.uriDoi.trim() } : {}) }; }) };
  const missing = missingForUpload(draft, queue.uploading, methodologies.length > 0, restrictionsFrom === "own" ? ownRestrictionsMissing(ownRestrictions) : []);
  // Columns the controlled vocabularies do not have: a section of their own while there are some, and none when there are not.
  const detected = useDetectedConcepts(draft.files);
  const order = uploadSectionOrder(detected.length > 0);
  const index = Math.max(0, order.indexOf(section));
  const isLast = index === order.length - 1;
  const showErrors = (id: UploadSection) => submitPressed || blocked.has(id);
  const dirty = saved.restored || queue.files.length > 0 || restrictionsFrom === "own" || answers.privacyConfirmed;

  const goTo = (next: UploadSection) => {
    saved.set((d) => ({ ...d, visited: [...new Set([...d.visited, d.section])], section: next }));
  };
  // Continue, and jumping ahead in column 2, refuse to leave a section with mandatory details missing.
  const proceed = (next: UploadSection) => {
    if (order.indexOf(next) > index && missing[section].length > 0) {
      setBlocked((b) => new Set(b).add(section));
      return;
    }
    goTo(next);
  };

  const submit = () => {
    setSubmitPressed(true);
    const first = order.find((id) => missing[id].length > 0);
    if (first) {
      setSection(first);
      return;
    }
    saved.clear();
    onSubmit(draft);
  };

  const sectionItems = order.map((id) => ({
    id,
    title: uploadSections[id].title,
    status: deriveSectionStatus({ isCurrent: id === section, isValid: missing[id].length === 0, visited: visited.has(id), attempted: showErrors(id) }),
    detail: showErrors(id) && missing[id].length > 0 && id !== section ? `${missing[id].length} to fix` : undefined,
  }));

  const problems = showErrors(section) ? missing[section] : [];
  const ack = showErrors("acknowledgement");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <FormSidebar>
        <FormSectionList
          heading="Upload dataset"
          groups={[{ sections: sectionItems }]}
          progress={{ done: sectionItems.filter((i) => i.status === "complete").length, total: order.length }}
          onSelect={(id) => proceed(id as UploadSection)}
        />
      </FormSidebar>

      <FormPage
        eyebrow={`${project.name} - Step ${index + 1} of ${order.length}`}
        title={uploadSections[section].title}
        subtitle={uploadSections[section].description}
        onCancel={() => (dirty ? setConfirmDiscard(true) : onCancel())}
        onBack={index > 0 ? () => goTo(order[index - 1]) : undefined}
        problems={problems.length ? { items: problems } : undefined}
        primaryLabel={isLast ? "Confirm and upload" : "Continue"}
        primaryIsContinue
        onPrimary={isLast ? submit : () => proceed(order[index + 1])}
      >
        {section === "files" && (
          <>
            <FormRow title="Dataset files" required description="One filled-in template for each methodology you collected data with." error={queue.rejectedMessage}>
              {/* What used to be the "Before you start" row (two numbered lines): that only Excel files are taken is said by the drop area; that the data must be in one of our templates, and which methodologies the project
                  accepts, is this alert. The numbered steps are in each card (the designer, 1 Dec 2026). */}
              <AcceptedMethodologiesAlert options={methodologies} />
              {uploads.map((u, i) => (
                <TemplateUploadCard
                  key={u.key}
                  number={i + 1}
                  count={uploads.length}
                  upload={u}
                  methodologies={methodologies}
                  file={fileOf(u.key)}
                  showErrors={showErrors("files")}
                  onChange={(change) => changeUpload(u.key, change)}
                  onAdd={(files) => addToUpload(files, u.key)}
                  onRemoveFile={queue.remove}
                  onRemove={() => removeUpload(u.key)}
                />
              ))}
              {showErrors("files") && queue.files.length === 0 && <p className="text-sm text-error-primary">Add your filled-in template to continue</p>}
              <Button color="link-color" size="sm" iconLeading={Plus} className="w-max" onClick={() => setUploads((list) => [...list, blank()])}>
                Upload another template
              </Button>
            </FormRow>
          </>
        )}

        {section === "custom" && (
          <>
            <div className="mb-6">
              <AlertFullWidth
                contained
                wrap
                color="brand"
                title="What happens next"
                description="Your data uploads as usual. A BioData admin approves or declines each concept. Until then it shows as Awaiting approval under the upload on the project's Datasets page."
                confirmLabel=""
              />
            </div>
            <FormRow title="Columns to approve">
              <CustomConceptRows
                label="Custom concepts in your files"
                rows={detected.map((d) => ({ key: d.key, name: d.name, where: describePlace(d.places, draft.files.length > 1) }))}
              />
            </FormRow>
          </>
        )}

        {section === "acknowledgement" && (
          <>
            {/* The project's restrictions, called out when it has any (the designer, 1 Dec 2026: "the intention is to call out if there's any"); the row below asks whether they apply to this dataset. */}
            <div className="mb-6 empty:hidden">
              <ProjectRestrictionsCallout project={projectRestrictions} status={projectStatus} />
            </div>
            <AcknowledgementRows
              answers={answers}
              update={update}
              showErrors={ack}
              restrictions={{
                project: projectRestrictions,
                mode: restrictionsFrom,
                onMode: setRestrictionsFrom,
                own: ownRestrictions,
                onOwn: setOwnRestrictions,
                showErrors: ack,
              }}
            />
          </>
        )}
      </FormPage>

      <DestructiveModal confirmIcon={Trash01} cancelIcon={ArrowLeft}
        isOpen={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard this upload?"
        description="The files you added and the details you entered will be lost."
        confirmLabel="Discard upload"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          saved.clear();
          onCancel();
        }}
      />
    </div>
  );
}
