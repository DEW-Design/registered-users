"use client";

import type { ReactNode } from "react";
import { BarChart01, Download01 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { toast } from "@/components/application/toast/toast";

// Column 2's "Actions" group, folded into the real DSA/DLA shells from /proto/collection-sidebar's
// own "Actions" baseline (see context/decisions/2026-09-24-05-proto-collection-sidebar-s-actions-group-and-its.md) - Export CSV and Create report, below the status list.
// Shared between dsa-shell.tsx/dla-shell.tsx since the wrapper/label/button styling and the
// "Create report" action are identical either way; each shell still supplies its own CSV export
// (the columns genuinely differ between an agreement and a request).

/** `preamble` is any rows that sit above the column headings (a report's title and parameters), then one blank row; none by default. */
export function downloadCsv(filename: string, header: string[], rows: string[][], preamble: string[][] = []) {
  const csv = [...(preamble.length > 0 ? [...preamble, []] : []), header, ...rows].map((line) => line.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** A real .xlsx workbook with one sheet, the header row then the rows. The spreadsheet library is loaded when it is first needed. */
export async function downloadXlsx(filename: string, header: string[], rows: string[][], preamble: string[][] = []) {
  const { utils, writeFile } = await import("xlsx");
  const book = utils.book_new();
  utils.book_append_sheet(book, utils.aoa_to_sheet([...(preamble.length > 0 ? [...preamble, []] : []), header, ...rows]), "Report");
  writeFile(book, filename);
}

const actionRowClassName =
  "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm font-semibold text-quaternary outline-focus-ring transition-colors duration-100 ease-linear hover:bg-tertiary hover:text-primary focus-visible:outline-2";

export function ActionRow({ icon: Icon, children, onClick }: { icon: typeof Download01; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={actionRowClassName}>
      <Icon className="size-4 shrink-0" />
      {children}
    </button>
  );
}

function CreateReportButton({ onClick }: { onClick?: () => void }) {
  return (
    <ActionRow
      icon={BarChart01}
      onClick={onClick ?? (() => toast.brand("Reports aren't wired up yet", { description: "Reports can't be generated in this preview yet." }))}
    >
      Create report
    </ActionRow>
  );
}

/**
 * The whole "Actions" group - a label, Export CSV (via `onExportCsv`), and Create report. Matches
 * `StatusNav`'s own structure exactly (`flex flex-col gap-1` wrapper + a `mb-3`, unpadded label),
 * not just the label's own margin - the wrapper needs the same `gap-1` too, since `StatusNav`'s
 * label-to-first-row gap is actually `gap-1` (4px) plus the label's `mb-3` (12px) = 16px, not
 * `mb-3` alone. Copying only the margin without the wrapper's gap left this group's own label-to-
 * button gap at 12px against the status list's 16px - flagged directly by the user off a
 * screenshot as inconsistent. The same `gap-1` also makes the Export CSV/Create report rows match
 * the status list's own row-to-row spacing, not just the top gap.
 */
export function ActionsGroup({ onExportCsv, onCreateReport, children, showCreateReport = true, withTopRule = true }: { onExportCsv: () => void; /** Replaces Create report's default "not wired up" toast (a guest's sign-up invite, for example). */ onCreateReport?: () => void; /** Off when the group is the first thing in the column. */ withTopRule?: boolean; /** Extra rows shown first, e.g. the Projects page's "Upload dataset". */ children?: ReactNode; showCreateReport?: boolean }) {
  return (
    <div className={cx("flex flex-col gap-1", withTopRule && "mt-4 border-t border-secondary pt-4")}>
      <p className="font-barlow mb-3 text-xs font-semibold tracking-wide text-quaternary uppercase">Actions</p>
      {children}
      <ActionRow icon={Download01} onClick={onExportCsv}>
        Export CSV
      </ActionRow>
      {showCreateReport && <CreateReportButton onClick={onCreateReport} />}
    </div>
  );
}
