"use client";

import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { Label } from "@/components/base/input/label";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { NESTED_FIELDS } from "@/app/pages/_shared/nested-fields";
import { FirstNationsFields, RestrictionKindDetails, RestrictionKindsList, shownRestrictionKinds } from "@/app/pages/project-registration/option-2/form-sections";
import { restrictionLines, restrictionLinesWithTreatment } from "@/app/pages/project-registration/step-3-privacy-restrictions";
import { EmbeddedTable } from "@/app/pages/_shared/embedded-table";
import type { RestrictionsState, RestrictionTypeKey } from "@/app/pages/project-registration/types";

// A dataset and its project's restrictions (the designer, 1 Dec 2026): a dataset inherits the project's restrictions or has its own. Before the person confirms that they have reviewed them, the project's are shown, and
// they say whether this dataset follows them or needs others. "Others" asks the same questions Add Project asks (the kinds of restriction, with the statewide species and the nomination, and First Nations
// considerations), so the experience is one (0.9). Nothing here is built for it: the design system's alert, radios and checkboxes, and Add Project's own fields.

export type RestrictionsFrom = "project" | "own";

/** The project's restrictions, said once at the top of the acknowledgement, only when there are some (the designer: "the intention is to call out if there's any"). */
export function ProjectRestrictionsCallout({ project, status }: { project: RestrictionsState; status: string }) {
  const lines = restrictionLines(project);
  if (lines.length === 0) return null;
  return (
    <AlertFullWidth
      contained
      wrap
      color="warning"
      // "Under review" is the project's status (Draft, Active, Under review, Completed): the restrictions are said to be under review only when the project is, and otherwise are said to be in place.
      title={status === "Under review" ? "Your restrictions are currently under review" : "This project has restrictions"}
      description="This project already has the restrictions listed below that will apply to your dataset. Tell us if you have any other dataset-specific sensitivities."
      confirmLabel=""
    />
  );
}

const PROJECT_NONE = "No sensitivities or restrictions: everything in this project is openly available to every BioData SA user.";

/** What the project's restrictions are, as a titled table under the choice (the designer, 1 Dec 2026: "call out the restrictions on the dataset page like this ... It's more obvious that way"; the business, 3 Dec 2026: "a title 'Project
 *  restrictions' and an extra column that says the treatment"): the kind, what it says and its expected treatment. A small embedded table, so the basic table in a bordered container (CONTRACTS 4.2h). */
function ProjectRestrictionRows({ project }: { project: RestrictionsState }) {
  const lines = restrictionLinesWithTreatment(project);
  if (lines.length === 0) return null;
  const rows = lines.map((l) => ({ id: l.label, ...l }));
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-primary">Project restrictions</p>
      <EmbeddedTable
        ariaLabel="Project restrictions"
        columns={[
          { id: "label", label: "Restriction", className: "w-[26%]", isRowHeader: true },
          { id: "value", label: "Details", className: "w-[38%]" },
          { id: "treatment", label: "Expected treatment", className: "w-[36%]" },
        ]}
        rows={rows}
        cell={(r, c) => <span className={c === "label" ? "text-sm font-medium text-primary" : "text-sm text-balance text-tertiary"}>{(c === "label" ? r.label : c === "value" ? r.value : r.treatment) || "Not provided"}</span>}
        minWidth="min-w-[480px]"
        compact
      />
    </div>
  );
}

export function DatasetRestrictions({
  project,
  mode,
  onMode,
  own,
  onOwn,
  showErrors,
}: {
  project: RestrictionsState;
  mode: RestrictionsFrom;
  onMode: (mode: RestrictionsFrom) => void;
  own: RestrictionsState;
  onOwn: (own: RestrictionsState) => void;
  showErrors: boolean;
}) {
  const patch = (p: Partial<RestrictionsState>) => onOwn({ ...own, hasRestrictions: true, ...p });
  const toggle = (key: RestrictionTypeKey, on: boolean) => {
    const enabledTypes = new Set(own.enabledTypes);
    if (on) enabledTypes.add(key);
    else enabledTypes.delete(key);
    patch({ enabledTypes, ...(key === "other" && !on ? { otherRestrictions: "" } : {}), ...(key === "species" && !on ? { speciesCovered: null, speciesOfConcern: [] } : {}) });
  };
  return (
    <RadioGroup aria-label="Restrictions on this dataset" value={mode} onChange={(v) => onMode(v as RestrictionsFrom)}>
      <RadioButton value="project" label="This dataset has no additional restrictions" hint={restrictionLines(project).length === 0 ? PROJECT_NONE : undefined} />
      {restrictionLines(project).length > 0 && (
        // Under its choice, on the guide line, as every group that belongs to a choice is (CONTRACTS 2.19).
        <div className={NESTED_FIELDS}>
          <ProjectRestrictionRows project={project} />
        </div>
      )}
      <RadioButton value="own" label="This dataset has additional sensitivities" hint="Tell us which additional sensitivities apply to this dataset." />
      {mode === "own" && (
        <div className={NESTED_FIELDS}>
          <div className="flex flex-col gap-3">
            <Label id="dataset-kinds">Kinds of restriction</Label>
            <RestrictionKindsList
              enabled={own.enabledTypes}
              onToggle={toggle}
              types={shownRestrictionKinds(own.enabledTypes, "dataset")}
              below={(key) => <RestrictionKindDetails kind={key} r={own} onChange={patch} showErrors={showErrors} where="dataset" inlineEmbargo />}
            />
          </div>
          <div className="flex flex-col gap-3">
            <Label id="dataset-first-nations">
              {/* Underlined as a link with nowhere to go yet (the business, 3 Dec 2026: "we will add some links later"). */}
              <a href="#" onClick={(e) => e.preventDefault()} className="underline underline-offset-2 outline-focus-ring hover:text-brand-secondary focus-visible:outline-2">
                First Nations considerations
              </a>
            </Label>
            <FirstNationsFields r={own} onChange={patch} showErrors={showErrors} />
          </div>
        </div>
      )}
    </RadioGroup>
  );
}
