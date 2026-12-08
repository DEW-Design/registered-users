"use client";

import { useState, type ReactNode } from "react";
import type { SortDescriptor } from "react-aria-components";
import { Building02, Calendar, Clock, Flag01, Plus, SearchLg, User01 } from "@untitledui/icons";
import { CURRENT_USER_NAME, sortRows, type AgreementScope, type SortValue } from "@/app/pages/_shared/agreement-scope";
import { nearestToExpiry } from "@/app/pages/_shared/agreement-status";
import { AttributeFilterChips } from "@/app/pages/_shared/attribute-filter";
import { FilterMenu } from "@/app/pages/_shared/filter-menu";
import { TaskItem } from "@/app/pages/_shared/home-dashboard";
import { ListEmptyState } from "@/app/pages/_shared/list-empty-state";
import { monthOptions, optionsFromValues, useListFilter, type FilterGetters, type FilterSection } from "@/app/pages/_shared/list-filter";
import { ToolbarSearch } from "@/app/pages/_shared/toolbar-search";
import { Badge, CountBadge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { SectionHeader } from "@/components/application/section-headers/section-headers";
import { Table, TableCard } from "@/components/application/table/table";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useRoleHref } from "@/lib/use-role-href";
import { DLA_ROOT, formatShortDate, dlaStatusMeta, dlaStatusOrder, requestorName, type Dla, type DlaStatus } from "@/app/pages/_shared/dla/dla-data";
import { DLA_SECTION_LABEL } from "@/lib/registered-user-nav";
import { useDlas } from "@/app/pages/_shared/dla/dla-store";

// The Restricted data access request (DLA) list, for the simplified request (7 Dec 2026). A request has no locations or access level, so the
// Locations column and the Access level filter are gone; in the column's place is the proposed start date the requester gave (Not provided where no start is
// critical). The request's ID is the first column and the row is the link, as on every list (CONTRACTS 4.2i). Folded in from the lab /proto/dla, which is retired.

/** Requests awaiting review (for a reviewer only), and the agreement nearest to its end, among the requests this list shows. A banner above the search. It counts only what this role's list
 *  shows, and tells a reviewer, not a requester, that requests await a decision. */
export function DlaBanner({ scope }: { scope: AgreementScope }) {
  const all = useDlas();
  const canReview = useFeatureAccess("dlaApproval");
  const roleHref = useRoleHref();
  const dlas = scope === "mine" ? all.filter((r) => requestorName(r.requestor) === CURRENT_USER_NAME) : all;
  const expiring = nearestToExpiry(dlas);
  const reviewCount = canReview ? dlas.filter((r) => r.status === "under_review").length : 0;
  if (reviewCount === 0 && !expiring) return null;
  return (
    <div className="flex flex-col gap-3">
      {reviewCount > 0 && (
        <TaskItem
          icon={Clock}
          title="Requests awaiting review"
          detail={`${reviewCount} request${reviewCount === 1 ? "" : "s"} awaiting your decision.`}
          status={dlaStatusMeta.under_review.label}
          statusColor={dlaStatusMeta.under_review.badgeColor}
          actionLabel="Review requests"
          actionHref={roleHref(`${DLA_ROOT}?status=under_review`)}
        />
      )}
      {expiring && (
        <TaskItem
          icon={Clock}
          title={expiring.id}
          detail={`${requestorName(expiring.requestor) || "No requestor set"} - expires ${formatShortDate(expiring.validTo)}.`}
          status={dlaStatusMeta[expiring.status].label}
          statusColor={dlaStatusMeta[expiring.status].badgeColor}
          actionLabel="View request"
          actionHref={roleHref(`${DLA_ROOT}/${expiring.id}`)}
        />
      )}
    </div>
  );
}

const sortKeys: Record<string, (r: Dla) => SortValue> = {
  organisation: (r) => r.requestor.organisation,
  status: (r) => dlaStatusOrder.indexOf(r.status),
  start: (r) => r.proposedStart,
  updated: (r) => r.updatedAt,
};

const filterGetters: FilterGetters<Dla> = {
  status: (r) => r.status,
  organisation: (r) => r.requestor.organisation,
  requestor: (r) => requestorName(r.requestor),
  updated: (r) => r.updatedAt.slice(0, 7),
};

export function DlaAllList({ scope, initialStatuses = [], banner }: { scope: AgreementScope; initialStatuses?: DlaStatus[]; banner?: ReactNode }) {
  const all = useDlas();
  const scoped = scope === "mine" ? all.filter((r) => requestorName(r.requestor) === CURRENT_USER_NAME) : all;
  const roleHref = useRoleHref();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [sort, setSort] = useState<SortDescriptor>({ column: "updated", direction: "descending" });

  const filterSections: FilterSection[] = [
    { id: "status", label: "Status", icon: Flag01, options: dlaStatusOrder.map((id) => ({ id, label: dlaStatusMeta[id].label })) },
    { id: "organisation", label: "Organisation", icon: Building02, searchable: true, options: optionsFromValues(scoped.map((r) => r.requestor.organisation)) },
    { id: "requestor", label: "Requestor", icon: User01, searchable: true, options: optionsFromValues(scoped.map((r) => requestorName(r.requestor))) },
    { id: "updated", label: "Updated", icon: Calendar, options: monthOptions(scoped.map((r) => r.updatedAt)) },
  ];
  const filter = useListFilter(filterSections, filterGetters, () => setPage(1), { status: new Set<string>(initialStatuses) });

  const query = search.trim().toLowerCase();
  const matching = scoped.filter(filter.matches).filter((r) => !query || [r.id, r.requestor.organisation, requestorName(r.requestor)].some((v) => v.toLowerCase().includes(query)));
  const filtered = sortRows(matching, sort, sortKeys);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SectionHeader.Root className="shrink-0 p-6">
        <SectionHeader.Group>
          <div className="flex flex-1 flex-col gap-1">
            <div className="flex items-center gap-2">
              <SectionHeader.Heading>{DLA_SECTION_LABEL}</SectionHeader.Heading>
              <CountBadge count={filtered.length} color="brand" />
            </div>
            <SectionHeader.Subheading>{scope === "mine" ? "Requests you submitted, across every status." : "Every request, across every status."}</SectionHeader.Subheading>
          </div>
          <SectionHeader.Actions>
            <Button color="primary" iconLeading={Plus} href={roleHref(`${DLA_ROOT}/new`)}>
              New request
            </Button>
          </SectionHeader.Actions>
        </SectionHeader.Group>
      </SectionHeader.Root>
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-6">
        {banner}
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <ToolbarSearch
            label="Search requests"
            placeholder="Search ID, organisation or requestor"
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
          <FilterMenu filter={filter} />
        </div>
        <AttributeFilterChips filter={filter} />
        {filtered.length === 0 ? (
          <ListEmptyState
            icon={SearchLg}
            title="No requests match"
            description="Try a different search, or remove a filter."
            action={{
              label: "Show all requests",
              onPress: () => {
                setSearch("");
                filter.clear();
                setPage(1);
              },
            }}
          />
        ) : (
          <TableCard.Root className="flex min-h-48 flex-1 flex-col">
            <Table
              layout="fixed"
              className="min-w-[840px]"
              bodyScrollable
              aria-label={DLA_SECTION_LABEL}
              sortDescriptor={sort}
              onSortChange={(next) => {
                setSort(next);
                setPage(1);
              }}
            >
              <Table.Header sticky>
                <Table.Head id="id" label="Request" isRowHeader className="w-[19%]" />
                <Table.Head id="organisation" label="Organisation" allowsSorting className="w-[28%]" />
                <Table.Head id="status" label="Status" allowsSorting className="w-[18%]" />
                <Table.Head id="start" label="Proposed start" allowsSorting className="w-[20%]" />
                <Table.Head id="updated" label="Updated" allowsSorting className="w-[15%]" />
              </Table.Header>
              <Table.Body items={paged}>
                {(dla) => (
                  <Table.Row id={dla.id} href={roleHref(`${DLA_ROOT}/${dla.id}`)} textValue={dla.id} className="group data-[href]:cursor-pointer">
                    <Table.Cell>
                      <span className="text-sm font-medium whitespace-nowrap text-primary group-hover:text-brand-700 group-hover:underline">{dla.id}</span>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex flex-col">
                        <span className="text-sm text-secondary">{dla.requestor.organisation || <span className="text-quaternary">Not provided</span>}</span>
                        <span className="text-xs text-quaternary">{requestorName(dla.requestor)}</span>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge size="sm" color={dlaStatusMeta[dla.status].badgeColor}>
                        {dlaStatusMeta[dla.status].label}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      {dla.proposedStart ? <span className="text-sm whitespace-nowrap text-tertiary">{formatShortDate(dla.proposedStart)}</span> : <span className="text-sm text-quaternary">Not provided</span>}
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm whitespace-nowrap text-tertiary">{formatShortDate(dla.updatedAt)}</span>
                    </Table.Cell>
                  </Table.Row>
                )}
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
              totalCount={filtered.length}
            />
          </TableCard.Root>
        )}
      </div>
    </div>
  );
}
