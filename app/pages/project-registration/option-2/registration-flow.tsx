"use client";

// Add Project, option 1 (at /pages/project-registration since 16 Oct 2026; it was the second layout): the three-column
// structure every other screen here uses. Column 1 is
// the primary icon rail, column 2 is the section list (progress + where you are + what needs
// attention), column 3 is the form for the current section. Compared against the first layout (one
// question per card, no rail or sidebar) with the floating options control - see context/decisions/2026-09-25-02-add-project-gets-a-second-layout-at-pages.md.
//
// What changed from the first layout, and why:
// - Related fields share a screen (project name + abstract + dates; owner + contact + role + managers)
//   instead of one question per card, so 14 cards become 5 sections plus one per restriction kind.
// - Column 2 lists every section with its state (current, complete, needs attention, not started),
//   and any section can be opened at any time - the first layout only ever moved forward or back.
// - Required fields explain themselves inline, but only after Continue is pressed with something
//   missing; nothing goes red while a person is still on their first answer.
// - Optional details (permits, targeted species, URI/DOI, limitations) sit in one collapsed
//   accordion instead of a row of "+ Add" buttons, and Review lists what is still missing with a
//   link to each section.
// - Every control is a real DEW component (RadioGroup, Checkbox, Select, TextArea, Accordion); the
//   bespoke choice tiles are gone.
//
// It is version 2 of that layout (the designer, 9 Oct 2026): a short project name with a character limit, one Project
// contacts list with a role per person, focus areas in Method and details, no survey type, one Methodology question
// (Incidental observations, Systematic or Not recorded; Systematic adds each methodology used, one at a time, with its
// note), and the map's Expand dialog. Version 1 was retired on 16 Oct 2026 (the designer: "keep only version 2"), so there
// is no Version tool; its rules stay in sections.ts for the project page's edit form. See sections.ts's `FormVersion`.
//
// The Pre-fill sample content switch on the Prototype tools bar fills every section with sample-content.ts, for showing the
// form to stakeholders, and switching it off puts back what was there. In option 2 it also fills the Datasets step: a workbook and a
// PDF are added to the queue and the acknowledgement is answered (dataset-sample.ts), and switching off takes those files out again.
//
// Same form state, validation rules, restriction editors and success screen as the first layout.
// No backend: "Create project" keeps the project in this browser's localStorage (created-projects-store.ts),
// and the answers are kept as a draft in localStorage as they are given (form-draft-store.ts), so a refresh brings the form back as it was; creating or discarding the project clears it.

import { useState } from "react";
import { useFormDraft } from "@/app/pages/_shared/form-draft-store";
import { deserializeForm, deserializeSet, serializeForm, serializeSet } from "../form-storage";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Trash01 } from "@untitledui/icons";
import { DestructiveModal } from "@/components/application/modals/modal";
import { toast } from "@/components/application/toast/toast";
import { uploadPath } from "@/app/pages/_shared/project-routes";
import { useRoleHref } from "@/lib/use-role-href";
import { useUserRole } from "@/lib/use-user-role";
import { Badge } from "@/components/base/badges/badges";
import { FormPage } from "@/app/pages/_shared/form-page";
import { RestrictedState } from "@/app/pages/_shared/restricted-state";
import { createdProjectHref, saveCreatedProject, type CreatedProject } from "@/app/pages/_shared/created-projects-store";
import { useSampleContent } from "@/app/_prototype-tools/sample-content";
import { sampleAcknowledgement } from "@/app/pages/_shared/dataset-upload/dataset-sample";
import { sampleProjectForm } from "../sample-content";
import { DuplicatePreviousProject } from "../duplicate-project";
import { SuccessScreen } from "../success-screen";
import { initialDataCollection, initialProjectDetails, initialRestrictions } from "../types";
import { SectionFields } from "./form-sections";
import type { DatasetStep } from "../with-dataset/dataset-step";
import { DATASET_FLOW_STEP_TITLES, datasetFlowStep, withDatasetSection } from "../with-dataset/steps";
import { RegistrationProgress } from "./registration-progress";
import { RegistrationShell } from "./registration-shell";
import { ReviewSection } from "./review-section";

/** "Duplicate previous project" is hidden from the Add Project flow for now (designer, 30 Nov 2026). The component stays; set this to true to bring it back. */
const SHOW_DUPLICATE_PREVIOUS = false;
import { isFormValid, isSectionValid, missingFields, sectionMeta, STEP_TITLES, toSavedForm, visibleSections, type FormState, type FormVersion, type SectionId } from "./sections";

const BASE_PATH = "/pages/project-registration";
const version: FormVersion = 2;

// A signed-out visitor: the one restricted state every gated page shows (`RestrictedState`: the line, Log in, Sign up, Go to Home). It was a
// hand-built copy until 11 Nov 2026.
function GuestPrompt() {
  return <RestrictedState title="Sign up to add a project" description="Create a free BioData SA account to start contributing projects to South Australia's biodiversity record." />;
}

/** `datasetStep` (opt-in, option 2: a Datasets step after Method and details) and the route it lives at (`basePath`) are the only differences between the two flows; without them this is option 1, unchanged. */
export function RegistrationFlow({ datasetStep, basePath = BASE_PATH }: { datasetStep?: DatasetStep; basePath?: string } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleHref = useRoleHref();

  // The answers and the sections gone through are a draft that survives a refresh. Option 2's own route (`datasetStep`) keeps its own draft, apart from option 1's.
  const draftKey = datasetStep ? "add-project-with-dataset" : "add-project";
  const draft = useFormDraft<FormState>({
    key: draftKey,
    initial: () => ({ details: initialProjectDetails(), collection: initialDataCollection(), restrictions: initialRestrictions() }),
    encode: serializeForm,
    decode: deserializeForm,
  });
  const visitedDraft = useFormDraft<Set<SectionId>>({ key: `${draftKey}-visited`, initial: () => new Set(), encode: serializeSet, decode: deserializeSet });
  const { value: state, set: setState } = draft;
  const { value: visited, set: setVisited } = visitedDraft;
  const [dirty, setDirty] = useState(false);
  const [attempted, setAttempted] = useState<Set<SectionId>>(new Set());
  // The project once it is created: kept in localStorage, and where "Go to Project" leads.
  const [created, setCreated] = useState<CreatedProject | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  // Bumped when the form is started from a previous project, so fields that keep their own state show the copied answers.
  const [copyKey, setCopyKey] = useState(0);

  const sections = datasetStep ? withDatasetSection(visibleSections(state.restrictions)) : visibleSections(state.restrictions);
  const requested = searchParams.get("section") as SectionId | null;
  const current: SectionId = requested && sections.includes(requested) ? requested : "basics";
  const index = sections.indexOf(current);
  const meta = sectionMeta(current, version);
  // The Dataset step answers for itself; every other section is option 1's rules, and the closing review also needs the dataset step.
  const validOf = (id: SectionId) => (id === "dataset" ? (datasetStep?.valid ?? true) : id === "review" && datasetStep ? isFormValid(state, version) && datasetStep.valid : isSectionValid(id, state, version));
  const missingOf = (id: SectionId) =>
    id === "dataset"
      ? (datasetStep?.missing ?? [])
      : id === "review" && datasetStep
        ? sections.filter((sec) => sec !== "review" && !validOf(sec)).map((sec) => sectionMeta(sec, version).title)
        : missingFields(id, state, version);
  const stepNumber = datasetStep ? datasetFlowStep(current) : meta.step;
  const stepTitle = stepNumber ? (datasetStep ? DATASET_FLOW_STEP_TITLES[stepNumber - 1] : STEP_TITLES[stepNumber as 1 | 2 | 3]) : undefined;

  const update = (next: FormState) => {
    setState(next);
    setDirty(true);
  };
  const mark = (set: Set<SectionId>, id: SectionId) => new Set(set).add(id);

  const goTo = (id: SectionId) => {
    // Moving forward past a section with mandatory details missing is not allowed: the section is
    // marked, its "Details missing" alert appears, and the form stays put. Going back is always free.
    if (sections.indexOf(id) > index && current !== "review" && !validOf(current)) {
      setAttempted((a) => mark(a, current));
      return;
    }
    // Leaving a section counts it as visited, so column 2 can show it as complete.
    setVisited((v) => mark(v, current));
    router.push(roleHref(`${basePath}?section=${id}`));
  };

  const showErrors = attempted.has(current);
  const currentValid = validOf(current);

  const handleContinue = () => {
    if (!currentValid) {
      setAttempted((a) => mark(a, current));
      return;
    }
    setVisited((v) => mark(v, current));
    router.push(roleHref(`${basePath}?section=${sections[index + 1]}`));
  };

  const handleCreate = () => {
    if (!validOf("review")) {
      const missing = sections.filter((id) => id !== "review" && !validOf(id));
      setAttempted((a) => new Set([...a, ...missing]));
      router.push(roleHref(`${basePath}?section=${missing[0]}`));
      return;
    }
    const project = saveCreatedProject(toSavedForm(state, version), role);
    datasetStep?.create(project); // the dataset goes onto the project that was just made
    draft.clear();
    visitedDraft.clear();
    setCreated(project);
  };

  const handleCancel = () => (dirty || draft.restored || datasetStep?.dirty ? setConfirmCancel(true) : router.push(roleHref("/pages/project-list")));
  const handleSaveDraft = () => toast.brand("Draft saved", { description: "Your answers are kept in this browser until you create the project." });

  const role = useUserRole();
  const isGuest = role === "public-user";

  // A fresh key each time the sample goes in or comes out, so fields that keep their own state (the full title's tick,
  // the extent picker's tab) show the new content. Option 2 fills its Datasets step too: the step's answers go in with the
  // project form, and its files are added and taken out as the person's own are.
  const sampleKey = useSampleContent({
    value: { form: state, answers: datasetStep?.sample.answers },
    onChange: (next) => {
      setState(next.form);
      if (next.answers) datasetStep?.sample.setAnswers(next.answers);
      setDirty(true);
    },
    sample: () => ({ form: sampleProjectForm(), answers: datasetStep ? sampleAcknowledgement() : undefined }),
    enabled: !isGuest && !created,
    files: datasetStep?.sample.files,
  });

  const sidebar = isGuest ? (
    <div className="flex flex-col gap-1">
      <p className="font-barlow mb-3 text-xs font-semibold tracking-wide text-quaternary uppercase">Add project</p>
      <p className="px-3 text-sm text-balance text-tertiary">Adding a project needs a BioData SA account. Once you have one, each section of the form is listed here.</p>
    </div>
  ) : (
    (close: () => void) => (
      <RegistrationProgress
        sections={sections}
        current={created ? "review" : current}
        created={!!created}
        state={state}
        visited={created ? new Set(sections) : visited}
        attempted={attempted}
        version={version}
        steps={datasetStep ? DATASET_FLOW_STEP_TITLES.map((title, i) => ({ title, of: (id: SectionId) => datasetFlowStep(id) === i + 1 })) : undefined}
        validOf={datasetStep ? validOf : undefined}
        onSelect={(id) => {
          close();
          if (!created) goTo(id);
        }}
      />
    )
  );

  let main;
  if (isGuest) main = <GuestPrompt />;
  else if (created) {
    main = (
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <SuccessScreen projectName={state.details.shortTitle || "Untitled project"} onGoToProject={() => router.push(roleHref(`${createdProjectHref(created.id)}${datasetStep?.hasFiles ? "&tab=datasets" : ""}`))} onUploadDataset={() => router.push(roleHref(uploadPath(created.id)))} onViewTemplates={() => router.push(roleHref("/pages/template-finder"))} />
      </div>
    );
  } else {
    main = (
      <FormPage
        eyebrow={stepTitle}
        title={meta.title}
        subtitle={meta.description}
        onCancel={handleCancel}
        onSaveDraft={handleSaveDraft}
        onBack={index > 0 ? () => goTo(sections[index - 1]) : undefined}
        problems={
          current === "review"
            ? { items: missingOf("review"), extra: "Use Edit on a row below to fix them." }
            : showErrors && !currentValid
              ? { items: missingOf(current) }
              : undefined
        }
        primaryLabel={current === "review" ? "Create project" : current === "dataset" && datasetStep ? datasetStep.primaryLabel : "Continue"}
        primaryIsContinue={current !== "review"}
        onPrimary={current === "review" ? handleCreate : handleContinue}
      >
        {current === "review" ? (
          <ReviewSection state={state} onEdit={goTo} version={version} dataset={datasetStep ? { title: "Datasets", rows: datasetStep.reviewRows } : undefined} />
        ) : current === "dataset" ? (
          datasetStep?.fields(showErrors)
        ) : (
          <>
            {SHOW_DUPLICATE_PREVIOUS && current === "basics" && !dirty && !datasetStep?.dirty && (
              <DuplicatePreviousProject
                onDuplicate={(form, from) => {
                  setState(form);
                  setDirty(true);
                  setCopyKey((k) => k + 1);
                  toast.brand(`Copied from ${from.code}`, { description: "Give the new project its own name." });
                }}
              />
            )}
            <SectionFields key={`${sampleKey}-${copyKey}-${draft.restored ? "restored" : "new"}`} id={current} state={state} onChange={update} showErrors={showErrors} version={version} />
          </>
        )}
      </FormPage>
    );
  }

  // The last crumb says which project this is: "New project" until it has a name, then the name with a Draft badge (once it is created it is a project, not a draft).
  const projectName = state.details.shortTitle.trim();
  const crumb = projectName ? (
    <span className="inline-flex items-center gap-2">
      {projectName}
      {!created && (
        <Badge size="sm" color="gray">
          Draft
        </Badge>
      )}
    </span>
  ) : (
    "New project"
  );

  return (
    <>
      <RegistrationShell sidebar={sidebar} current={crumb}>{main}</RegistrationShell>
      <DestructiveModal confirmIcon={Trash01} cancelIcon={ArrowLeft}
        isOpen={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Discard this project?"
        description="You have unsaved details. Discard them, or cancel and keep editing."
        confirmLabel="Discard"
        cancelLabel="Cancel & keep editing"
        footerLayout="column"
        onConfirm={() => {
          setConfirmCancel(false);
          draft.clear();
          visitedDraft.clear();
          router.push(roleHref("/pages/project-list"));
        }}
      />
    </>
  );
}
