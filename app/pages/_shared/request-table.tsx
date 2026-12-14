"use client";

// "Your requests" on Home: what a person has put in and where each one has got to, as one bordered basic table (CONTRACTS 4.2h: a table that fits one page is the basic Table, no pagination), one row to a request.
// Layout from Mobbin (the designer, 14 Dec 2026: "look at patterns on /mobbin to come up with a better layout"): Aboard's and Workable's approvals lists, where a request is one aligned row with a status and the next
// approver in columns, and Apollo's "Next steps", where a row says what it is and has one action at the right. Interaction and structure only, never styling (2.6): every colour, size and weight is this system's.
// It replaces a stack of separate cards, each with its own wrapping line of steps, so that the status, the step a request is on and what comes next each sit in the same column on every row and read down the page.
//
// A request's steps are the ones it already had (`TaskItem`'s progress): the column shows the step it is on, with its date, and under it the step still to come. A step that has failed says so, and nothing is "next".
// Not for the DLA, DSA and nomination lists, which keep their own cards.

import { AlertCircle, Check } from "@untitledui/icons";
import { Badge, type BadgeColor } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Cell, Column, Row, Table, TableBody, TableHeader } from "@/components/base/table/table";
import { ArrowNarrowRight } from "@untitledui/icons";
import { cx } from "@/utils/cx";

export interface RequestStep {
  label: string;
  /** The step's date, or what it will bring. */
  detail?: string;
  /** 100 done, 1 to 99 in motion, 0 not started. */
  percent: number;
  /** A step that stopped and will not finish. */
  failed?: boolean;
}

export interface RequestRowData {
  title: string;
  status: string;
  statusColor: BadgeColor<"pill-color">;
  steps: RequestStep[];
  actionLabel?: string;
  /** Only where there is a real page to go to (and the role can open it, 3.15). */
  actionHref?: string;
}

// "From 1 Dec 2026" reads as a clause after "Next: Active,", so its first letter drops to lower case; a date or a number is left as it is.
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** The step a request is on (the one in motion or failed, else the last done) and the one still to come. */
function whereItIs(steps: RequestStep[]) {
  const at = steps.findIndex((s) => s.failed || (s.percent > 0 && s.percent < 100));
  const last = steps.reduce((n, s, i) => (s.percent === 100 ? i : n), -1);
  const current = at >= 0 ? steps[at] : steps[Math.max(last, 0)];
  const next = current.failed ? undefined : steps.slice(steps.indexOf(current) + 1).find((s) => s.percent === 0 && !s.failed);
  return { current, next };
}

function Where({ steps }: { steps: RequestStep[] }) {
  const { current, next } = whereItIs(steps);
  const done = current.percent === 100 && !current.failed;
  return (
    <div className="font-body flex flex-col gap-0.5">
      <p className={cx("m-0 flex items-start gap-1.5 text-body", current.failed ? "font-semibold text-error-primary" : "font-semibold text-primary")}>
        {done && <Check aria-hidden className="mt-1 size-3.5 shrink-0 text-fg-success-primary" />}
        {current.failed && <AlertCircle aria-hidden className="mt-1 size-3.5 shrink-0 text-fg-error-primary" />}
        <span className="text-balance">
          {current.label}
          {current.detail ? <span className="font-normal text-tertiary tabular-nums">{`, ${lowerFirst(current.detail)}`}</span> : null}
        </span>
      </p>
      {next && (
        <p className="m-0 text-sm text-balance text-tertiary">
          {`Next: ${next.label}`}
          {next.detail ? <span className="tabular-nums">{`, ${lowerFirst(next.detail)}`}</span> : null}
        </p>
      )}
    </div>
  );
}

export function RequestTable({ rows }: { rows: RequestRowData[] }) {
  if (rows.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-lg border border-secondary bg-primary">
      <div className="overflow-x-auto">
        <Table aria-label="Your requests" className="min-w-[50rem] table-fixed">
          <TableHeader>
            <Column id="request" isRowHeader className="w-[33%] px-4 text-tertiary first:pl-4">
              Request
            </Column>
            <Column id="status" className="w-[9rem] px-4 text-tertiary">
              Status
            </Column>
            <Column id="where" className="px-4 text-tertiary">
              Where it has got to
            </Column>
            <Column id="action" className="w-[10.5rem] px-4 text-tertiary last:pr-4">
              <span className="sr-only">Action</span>
            </Column>
          </TableHeader>
          <TableBody items={rows.map((r) => ({ ...r, id: r.title }))}>
            {(row) => (
              <Row id={row.id} className="hover:bg-transparent">
                <Cell className="px-4 py-3 first:pl-4">
                  <span className="font-body text-body font-semibold text-balance text-primary">{row.title}</span>
                </Cell>
                <Cell className="px-4 py-3">
                  <Badge size="sm" color={row.statusColor}>
                    {row.status}
                  </Badge>
                </Cell>
                <Cell className="px-4 py-3">
                  <Where steps={row.steps} />
                </Cell>
                <Cell className="px-4 py-2.5 text-right last:pr-4">
                  {row.actionLabel && row.actionHref && (
                    <Button color="link-color" size="sm" href={row.actionHref} iconTrailing={ArrowNarrowRight}>
                      {row.actionLabel}
                    </Button>
                  )}
                </Cell>
              </Row>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
