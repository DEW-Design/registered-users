"use client";

import { useMemo } from "react";
import type { Dataset } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { useDatasets } from "@/app/pages/_shared/dataset-upload/dataset-store";
import { SAMPLE_DATASETS } from "@/app/pages/_shared/dataset-upload/sample-datasets";

// A permit number belongs to a template upload, a file (the designer, 30 Nov 2026: each file has its own; it was one for the whole upload). The project shows the permit numbers of its datasets, rolled up: each
// number once, in the order the datasets were uploaded, the oldest first (the designer, 19 Nov 2026). A dataset saved with one number for the lot (the sample uploads, and any made before) is read as it is.

/** The permit numbers of a project's datasets, each once, the oldest dataset first. `stored` is the datasets uploaded in this browser; the project's sample uploads are added. */
export function permitNumbersOf(stored: Dataset[], projectId: string): string[] {
  const numbers = [...SAMPLE_DATASETS, ...stored]
    .filter((d) => d.projectId === projectId)
    .sort((a, b) => (a.uploadedAt === b.uploadedAt ? a.id.localeCompare(b.id) : a.uploadedAt.localeCompare(b.uploadedAt)))
    .flatMap((d) => [d.permitNumber, ...d.files.map((f) => f.permitNumber)])
    .map((n) => n?.trim() ?? "")
    .filter(Boolean);
  return [...new Set(numbers)];
}

export function usePermitNumbers(projectId: string): string[] {
  const stored = useDatasets();
  return useMemo(() => permitNumbersOf(stored, projectId), [stored, projectId]);
}
