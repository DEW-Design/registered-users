"use client";

import { useMemo } from "react";
import { useAllProjects, useCreatedProject, createdProjectForm } from "@/app/pages/_shared/created-projects-store";
import { ADELAIDE_HILLS_ID } from "@/app/pages/project-detail/project-seed";
import { registrationRestrictions } from "@/app/pages/project-detail/project-registration-data";
import { restrictionLines } from "@/app/pages/project-registration/step-3-privacy-restrictions";
import { initialRestrictions, type RestrictionsState } from "@/app/pages/project-registration/types";
import type { Dataset } from "@/app/pages/_shared/dataset-upload/dataset-data";

// The restrictions a project has, for the dataset upload to call out and to inherit (the designer, 1 Dec 2026): a project made in this browser has what Add Project saved; the Adelaide Hills sample project has the
// registration it was built from; every other built-in project has no registration here, so it is read as having none (the same reading the project page gives it).
export function useProjectRestrictions(projectId: string): RestrictionsState {
  const { project } = useCreatedProject(projectId);
  return useMemo(() => {
    if (project) return createdProjectForm(project).restrictions;
    if (projectId === ADELAIDE_HILLS_ID) return registrationRestrictions;
    return initialRestrictions();
  }, [project, projectId]);
}

/** The project's status (Draft, Active, Under review, Completed), which says whether its restrictions are under review (the designer, 1 Dec 2026: "we have Project Status"). Active when the project is not in the list. */
export function useProjectStatus(projectId: string): string {
  const all = useAllProjects();
  return all.find((p) => p.id === projectId)?.status ?? "Active";
}

/** The restrictions a dataset is under (the designer, 1 Dec 2026, on the Datasets tab and a dataset's page: "Restrictions are inherited by the child, child restriction never roll up to parent"): every one of its project's, inherited, and
 *  the dataset's own, set when it was uploaded, which stay with the dataset. Each is a label and what it says, as the upload form shows them. */
export function datasetRestrictions(dataset: Pick<Dataset, "restrictionsFrom" | "restrictionLines">, project: RestrictionsState): { inherited: { label: string; value: string }[]; own: { label: string; value: string }[] } {
  return { inherited: restrictionLines(project), own: dataset.restrictionsFrom === "own" ? (dataset.restrictionLines ?? []) : [] };
}

/** The kinds a dataset is under, once each, for a list ("Embargo, Species"): the project's and its own. Nothing when it has none. */
export function datasetRestrictionKinds(dataset: Pick<Dataset, "restrictionsFrom" | "restrictionLines">, project: RestrictionsState): string[] {
  const { inherited, own } = datasetRestrictions(dataset, project);
  return [...new Set([...inherited, ...own].map((l) => l.label))];
}
