"use client";

// The Overview's Data owners block (the designer, 19 Nov 2026, from the Folded option of /proto/project-overview). The page held every owner's every officer as a card of five lines, twice
// (Published by, then Project managers), which a project with several owners and many officers turns into a long page. Here an owner is one pressable row: its name, how many officers are current and
// how many are not, and the person to contact with their email and phone. Pressing the row opens that owner's people in a dialog: one table, a status column, the current ones first, a search once
// there are more than a few. There is no "View all": each owner is the way in (the designer).
//
// A person has a status, Current or Not active, said in words and colour (the same dot badge the project's own status uses). It is `ProjectContact.active`: false is not active, and a person with
// none is current, so every project that exists reads as it did. Nothing sets it yet (open, for the designer).
//
// Type is the page's own: a label is "Targeted taxon" (12px 600, uppercase, tracked, quaternary), a name is the data owner's (14px 500, primary), the rest 14px (tertiary, or primary for a value).

import { useState, type ReactNode } from "react";
import { Lock01, Mail01, Phone01, Users01 } from "@untitledui/icons";
import { Dialog, Modal, ModalHeader, ModalOverlay } from "@/components/application/modals/modal";
import { Badge, BadgeWithDot, BadgeWithIcon } from "@/components/base/badges/badges";
import { EmbeddedTable, type EmbeddedColumn } from "@/app/pages/_shared/embedded-table";
import { ListEmptyState } from "@/app/pages/_shared/list-empty-state";
import { ToolbarSearch } from "@/app/pages/_shared/toolbar-search";
import { CURRENT_USER_NAME } from "@/app/pages/_shared/agreement-scope";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useUserRole } from "@/lib/use-user-role";
import { officersOf, ownerLabel, ownerName, ownersOf, type DataOwner, type ProjectDetailsState } from "@/app/pages/project-registration/types";
import { cx } from "@/utils/cx";
import { contactRole, roleLabel } from "./project-edit";

export const SECTION_LABEL = "font-barlow text-xs font-semibold tracking-wide text-quaternary uppercase";

export const Label = ({ children }: { children: ReactNode }) => <p className={SECTION_LABEL}>{children}</p>;

export interface Person {
  id: string;
  name: string;
  role: string;
  /** The organisation they are in: a data owner's name, or the one typed under Other. */
  owner: string;
  ownerId: number;
  email: string;
  phone: string;
  primary: boolean;
  current: boolean;
}

/** A person is there when something of them is written: a contact the form left blank is not one. */
const written = (p: { firstName: string; lastName: string; email: string }) => `${p.firstName}${p.lastName}${p.email}`.trim() !== "";

/** The project's data owners and the people on them. An owners list (Add Project since 16 Nov 2026) is read as it is; a project saved before it has one owner, and its contacts are that owner's people. */
export function ownersAndPeople(d: ProjectDetailsState): { owners: DataOwner[]; people: Person[] } {
  if (d.dataOwners || d.projectContacts?.length) {
    // The data owners, all together, and the project officers, all together, each with their organisation (the designer, 30 Nov 2026: "all data owners grouped together").
    const owners = ownersOf(d);
    const people = officersOf(d)
      .filter(written)
      .map<Person>((p) => {
        const home = owners.find((o) => o.id === p.orgOwnerId);
        return {
          id: `${p.orgOwnerId ?? "x"}-${p.id}`,
          name: `${p.firstName} ${p.lastName}`.trim(),
          role: roleLabel(p.role, p.roleOther),
          owner: p.organisation.trim() || (home ? ownerName(home) : ""),
          ownerId: p.orgOwnerId ?? 0,
          email: p.email,
          phone: p.phone,
          primary: p.isPrimary,
          current: p.active !== false,
        };
      });
    return { owners, people };
  }
  const owner: DataOwner = { id: 1, type: d.dataOwnerType, orgName: d.dataOwnerOrgName, officers: [] };
  const people = d.dataOwnerContacts.flatMap<Person>((c, i) => {
    if (!written(c)) return [];
    const r = contactRole(d, i);
    return [{ id: `1-${c.id}`, name: `${c.firstName} ${c.lastName}`.trim(), role: roleLabel(r.role, r.roleOther), owner: ownerName(owner) || "Unaffiliated individual", ownerId: 1, email: c.email, phone: c.phone, primary: i === 0, current: true }];
  });
  // A project saved before owners were a list keeps its project managers apart from the contacts; they are people to contact like the rest, so they are in the same table (the designer, 1 Dec 2026).
  const managers = d.projectManagers
    .filter(written)
    .map<Person>((m) => ({ id: `m-${m.id}`, name: `${m.firstName} ${m.lastName}`.trim(), role: roleLabel(m.role, m.roleOther), owner: m.organisation.trim() || ownerName(owner) || "Unaffiliated individual", ownerId: 1, email: m.email, phone: m.phone, primary: false, current: true }));
  return { owners: [owner], people: [...people, ...managers] };
}

/** Who sees the project's contacts (the designer, 1 Dec 2026): the admins, and the people on the project's team. Everyone else sees the data owner's organisation and no one in it. This build has no
 *  team list to look the viewer up in, so "on the team" is: the signed-in person created the project (`contributor`) or is one of the people named on it (`names`). `admin` says which of the two the
 *  viewer is, because the note under the contacts speaks to a team member as "you". */
export function useSeesContacts(contributor: string | undefined, names: string[]): { sees: boolean; admin: boolean } {
  const admin = useFeatureAccess("personDetails");
  const role = useUserRole();
  const onTeam = role !== "public-user" && (contributor === CURRENT_USER_NAME || names.some((n) => n.trim() === CURRENT_USER_NAME));
  return { sees: admin || onTeam, admin };
}

/** What the contacts' tag says, to the team member ("you") and to an admin who is not on the team. */
export const contactsNote = (admin: boolean): string => (admin ? "Only visible to the project team and admins" : "Only visible to you and admins");

/** Who can see a block of contacts, as a tag beside its label so it stands out (the designer, 1 Dec 2026: "Only visible to you could be a tag so it stands out. primary colour variant"): a lock and the words, in the primary colour. */
export function ContactsTag({ children }: { children: ReactNode }) {
  return (
    <BadgeWithIcon size="sm" color="brand" iconLeading={Lock01} className="shrink-0">
      {children}
    </BadgeWithIcon>
  );
}

/** Current people first, the primary contact first among them; the owner's order is kept inside each. */
export const sortPeople = (people: Person[]): Person[] => [...people].sort((a, b) => Number(b.current) - Number(a.current) || Number(b.primary) - Number(a.primary));

export function countLine(people: Person[]): string {
  const current = people.filter((p) => p.current).length;
  const away = people.length - current;
  return away > 0 ? `${current} current, ${away} not active` : `${current} current`;
}

/** Current or not active, in words and colour (an indicator alone is not read by a screen reader). */
export function StatusBadge({ current }: { current: boolean }) {
  return (
    <BadgeWithDot size="sm" color={current ? "success" : "gray"} className="shrink-0">
      {current ? "Current" : "Not active"}
    </BadgeWithDot>
  );
}

const Empty = ({ children = "Not provided" }: { children?: ReactNode }) => <span className="text-quaternary">{children}</span>;
const Line = ({ children }: { children: ReactNode }) => <span className="flex min-h-6 items-center">{children}</span>;
const linkClass = "truncate outline-focus-ring hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";

// ── The people table ──

// The project officers, with the organisation each is in (they are listed together, not under each data owner).
const OWNER_COLUMNS: EmbeddedColumn[] = [
  { id: "name", label: "Name", isRowHeader: true, className: "w-[17%]" },
  { id: "role", label: "Role", className: "w-[13%]" },
  { id: "organisation", label: "Organisation", className: "w-[17%]" },
  { id: "status", label: "Status", className: "w-[12%]" },
  { id: "email", label: "Email", className: "w-[28%]" },
  { id: "phone", label: "Phone", className: "w-[13%]" },
];

function cell(p: Person, column: string): ReactNode {
  // Not active recedes by one step of colour (tertiary, not a faded value, which drops under the contrast text needs) and by sinking to the foot.
  switch (column) {
    case "name":
      return (
        <Line>
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className={cx("text-sm font-medium", p.current ? "text-primary" : "text-tertiary")}>{p.name}</span>
            {p.primary && (
              <Badge size="sm" color="brand">
                Primary
              </Badge>
            )}
          </span>
        </Line>
      );
    case "role":
      return <Line>{p.role || <Empty />}</Line>;
    case "organisation":
      return <Line>{p.owner || <Empty />}</Line>;
    case "status":
      return (
        <Line>
          <StatusBadge current={p.current} />
        </Line>
      );
    case "email":
      return (
        <Line>
          {p.email ? (
            <a href={`mailto:${p.email}`} title={p.email} className={linkClass}>
              {p.email}
            </a>
          ) : (
            <Empty />
          )}
        </Line>
      );
    default:
      return (
        <Line>
          <span className="whitespace-nowrap">{p.phone || <Empty />}</span>
        </Line>
      );
  }
}

// While everyone is current a Status column says the same thing on every row (CONTRACTS 2.12): it is there once someone is not.
const CURRENT_ONLY_COLUMNS: EmbeddedColumn[] = [
  { id: "name", label: "Name", isRowHeader: true, className: "w-[21%]" },
  { id: "role", label: "Role", className: "w-[15%]" },
  { id: "organisation", label: "Organisation", className: "w-[20%]" },
  { id: "email", label: "Email", className: "w-[30%]" },
  { id: "phone", label: "Phone", className: "w-[14%]" },
];

function PeopleTable({ people }: { people: Person[] }) {
  return <EmbeddedTable ariaLabel="Project officers" columns={people.every((p) => p.current) ? CURRENT_ONLY_COLUMNS : OWNER_COLUMNS} rows={sortPeople(people)} cell={cell} minWidth="min-w-[640px]" compact />;
}

const matches = (p: Person, q: string) => {
  const needle = q.trim().toLowerCase();
  return !needle || [p.name, p.role, p.email].some((v) => v.toLowerCase().includes(needle));
};
/** Past this many people a dialog has a search, as a list that grows with the data does (CONTRACTS 4.2d). */
const SEARCH_FROM = 6;
/** Up to this many officers are listed on the Overview itself; more are one row that opens them in a dialog. */
const INLINE_UP_TO = 5;

/** The project officers, in a dialog. */
function PeopleDialog({ people, onClose }: { people: Person[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const shown = people.filter((p) => matches(p, q));
  return (
    <ModalOverlay isOpen onOpenChange={(open) => !open && onClose()} isDismissable>
      <Modal className="w-full sm:max-w-6xl">
        <Dialog aria-label="Project officers">
          <ModalHeader icon={Users01} iconColor="gray" title="Project officers" description={countLine(people)} layout="horizontal" />
          <div className="flex flex-col gap-4 p-4 pt-5 sm:p-6">
            {people.length > SEARCH_FROM && <ToolbarSearch label="Search people" placeholder="Search by name, role or email" value={q} onChange={setQ} />}
            {shown.length === 0 ? (
              <div className="rounded-lg border border-secondary bg-primary">
                <ListEmptyState compact icon={Users01} title="No one matches" description="No one on this list matches that search." action={{ label: "Show everyone", onPress: () => setQ("") }} />
              </div>
            ) : (
              <PeopleTable people={shown} />
            )}
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

// ── The block ──

/** The project's contacts in two groups (the designer, 30 Nov 2026: "all data owners grouped together"; a project contact is a data owner or a project officer): the data owners, all together
 *  by name, then the project officers, all together: up to five as a table on the page, more as one pressable row with the primary contact's email and phone, and the whole list in a dialog. `note`
 *  says who can see the officers (`contactsNote`). `reserveEdit` leaves room at the end of the label row for a card's edit icon. */
export function OwnersSummary({ owners, people, seesPeople, note, empty, reserveEdit = false }: { owners: DataOwner[]; people: Person[]; seesPeople: boolean; note?: string; empty: ReactNode; reserveEdit?: boolean }) {
  const [open, setOpen] = useState(false);
  const sorted = sortPeople(people);
  const lead = sorted.find((p) => p.current);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <div className={cx(reserveEdit && "pr-10")}>
          <Label>{owners.length > 1 ? "Data owners" : "Data owner"}</Label>
        </div>
        {/* The DEW privacy standard (11 Nov 2026): outside DEW the data owner's name is shown and no one in it. */}
        <ul className="flex flex-col gap-2">
          {owners.map((o) => (
            <li key={o.id} className="text-sm font-medium text-primary">
              {ownerLabel(o) || "Unaffiliated individual"}
            </li>
          ))}
        </ul>
      </div>
      {seesPeople && (
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <Label>Project officers</Label>
            {note && <ContactsTag>{note}</ContactsTag>}
          </div>
          {people.length === 0 ? (
            empty
          ) : people.length <= INLINE_UP_TO ? (
            // A few people are on the page itself, as the table the dialog holds: nothing to press to read who to contact.
            <PeopleTable people={people} />
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-col gap-1 rounded-lg px-2 py-3 text-left outline-focus-ring hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-primary">{`${sorted.length} project officers`}</span>
                <span className="shrink-0 text-sm text-tertiary">{countLine(people)}</span>
              </span>
              {lead ? (
                <>
                  <span className="text-sm text-tertiary">{[lead.name, lead.role, lead.owner].filter(Boolean).join(", ")}</span>
                  {(lead.email || lead.phone) && (
                    <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-tertiary">
                      {lead.email && (
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Mail01 className="size-3.5 shrink-0 text-quaternary" />
                          <span className="truncate">{lead.email}</span>
                        </span>
                      )}
                      {lead.phone && (
                        <span className="flex items-center gap-1.5">
                          <Phone01 className="size-3.5 shrink-0 text-quaternary" />
                          {lead.phone}
                        </span>
                      )}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-sm text-tertiary">No one is current</span>
              )}
            </button>
          )}
        </div>
      )}
      {open && <PeopleDialog people={people} onClose={() => setOpen(false)} />}
    </div>
  );
}
