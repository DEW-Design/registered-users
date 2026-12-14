"use client";

import type { ReactNode } from "react";
import { Zap } from "@untitledui/icons";
import type { BadgeColors } from "@/components/base/badges/badge-types";
import { Avatar } from "@/components/base/avatar/avatar";
import { Badge } from "@/components/base/badges/badges";
import { localIsoDate } from "@/app/pages/_shared/agreement-status";
import { ByLine } from "@/app/pages/_shared/audit-log";
import { cx } from "@/utils/cx";

// The full list of changes under the milestones of a record page's Audit Log (`AuditLog`, audit-log.tsx, which
// opens the tab with the created, activated and last-modified milestones): who moved the record to which status, and when, newest
// first, as a connected list: a solid line runs from each person's avatar to the next (the designer, 1 Dec 2026: "can this be like a
// chronological ordered list - connected? like the progress dotted line, but it should be a solid line"). One sentence per move, taken from the activity feed Vercel uses in its team settings (Mobbin research, 2 Oct
// 2026): the person is the subject, the status is the badge, the date sits at the right. A run of moves by the same
// person shares one header and the lines under it drop the name. The newest move carries a "Current" chip. A note (a
// rejection reason, an on-hold note) sits under its move. "System" is the clock moving a record (Approved to Active).

export interface FeedEvent {
  status: string;
  /** `YYYY-MM-DD`. */
  at: string;
  by: string;
  /** The signed-in person made this move and it was recorded here: shown with a "You" tag (see `ByLine`, audit-log.tsx). */
  mine?: boolean;
  note?: string;
}

type StatusMeta = Record<string, { label: string; badgeColor: BadgeColors }>;

const SYSTEM = "System";
// The same three-letter months formatShortDate writes everywhere else (toLocaleDateString gives "Sept").
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function parse(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Today and Yesterday for the last two days, the date otherwise (only dates are stored, not times). */
export function whenLabel(iso: string): string {
  const today = localIsoDate();
  if (iso === today) return "Today";
  if (iso === localIsoDate(new Date(parse(today).getTime() - 24 * 60 * 60 * 1000))) return "Yesterday";
  const date = parse(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function Actor({ name }: { name: string }) {
  return name === SYSTEM ? <Avatar size="xs" alt={SYSTEM} placeholderIcon={Zap} /> : <Avatar size="xs" initials={initialsOf(name)} alt={name} />;
}

function Move({ event, meta, current, withName }: { event: FeedEvent; meta: StatusMeta; current: boolean; withName: boolean }) {
  const status = meta[event.status];
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex items-center justify-between gap-4">
        <p className="m-0 flex min-h-6 min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-secondary">
          {withName && (
            <span className="font-medium text-primary">
              <ByLine by={event.by} mine={event.mine} />
            </span>
          )}
          {event.status === "draft" ? "created this as" : "moved this to"}
          <Badge size="sm" color={status.badgeColor}>
            {status.label}
          </Badge>
          {current && (
            <Badge size="sm" color="brand">
              Current
            </Badge>
          )}
        </p>
      </div>
      {event.note && <p className="m-0 max-w-prose text-sm text-balance text-secondary">{event.note}</p>}
    </div>
  );
}

/** The audit logs' list: a card, and in it a section for each day (`TimelineDay`), newest first, each under its heading (the designer, 1 Dec 2026, from Square's, Canva's and Productboard's logs). */
export function Timeline({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-5 rounded-lg border border-secondary p-4">
      {children}
    </div>
  );
}

/** One day of a `Timeline`: its heading ("Today", "Yesterday", a date) and the entries of that day as a connected list (`TimelineRow`): a solid line runs from each person's avatar to the next one's, and does not cross into another day. */
export function TimelineDay({ iso, children }: { iso: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-barlow m-0 text-xs font-semibold tracking-wide text-quaternary uppercase">{whenLabel(iso)}</h3>
      <ol className="m-0 flex list-none flex-col p-0">{children}</ol>
    </section>
  );
}

/** One entry of a `Timeline`: the avatar at the left, the line below it to the next entry (not under the last), the content at the right. The line stops 4px short of each avatar, so it joins them without touching. */
export function TimelineRow({ actor, last, children }: { actor: string; last: boolean; children: ReactNode }) {
  return (
    <li className={cx("relative flex gap-3", !last && "pb-5")}>
      <div className="flex shrink-0">
        <Actor name={actor} />
      </div>
      {!last && <span aria-hidden="true" className="absolute top-7 bottom-1 left-3 w-0.5 -translate-x-1/2 rounded-full bg-[var(--ui-border-primary)]" />}
      {children}
    </li>
  );
}

/** `events` are in the order they happened (oldest first), as the stores keep them. */
export function AuditFeed({ events, statusMeta, noun }: { events: FeedEvent[]; statusMeta: StatusMeta; noun: string }) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-secondary">
        <p className="m-0 p-6 text-sm text-tertiary">No status changes have been recorded for this {noun}.</p>
      </div>
    );
  }

  const newestFirst = [...events].reverse();
  // By day, newest first; inside a day, consecutive moves by the same person share a header.
  const days: { iso: string; groups: { by: string; mine: boolean; items: { event: FeedEvent; index: number }[] }[] }[] = [];
  newestFirst.forEach((event, index) => {
    let day = days[days.length - 1];
    if (!day || day.iso !== event.at) {
      day = { iso: event.at, groups: [] };
      days.push(day);
    }
    const last = day.groups[day.groups.length - 1];
    // The same name is one person only where both are the signed-in person or neither is: two people can share a name.
    if (last && last.by === event.by && last.mine === !!event.mine) last.items.push({ event, index });
    else day.groups.push({ by: event.by, mine: !!event.mine, items: [{ event, index }] });
  });

  return (
    <Timeline label="Audit log">
      {days.map((day) => (
        <TimelineDay key={day.iso} iso={day.iso}>
          {day.groups.map((group, g) => {
            const first = group.items[0];
            const single = group.items.length === 1;
            return (
              <TimelineRow key={`${group.by}-${first.index}`} actor={group.by} last={g === day.groups.length - 1}>
                {single ? (
                  <Move event={first.event} meta={statusMeta} current={first.index === 0} withName />
                ) : (
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="m-0 flex min-h-6 items-center text-sm font-medium text-primary"><ByLine by={group.by} mine={group.mine} /></p>
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {group.items.map(({ event, index }) => (
                        <li key={`${event.status}-${event.at}-${index}`} className="flex">
                          <Move event={event} meta={statusMeta} current={index === 0} withName={false} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </TimelineRow>
            );
          })}
        </TimelineDay>
      ))}
    </Timeline>
  );
}
