"use client";

// A read-only table of records worked out from the records under a visit (the Plant Diversity, Structural Diversity, Tree Health, Ferals and Fauna tabs of the BCM lab): the first column is held at the left
// while the rest scroll sideways inside the card, columns may sit under bands that name them (the indicators of Plant Diversity), and, as an embedded table, it is the basic table up to ten rows and numbered
// pagination past that (CONTRACTS 4.2h). It is drawn without `TableCard.Root`, because the 4.2b check flags that without `bodyScrollable`, and the check was not loosened (9.4).

import { useState, type ReactNode } from "react";
import { TableCard } from "@/components/application/table/table";
import {
  Cell,
  Column,
  Row,
  Table,
  TableBody,
  TableHeader,
} from "@/components/base/table/table";
import { cx } from "@/utils/cx";
import { ONE_PAGE } from "@/app/pages/_shared/embedded-table";

export interface DerivedColumn {
  id: string;
  label: string;
  /** Width in px: the table is a fixed layout (4.2f). */
  width: number;
}
export interface DerivedGroup {
  /** The band over its columns; none when the table has no bands. */
  label?: string;
  columns: DerivedColumn[];
}
export interface DerivedRow {
  id: string;
  /** Each column's content, by its id. */
  cells: Record<string, ReactNode>;
}

const STICKY = "sticky left-0 z-[1] bg-primary";

export function DerivedTable({
  ariaLabel,
  groups,
  rows,
}: {
  ariaLabel: string;
  groups: DerivedGroup[];
  rows: DerivedRow[];
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(ONE_PAGE);
  const columns = groups.flatMap((g) => g.columns);
  const width = columns.reduce((n, c) => n + c.width, 0);
  const banded = groups.some((g) => g.label);
  const paged = rows.length > ONE_PAGE;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  const shown = paged
    ? rows.slice((current - 1) * pageSize, current * pageSize)
    : rows;

  const body = (
    <div className="overflow-x-auto">
      <div style={{ minWidth: width }}>
        {banded && (
          <div className="flex border-b border-secondary bg-secondary text-xs font-semibold text-quaternary">
            {groups.map((g, i) => (
              <div
                key={g.label ?? i}
                style={{ width: g.columns.reduce((n, c) => n + c.width, 0) }}
                className="truncate border-l border-secondary px-2.5 py-1.5 first:border-l-0"
                title={g.label}
              >
                {g.label}
              </div>
            ))}
          </div>
        )}
        <Table aria-label={ariaLabel} className="table-fixed" style={{ width }}>
          <TableHeader>
            {columns.map((c, i) => (
              <Column
                key={c.id}
                id={c.id}
                isRowHeader={i === 0}
                style={{ width: c.width }}
                className={cx(
                  "px-2.5 first:pl-2.5 last:pr-2.5",
                  i === 0 && cx(STICKY, "bg-secondary"),
                )}
              >
                {c.label}
              </Column>
            ))}
          </TableHeader>
          <TableBody items={shown}>
            {(row) => (
              <Row id={row.id} className="hover:bg-transparent">
                {columns.map((c, i) => (
                  <Cell
                    key={c.id}
                    className={cx(
                      "px-2.5 py-2 first:pl-2.5 last:pr-2.5",
                      i === 0 && STICKY,
                    )}
                  >
                    {row.cells[c.id]}
                  </Cell>
                ))}
              </Row>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );

  if (!paged)
    return (
      <div className="w-full min-w-0 overflow-hidden rounded-lg border border-secondary bg-primary">
        {body}
      </div>
    );
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-lg border border-secondary bg-primary">
      {body}
      <TableCard.PaginationNumbered
        page={current}
        pageCount={pageCount}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        totalCount={rows.length}
      />
    </div>
  );
}
