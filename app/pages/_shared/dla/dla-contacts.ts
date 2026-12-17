"use client";

import { useMemo } from "react";
import { useDlas } from "@/app/pages/_shared/dla/dla-store";
import { fullName } from "@/app/pages/_shared/user-management/um-data";
import { useUsers } from "@/app/pages/_shared/user-management/um-store";

// The people a request's key contact can be chosen from (the designer, 16 Dec 2026, Backstage REQ-9: one field in place of the name and the email, listing the users who already
// exist in the system, filtered to the organisation chosen above, each with their email). A person "exists in the system" when they are an active user in User Management, or
// are already on a request as its requestor or its key contact. Nobody is invented (CONTRACTS 0.3): both lists are the app's own stores.

export interface KeyContactOption {
  id: string;
  name: string;
  email: string;
}

const norm = (s: string) => s.trim().toLowerCase();

/** The same organisation: the same name, or one that begins with the other ("Birds SA" and "Birds SA (SAOA)"). A name under 3 letters matches nothing but itself. */
export function sameOrganisation(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 3 && long.startsWith(short);
}

/** The key contact's candidates at `organisation`, A to Z: never the requestor (they choose "I am the key contact"), and the contact already saved on the request is always among them so it reads when
 *  the request is opened again. Empty until an organisation is chosen. */
export function useKeyContactOptions({ organisation, requestorName, saved }: { organisation: string; requestorName: string; saved: { name: string; email: string } }): KeyContactOption[] {
  const users = useUsers();
  const dlas = useDlas();
  return useMemo(() => {
    const byName = new Map<string, KeyContactOption>();
    const add = (name: string, email: string) => {
      const key = norm(name);
      if (!key || !email.trim() || key === norm(requestorName) || byName.has(key)) return;
      byName.set(key, { id: email.trim(), name: name.trim(), email: email.trim() });
    };
    for (const u of users) if (u.status === "active" && sameOrganisation(u.organisation, organisation)) add(fullName(u), u.email);
    for (const d of dlas) {
      if (!sameOrganisation(d.requestor.organisation, organisation)) continue;
      add(`${d.requestor.firstName} ${d.requestor.lastName}`, d.requestor.email);
      if (!d.keyContact.isRequestor) add(d.keyContact.name, d.keyContact.email);
    }
    add(saved.name, saved.email);
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [users, dlas, organisation, requestorName, saved.name, saved.email]);
}
