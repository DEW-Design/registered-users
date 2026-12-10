"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { browserStorage, useRehydrate } from "@/app/pages/_shared/zustand-persist";
import { CURRENT_USER_NAME } from "@/app/pages/_shared/agreement-scope";
import { todayIso } from "@/app/pages/_shared/dla/dla-data";
import type { Outcome } from "@/app/pages/_shared/dataset-upload/ingestion";
import type { Dataset, DatasetStatus, UploadDraft } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { customConceptActions } from "@/app/pages/_shared/dataset-upload/custom-concepts";
import { SAMPLE_DATASETS } from "@/app/pages/_shared/dataset-upload/sample-datasets";
import { currentEmbargoSummary } from "@/app/pages/project-registration/data";

// Datasets (uploads to a project) in a zustand store persisted to localStorage, the same client-only
// persistence as DSA, DLA and nominations (see zustand-persist.ts). Only the files' names and sizes
// are kept, never their contents (and the headings of each sheet, which say which columns are custom
// concepts, see custom-concepts.ts). Uploading creates a dataset at "File uploaded" (staged, waiting
// for pre-flight validation); the transitions after that arrive with the validation work.

interface DatasetStoreState {
  datasets: Dataset[];
  /** Datasets a BioData Admin has approved, by dataset id. Kept beside the datasets, not in them, because the project's sample uploads
   *  are not stored and a stored upload's status is read from its run: an approval has to win over both. */
  approvals: Record<string, { at: string; by: string }>;
}

const useDatasetStore = create<DatasetStoreState>()(
  persist(() => ({ datasets: [] as Dataset[], approvals: {} as DatasetStoreState["approvals"] }), {
    name: "biodata-datasets",
    // 1: a dataset's own embargo line is saved as text, in the embargo types of the day; one saved before the four types (1 Dec 2026) is read in today's words (data.ts `currentEmbargoSummary`).
    // 2: its First Nations line is saved as text too, and the option that read "Restricted - subject to Indigenous Information Authority (IIA) conditions" is "IIA approved restriction" (3 Dec 2026); a saved line is read in the new words.
    version: 2,
    migrate: (persisted) => {
      const state = persisted as DatasetStoreState;
      return {
        ...state,
        datasets: (state.datasets ?? []).map((d) =>
          d.restrictionLines
            ? {
                ...d,
                restrictionLines: d.restrictionLines.map((line) =>
                  line.label === "Embargo"
                    ? { ...line, value: currentEmbargoSummary(line.value) }
                    : line.label === "First Nations considerations"
                      ? { ...line, value: line.value.replace("Restricted - subject to Indigenous Information Authority (IIA) conditions", "IIA approved restriction") }
                      : line,
                ),
              }
            : d,
        ),
      };
    },
    storage: createJSONStorage(browserStorage),
    skipHydration: true,
  }),
);

/** Every dataset. Call it on any screen that will add one, so the saved list is loaded first and an
 *  upload never overwrites it. */
export function useDatasets(): Dataset[] {
  useRehydrate(useDatasetStore);
  return useDatasetStore((s) => s.datasets);
}

/** The sample uploads and the ones uploaded in this browser, each id once: a dataset saved under an id a sample or another upload already has (a store written before ids counted the samples) would otherwise be two rows with one key. */
export function withSampleDatasets(stored: Dataset[]): Dataset[] {
  const seen = new Set<string>();
  return [...SAMPLE_DATASETS, ...stored].filter((d) => !seen.has(d.id) && !!seen.add(d.id));
}

/** Who approved which datasets, so a dataset's page and its list read the same status. */
export function useDatasetApprovals(): DatasetStoreState["approvals"] {
  return useDatasetStore((s) => s.approvals);
}

/** A BioData Admin approves a dataset that is under review. Recorded as the person who did it, on today's date. */
export function approveDataset(id: string): void {
  useDatasetStore.setState((s) => ({ approvals: { ...s.approvals, [id]: { at: todayIso(), by: CURRENT_USER_NAME } } }));
}

/** The next id, after every one in use: the uploads in this browser and the project's sample datasets, which are listed beside them. */
function nextDatasetId(existing: Dataset[]): string {
  const year = new Date().getFullYear();
  const prefix = `DS-${year}-`;
  const max = [...SAMPLE_DATASETS, ...existing].reduce((n, d) => (d.id.startsWith(prefix) ? Math.max(n, Number(d.id.slice(prefix.length)) || 0) : n), 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

/** Stage a dataset for validation. The draft must be complete (the form guarantees it). */
export function addDataset(project: { id: string; code: string }, draft: UploadDraft): Dataset {
  const existing = useDatasetStore.getState().datasets;
  const now = todayIso();
  const dataset: Dataset = {
    id: nextDatasetId(existing),
    projectId: project.id,
    projectCode: project.code,
    files: draft.files,
    ...(draft.kind ? { kind: draft.kind } : {}),
    licence: draft.licence as Dataset["licence"],
    firstNations: draft.firstNations as Dataset["firstNations"],
    ...(draft.iiaReference.trim() ? { iiaReference: draft.iiaReference.trim() } : {}),
    ...(draft.permitNumber.trim() ? { permitNumber: draft.permitNumber.trim() } : {}),
    ...(draft.uriDoi.trim() ? { uriDoi: draft.uriDoi.trim() } : {}),
    ...(draft.restrictionsFrom ? { restrictionsFrom: draft.restrictionsFrom } : {}),
    ...(draft.restrictionsFrom === "own" && draft.restrictionLines?.length ? { restrictionLines: draft.restrictionLines } : {}),
    ...(draft.restrictionsFrom === "own" && draft.speciesNominationNeeded ? { speciesNominationNeeded: true, ...(draft.nominationSpecies?.length ? { nominationSpecies: draft.nominationSpecies } : {}) } : {}),
    status: "file_uploaded",
    uploadedBy: CURRENT_USER_NAME,
    uploadedAt: now,
    history: [{ status: "file_uploaded", at: now, by: CURRENT_USER_NAME }],
    // Ingestion starts as soon as the files are in. It succeeds unless the preview control says otherwise.
    ingestion: { outcome: "success", startedAt: Date.now() },
  };
  useDatasetStore.setState({ datasets: [...existing, dataset] });
  // Columns the controlled vocabularies do not have go to a BioData admin for approval; the upload goes ahead.
  customConceptActions.submit(dataset);
  return dataset;
}

/** Run a dataset's ingestion again, ending the way `outcome` says. Used by "Try again" (a fault on
 *  our side succeeds the second time) and by the preview control that sets how ingestion ends. */
export function restartIngestion(id: string, outcome: Outcome): void {
  useDatasetStore.setState((s) => ({
    datasets: s.datasets.map((d) => (d.id === id ? { ...d, ingestion: { outcome, startedAt: Date.now() } } : d)),
  }));
}

/** Move a dataset to a new workflow status, recording it in its history. Does nothing if it is already there. */
export function setDatasetStatus(id: string, status: DatasetStatus): void {
  useDatasetStore.setState((s) => ({
    datasets: s.datasets.map((d) =>
      d.id === id && d.status !== status ? { ...d, status, history: [...d.history, { status, at: todayIso(), by: "System" }] } : d,
    ),
  }));
}
