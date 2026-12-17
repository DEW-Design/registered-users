"use client";

import { useState } from "react";
import { File06, SearchLg, Tag01 } from "@untitledui/icons";
import { ListEmptyState } from "@/app/pages/_shared/list-empty-state";
import type { SortDescriptor } from "react-aria-components";
import { CountBadge } from "@/components/base/badges/badges";
import { Table, TableCard } from "@/components/application/table/table";
import { sortRows, type SortValue } from "@/app/pages/_shared/agreement-scope";
import { artefactTypeMeta, type Artefact, type ArtefactType } from "@/app/pages/_shared/artefact-lightbox";
import { type FilterGetters, type FilterSection, useListFilter } from "@/app/pages/_shared/list-filter";
import { AttributeFilterChips } from "@/app/pages/_shared/attribute-filter";
import { FilterMenu } from "@/app/pages/_shared/filter-menu";
import { ToolbarSearch } from "@/app/pages/_shared/toolbar-search";

// A project's artefacts and attachments as a table (the Explore Artefacts table's shape, without its
// Hierarchy column): search and a Type filter above, sortable columns, numbered pagination. A row
// opens the artefact viewer at that artefact. Embedded in a detail tab, so the page scrolls and the
// rows are few (CONTRACTS 4.2).

export const artefactTypeLabel: Record<ArtefactType, string> = {
  image: "Image",
  pdf: "PDF",
  video: "Video",
  spreadsheet: "Spreadsheet",
  link: "Reference link",
};

const createdTime = (a: Artefact) => {
  const t = Date.parse(a.created.replace(",", ""));
  return Number.isNaN(t) ? null : t;
};

const sortKeys: Record<string, (a: Artefact) => SortValue> = {
  objectId: (a) => a.objectId,
  title: (a) => a.title,
  type: (a) => artefactTypeLabel[a.type],
  record: (a) => a.recordLabel,
  creator: (a) => a.creator,
  created: createdTime,
};

const filterGetters: FilterGetters<Artefact> = { type: (a) => a.type };

export function ArtefactTable({ artefacts, onOpen }: { artefacts: Artefact[]; onOpen: (index: number) => void }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortDescriptor>({ column: "created", direction: "descending" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const types = (Object.keys(artefactTypeLabel) as ArtefactType[]).filter((t) => artefacts.some((a) => a.type === t));
  const filterSections: FilterSection[] = [{ id: "type", label: "Type", icon: Tag01, options: types.map((id) => ({ id, label: artefactTypeLabel[id] })) }];
  const filter = useListFilter(filterSections, filterGetters, () => setPage(1));

  const query = search.trim().toLowerCase();
  const matching = artefacts
    .filter(filter.matches)
    .filter((a) => !query || [a.objectId, a.title, a.recordLabel, a.creator, a.format, artefactTypeLabel[a.type]].some((v) => v.toLowerCase().includes(query)));
  const rows = sortRows(matching, sort, sortKeys);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paged = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h2 className="m-0! text-sm! font-semibold! tracking-normal! text-primary!">Artefacts &amp; Attachments</h2>
        <CountBadge count={rows.length} color="brand" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <ToolbarSearch
          label="Search artefacts"
          placeholder="Search name, record or creator"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
        />
        <FilterMenu filter={filter} />
      </div>
      <AttributeFilterChips filter={filter} />
      {rows.length === 0 ? (
        artefacts.length === 0 ? (
        <ListEmptyState icon={File06} title="No artefacts yet" description="Files and attachments added to this project appear here." />
      ) : (
        <ListEmptyState
          icon={SearchLg}
          title="No artefacts match"
          description="Try a different search, or remove a filter."
          action={{
            label: "Show all artefacts",
            onPress: () => {
              setSearch("");
              filter.clear();
              setPage(1);
            },
          }}
        />
      )
      ) : (
        <TableCard.Root>
          <Table layout="fixed" className="min-w-[1050px]"
            bodyScrollable
            aria-label="Attachments"
            sortDescriptor={sort}
            onSortChange={(next) => {
              setSort(next);
              setPage(1);
            }}
            onRowAction={(key) => onOpen(artefacts.findIndex((a) => a.id === key))}
          >
            <Table.Header sticky>
              <Table.Head id="objectId" label="Artefact/Object ID" isRowHeader allowsSorting className="w-[19%]" />
              <Table.Head id="title" label="Attached resource" allowsSorting className="w-[24%]" />
              <Table.Head id="type" label="Type" allowsSorting className="w-[10%]" />
              <Table.Head id="record" label="Attached to" allowsSorting className="w-[17%]" />
              <Table.Head id="creator" label="Creator" allowsSorting className="w-[11%]" />
              <Table.Head id="created" label="Created" allowsSorting className="w-[10%]" />
              <Table.Head id="size" label="Size" className="w-[9%]" />
            </Table.Header>
            <Table.Body items={paged}>
              {(a) => {
                const Icon = artefactTypeMeta[a.type].icon;
                return (
                  <Table.Row id={a.id} textValue={a.title} className="group cursor-pointer">
                    <Table.Cell>
                      <span className="block truncate text-sm font-medium text-primary group-hover:text-brand-700 group-hover:underline" title={a.objectId}>
                        {a.objectId}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className="size-4 shrink-0 text-quaternary" />
                        <span className="flex min-w-0 text-sm text-secondary" title={a.title}>
                          {/* Cut at the end of the base name, the extension kept so the file type stays visible. */}
                          <span className="truncate">{a.title.replace(/\.[A-Za-z0-9]{1,5}$/, "")}</span>
                          <span className="shrink-0">{/\.[A-Za-z0-9]{1,5}$/.exec(a.title)?.[0] ?? ""}</span>
                        </span>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">{artefactTypeLabel[a.type]}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="block truncate text-sm text-tertiary" title={a.recordLabel}>
                        {a.recordLabel}
                      </span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">{a.creator}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">{a.created}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">{a.size}</span>
                    </Table.Cell>
                  </Table.Row>
                );
              }}
            </Table.Body>
          </Table>
          <TableCard.PaginationNumbered
            page={currentPage}
            pageCount={pageCount}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            totalCount={rows.length}
          />
        </TableCard.Root>
      )}
    </div>
  );
}
