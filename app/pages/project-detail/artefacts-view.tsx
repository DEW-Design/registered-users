"use client";

// VERSION 3: the Attachments tab (it was "Artefacts and attachments" until 20 Nov 2026). Only what is attached to a record's fields in Survey
// records shows here (field-notes-store.ts is the source). Two views of the same list, switched with the
// same control as the records' Tree / Table switch: Cards (the file tiles) and Table (one row per file,
// sortable, paginated). Search and a Type filter sit in the standard collection toolbar (CONTRACTS
// 4.2c), with the view switch at its right end, where the records' switch sits. A card or a row opens the file in the viewer; "Go to record" goes to the record it belongs to.

import { createElement, useMemo, useState } from "react";
import {
  ToggleButton,
  ToggleButtonGroup,
  type SortDescriptor,
} from "react-aria-components";
import {
  ArrowNarrowRight,
  CheckCircle,
  LayoutGrid01,
  Paperclip,
  Table as TableIcon,
  Tag01,
  Upload01,
  XCircle,
} from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { toast } from "@/components/application/toast/toast";
import { Table, TableCard } from "@/components/application/table/table";
import {
  ArtefactTile,
  ReviewTag,
  artefactTypeMeta,
  type Artefact,
} from "@/app/pages/_shared/artefact-lightbox";
import { RejectModal } from "@/app/pages/_shared/agreement-modals";
import { isBiodataAdmin } from "@/lib/user-role";
import { useUserRole } from "@/lib/use-user-role";
import { useCurrentUserName } from "./field-notes";
import { PROJECT_FIELD_KEY, fieldNotesActions, type FieldFile } from "./field-notes-store";
import type { ProjectMeta } from "./project-seed";
import type { SurveyRecord } from "./survey-data";
import { type FilterSection, useListFilter } from "@/app/pages/_shared/list-filter";
import { AttributeFilterChips } from "@/app/pages/_shared/attribute-filter";
import { FilterMenu } from "@/app/pages/_shared/filter-menu";
import { ToolbarSearch } from "@/app/pages/_shared/toolbar-search";
import { ListEmptyState } from "@/app/pages/_shared/list-empty-state";
import { cx } from "@/utils/cx";
import { segmentClass, segmentTrayClass } from "./segmented";

/** `addedBy` is who attached it; `creator` (the viewer's Creator) is who made it, which the bulk upload template can give. */
export type FieldArtefact = Artefact & { recordId: string; fieldKey: string; addedBy: string };

/** A file attached to a record's field, shaped for the artefact viewer. What the bulk upload template gave (`file.meta`) wins over the defaults. */
// Sample pictures for the sample image attachments, from the species photos already in public/ (a bandicoot for the pouch check, a grass tree for the photopoint). A file with no entry here, or one a person uploads, keeps the file-type icon until it has a real picture; the Fairywren sample has none because there is no fairywren photo to use (0.3).
const SAMPLE_PREVIEWS: Record<string, string> = {
  "Pouch check photo.jpg": "/pages/species/isoodon-obesulus-2.jpg",
  "Photopoint PP-0192, Oct 2025.jpg": "/pages/species/xanthorrhoea-semiplana.jpg",
};

export function fieldArtefact(
  { recordId, key, file }: { recordId: string; key: string; file: FieldFile },
  rec: Pick<SurveyRecord, "name" | "code"> & { type: string },
  meta: ProjectMeta,
): FieldArtefact {
  const field = key.slice(key.indexOf(":") + 1);
  // On the project as a whole: no field to name.
  const onProject = key === PROJECT_FIELD_KEY;
  const m = file.meta ?? {};
  return {
    fieldKey: key,
    id: file.id,
    recordId,
    addedBy: file.addedBy,
    title: file.name,
    type: file.kind,
    size: file.size || "Link",
    recordLabel: onProject ? rec.name : `${rec.name}, ${field}`,
    metaTitle: m.title ?? file.name,
    created: m.created ?? file.date,
    creator: m.creator ?? file.addedBy,
    objectId: `${meta.objectPrefix}:${rec.code}:${file.id.toUpperCase()}`,
    description: `${m.description ? `${m.description.replace(/([^.!?])$/, "$1.")} ` : ""}${onProject ? `Attached to the project ${rec.code}, ${rec.name}.` : `Attached to "${field}" on ${rec.type} ${rec.code}, ${rec.name}.`}${file.review?.status === "rejected" ? ` Rejected by ${file.review.by}: ${file.review.reason}` : ""}`,
    review: file.review,
    previewSrc: file.kind === "image" ? SAMPLE_PREVIEWS[file.name] : undefined,
    format: { image: "image/jpeg", pdf: "application/pdf", spreadsheet: "application/vnd.ms-excel", video: "video/mp4", link: "text/uri-list" }[file.kind],
    identifierUrl: file.url ?? "https://data.environment.sa.gov.au",
    licenseUrl: m.licence === "cc0" ? "https://creativecommons.org/publicdomain/zero/1.0/" : "https://creativecommons.org/licenses/by/4.0/",
    publisher: m.publisher ?? meta.publisher,
    rightsHolder: m.rightsHolder ?? m.publisher ?? meta.publisher,
    dcType: { image: "StillImage", pdf: "Text", spreadsheet: "Dataset", video: "MovingImage", link: "InteractiveResource" }[file.kind],
    bioDataId: onProject ? meta.code.replace("-", "") : `${meta.code.replace("-", "")}-${rec.code}`,
  };
}

export function ArtefactsView({
  artefacts,
  onOpen,
  onOpenRecord,
  onUploadAttachments,
}: {
  artefacts: FieldArtefact[];
  onOpen: (index: number) => void;
  onOpenRecord: (recordId: string, fieldKey: string) => void;
  /** The bulk attachments upload (the header's Upload menu has the same). Offered in the empty state to a signed-in person. */
  onUploadAttachments?: () => void;
}) {
  const [view, setView] = useState<"cards" | "table">("cards");
  // Audio and video from a Registered User or above wait for an admin (the designer, 20 Oct 2026): a BioData Admin or Super Admin approves or rejects them here, a rejection needing a reason.
  const role = useUserRole();
  const canReview = isBiodataAdmin(role);
  const me = useCurrentUserName();
  const [rejecting, setRejecting] = useState<FieldArtefact | null>(null);
  const approve = (a: FieldArtefact) => {
    fieldNotesActions.approveFile(a.id);
    toast.success("Attachment approved", { description: `${a.title} is now an ordinary attachment on ${a.recordLabel}.` });
  };
  const reviewButtons = (a: FieldArtefact) =>
    canReview && a.review?.status === "pending" ? (
      <>
        <ButtonUtility size="xs" color="tertiary" icon={CheckCircle} tooltip="Approve" aria-label={`Approve ${a.title}`} onPress={() => approve(a)} />
        <ButtonUtility size="xs" color="tertiary" icon={XCircle} tooltip="Reject" aria-label={`Reject ${a.title}`} onPress={() => setRejecting(a)} />
      </>
    ) : null;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortDescriptor>({
    column: "title",
    direction: "ascending",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const types = useMemo(
    () => [...new Set(artefacts.map((a) => a.type))],
    [artefacts],
  );
  const typeLabel = (t: string) =>
    t === "pdf" ? "PDF" : t.charAt(0).toUpperCase() + t.slice(1);
  const sections: FilterSection[] = [
    {
      id: "type",
      label: "Type",
      icon: Tag01,
      options: types.map((t) => ({ id: t, label: typeLabel(t) })),
    },
  ];
  const filter = useListFilter(sections, { type: (x: FieldArtefact) => x.type }, () => setPage(1));
  const q = query.trim().toLowerCase();
  const passesFilter = filter.matches;
  const rows = useMemo(() => {
    const list = artefacts.filter(
      (a) =>
        passesFilter(a) &&
        (!q ||
          `${a.objectId} ${a.title} ${a.recordLabel} ${a.addedBy}`.toLowerCase().includes(q)),
    );
    const key = sort.column as keyof FieldArtefact;
    return [...list].sort((a, b) => {
      const cmp = String(a[key] ?? "").localeCompare(
        String(b[key] ?? ""),
        undefined,
        { numeric: true },
      );
      return sort.direction === "ascending" ? cmp : -cmp;
    });
  }, [artefacts, passesFilter, q, sort]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  const paged = rows.slice((current - 1) * pageSize, current * pageSize);
  const indexOf = (a: FieldArtefact) =>
    artefacts.findIndex((x) => x.id === a.id);

  // Nothing attached yet: said once, with where an artefact comes from, in place of a search, a Filter and a view switch with nothing to act on.
  if (artefacts.length === 0)
    return (
      <div className="flex flex-col gap-4">
        <div className="flex min-h-[560px] flex-col rounded-xl border border-secondary bg-primary">
          <ListEmptyState
            icon={Paperclip}
            title="No artefacts yet"
            description={
              onUploadAttachments && role !== "public-user"
                ? "Attach a file, photo, recording or link to a concept of a record in Project records, or upload attachments to this project in bulk."
                : "Files, photos, recordings and links attached to this project's records appear here."
            }
          >
            {onUploadAttachments && role !== "public-user" && (
              <Button color="primary" size="md" iconLeading={Upload01} onPress={onUploadAttachments}>
                Upload attachments
              </Button>
            )}
          </ListEmptyState>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ToolbarSearch
          label="Search artefacts"
          placeholder="Search by ID, file, record or who added it"
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
        />
        <FilterMenu filter={filter} />
        <ToggleButtonGroup
          aria-label="Artefacts view"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[view]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0];
            if (next === "cards" || next === "table") setView(next);
          }}
          className={cx(segmentTrayClass, "ml-auto")}
        >
          <ToggleButton id="cards" className={segmentClass}>
            <LayoutGrid01 className="size-4" />
            Cards
          </ToggleButton>
          <ToggleButton id="table" className={segmentClass}>
            <TableIcon className="size-4" />
            Table
          </ToggleButton>
        </ToggleButtonGroup>
      </div>
      <AttributeFilterChips filter={filter} />

      {rows.length === 0 ? (
        <div className="flex flex-col rounded-xl border border-secondary bg-primary">
          <ListEmptyState
            icon={Paperclip}
            title="No artefacts match"
            description="No artefact fits this search or type."
            action={{
              label: "Show all artefacts",
              onPress: () => {
                setQuery("");
                filter.clear();
                setPage(1);
              },
            }}
          />
        </div>
      ) : view === "cards" ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
          {rows.map((a) => (
            <div key={a.id} className="flex flex-col rounded-lg border border-secondary bg-primary transition-colors duration-100 ease-linear hover:border-primary">
              <ArtefactTile artefact={a} onOpen={() => onOpen(indexOf(a))} fluid />
              <div className="flex h-10 items-center gap-1 border-t border-secondary px-3">
                <Button
                  color="link-color"
                  size="sm"
                  className="w-max"
                  onClick={() => onOpenRecord(a.recordId, a.fieldKey)}
                  iconTrailing={ArrowNarrowRight}
                >
                  {a.fieldKey === PROJECT_FIELD_KEY ? "Go to project" : "Go to record"}
                </Button>
                <span className="ml-auto flex items-center">{reviewButtons(a)}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <TableCard.Root className="flex max-h-[calc(100dvh-16rem)] min-h-48 flex-col">
          <Table layout="fixed" className="min-w-[1200px]"
            aria-label="Attachments"
            bodyScrollable
            sortDescriptor={sort}
            onSortChange={(next) => {
              setSort(next);
              setPage(1);
            }}
          >
            <Table.Header sticky>
              <Table.Head id="objectId" label="Artefact/Object ID" isRowHeader allowsSorting className="w-[20%]" />
              <Table.Head id="title" label="File" allowsSorting className="w-[20%]" />
              <Table.Head id="type" label="Type" allowsSorting className="w-[10%]" />
              <Table.Head id="size" label="Size" className="w-[6%]" />
              <Table.Head id="recordLabel" label="Attached to" allowsSorting className="w-[15%]" />
              <Table.Head id="addedBy" label="Added by" allowsSorting className="w-[10%]" />
              <Table.Head id="created" label="Date" className="w-[8%]" />
              <Table.Head id="open" label="" className="w-[11%]" />
            </Table.Header>
            <Table.Body items={paged}>
              {(a) => {
                const meta = artefactTypeMeta[a.type];
                return (
                  <Table.Row
                    id={a.id}
                    textValue={a.title}
                    onAction={() => onOpen(indexOf(a))}
                    className="cursor-pointer"
                  >
                    <Table.Cell>
                      <span className={cx("block truncate text-sm font-medium text-primary", a.review && "opacity-50")} title={a.objectId}>
                        {a.objectId}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className={cx("flex min-w-0 items-center gap-2 text-sm text-secondary", a.review && "opacity-50")}>
                        {createElement(meta.icon, {
                          className: "size-4 shrink-0 text-fg-quaternary",
                        })}
                        <span className="flex min-w-0" title={a.title}>
                          {/* Cut at the end of the base name, the extension kept so the file type stays visible. */}
                          <span className="truncate">{a.title.replace(/\.[A-Za-z0-9]{1,5}$/, "")}</span>
                          <span className="shrink-0">{/\.[A-Za-z0-9]{1,5}$/.exec(a.title)?.[0] ?? ""}</span>
                        </span>
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="flex flex-col items-start gap-1">
                        <Badge size="sm" color={meta.badgeColor} className={cx(a.review && "opacity-50")}>
                          {typeLabel(a.type)}
                        </Badge>
                        {a.review && <ReviewTag review={a.review} />}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">
                        {a.size}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="block truncate text-sm text-tertiary" title={a.recordLabel}>
                        {a.recordLabel}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">
                        {a.addedBy}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">
                        {a.created}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="flex items-center gap-1">
                        <Button
                          color="link-color"
                          size="sm"
                          onClick={() => onOpenRecord(a.recordId, a.fieldKey)}
                          iconTrailing={ArrowNarrowRight}
                        >
                          {a.fieldKey === PROJECT_FIELD_KEY ? "Go to project" : "Go to record"}
                        </Button>
                        <span className="ml-auto flex items-center">{reviewButtons(a)}</span>
                      </span>
                    </Table.Cell>
                  </Table.Row>
                );
              }}
            </Table.Body>
          </Table>
          <TableCard.PaginationNumbered
            page={current}
            pageCount={pageCount}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
            pageSizeOptions={[10, 25, 50]}
            totalCount={rows.length}
          />
        </TableCard.Root>
      )}
      <RejectModal
        id={rejecting?.title ?? ""}
        isOpen={!!rejecting}
        onOpenChange={(open) => {
          if (!open) setRejecting(null);
        }}
        title="Reject attachment"
        description={rejecting ? `Say why ${rejecting.title} on ${rejecting.recordLabel} is not accepted. ${rejecting.addedBy} sees the reason.` : undefined}
        submitLabel="Reject"
        fieldLabel="Reason"
        onReject={(reason) => {
          if (!rejecting) return;
          fieldNotesActions.rejectFile(rejecting.id, reason, me);
          toast.success("Attachment rejected", { description: `${rejecting.title} stays on the record, marked rejected, with your reason.` });
          setRejecting(null);
        }}
      />
    </div>
  );
}
