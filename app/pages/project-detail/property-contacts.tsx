"use client";

// Property Contacts: the people to ask for access to a bushland property (the BCM application's "Property Contact Details" form, which the designer attached on 3 Dec 2026).
//
// A record row of type "contacts". Its value is a JSON list of contacts, as a codes row's is, so a draft, a save and the change tint all work on it as they do on any row, and nothing about how a
// record is stored changed. On a record it reads as the names of the contacts, each one pressable; pressing a name opens that contact's details in a dialog, as rows like the rest of the record's, and
// the dialog edits the contact in place (Edit, then Save changes). In a card in edit mode the same names are listed with Add contact and a remove control.
//
// A contact is personal information (the concept sheet: "PII data - what do to - how to manage sensitivity"), so it follows the project Overview's rule for people (`useSeesContacts`, the designer, 1 Dec 2026):
// admins, and a person named among the contacts, see them; every other role, the public included, sees the row with a tag that says who can. The sheet's own question is still open, so this is the rule
// the product already has for people, not a new one.
//
// The fields and their order are the form's: First Name, Last name, Organisation, Position, Number/Street, PO Box, City/Town/Suburb, State, Postcode, Phone AH, Phone BH, Mobile No., Email 1, Email 2, Notes.

import { useState } from "react";
import {
  Edit05,
  Plus,
  Save01,
  Trash01,
  User01,
  XClose,
} from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import {
  Dialog,
  Modal,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
} from "@/components/application/modals/modal";
import { toast } from "@/components/application/toast/toast";
import { ContactsTag, useSeesContacts } from "./people-summary";

export interface PropertyContact {
  id: string;
  firstName: string;
  lastName: string;
  organisation: string;
  position: string;
  street: string;
  poBox: string;
  city: string;
  state: string;
  postcode: string;
  phoneAh: string;
  phoneBh: string;
  mobile: string;
  email1: string;
  email2: string;
  notes: string;
}

type Key = Exclude<keyof PropertyContact, "id">;

/** The form's fields, in its order, with its words. */
const FIELDS: { key: Key; label: string }[] = [
  { key: "organisation", label: "Organisation" },
  { key: "position", label: "Position" },
  { key: "street", label: "Number/Street" },
  { key: "poBox", label: "PO Box" },
  { key: "city", label: "City/Town/Suburb" },
  { key: "state", label: "State" },
  { key: "postcode", label: "Postcode" },
  { key: "phoneAh", label: "Phone AH" },
  { key: "phoneBh", label: "Phone BH" },
  { key: "mobile", label: "Mobile No." },
  { key: "email1", label: "Email 1" },
  { key: "email2", label: "Email 2" },
  { key: "notes", label: "Notes" },
];

/** The states and territories, the form's State list. */
const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];

const NOT_PROVIDED = "Not provided";
const blank = (): PropertyContact => ({
  id: `pc-${Math.random().toString(36).slice(2, 9)}`,
  firstName: "",
  lastName: "",
  organisation: "",
  position: "",
  street: "",
  poBox: "",
  city: "",
  state: "",
  postcode: "",
  phoneAh: "",
  phoneBh: "",
  mobile: "",
  email1: "",
  email2: "",
  notes: "",
});

export function parseContacts(value: string): PropertyContact[] {
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list)
      ? (list as PropertyContact[]).map((c) => ({ ...blank(), ...c }))
      : [];
  } catch {
    return [];
  }
}

export const serializeContacts = (list: PropertyContact[]): string =>
  list.length ? JSON.stringify(list) : NOT_PROVIDED;

export const contactName = (c: PropertyContact): string =>
  `${c.firstName} ${c.lastName}`.trim() || "Unnamed contact";

/** What a place that is not this row's own control shows of the list: how many, never who (the people are personal information). */
export const contactsCount = (value: string): string => {
  const n = parseContacts(value).length;
  return n === 0 ? NOT_PROVIDED : n === 1 ? "1 contact" : `${n} contacts`;
};

const ROW =
  "grid min-w-0 grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-x-4 border-b border-secondary py-2.5 last:border-b-0";

/** One contact, as rows like the rest of a record's. A field with nothing in it is left out, as on a record. */
function ContactDetails({ contact }: { contact: PropertyContact }) {
  const rows = [
    { label: "First Name", value: contact.firstName },
    { label: "Last name", value: contact.lastName },
    ...FIELDS.map((f) => ({ label: f.label, value: contact[f.key] })),
  ].filter((r) => r.value.trim());
  return (
    <dl className="flex flex-col">
      {rows.map((r) => (
        <div key={r.label} className={ROW}>
          <dt className="min-w-0 text-sm text-tertiary">{r.label}</dt>
          <dd className="min-w-0 text-sm text-balance text-primary">
            {/^Email/.test(r.label) ? (
              <a
                href={`mailto:${r.value}`}
                className="outline-focus-ring hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {r.value}
              </a>
            ) : (
              <span className="whitespace-pre-line">{r.value}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The form's fields as inputs, in its order. A name is needed to save. */
function ContactForm({
  draft,
  set,
}: {
  draft: PropertyContact;
  set: (p: Partial<PropertyContact>) => void;
}) {
  const field = (key: Key, label: string) => (
    <Input
      key={key}
      label={label}
      value={draft[key]}
      onChange={(v) => set({ [key]: v })}
      hideRequiredIndicator
    />
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="First Name"
          value={draft.firstName}
          onChange={(v) => set({ firstName: v })}
          isRequired
        />
        <Input
          label="Last name"
          value={draft.lastName}
          onChange={(v) => set({ lastName: v })}
          isRequired
        />
      </div>
      {field("organisation", "Organisation")}
      {field("position", "Position")}
      {field("street", "Number/Street")}
      {field("poBox", "PO Box")}
      {field("city", "City/Town/Suburb")}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="State"
          hideRequiredIndicator
          items={STATES.map((s) => ({ id: s, label: s }))}
          selectedKey={draft.state || null}
          onSelectionChange={(k) => set({ state: k ? String(k) : "" })}
        >
          {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
        </Select>
        {field("postcode", "Postcode")}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {field("phoneAh", "Phone AH")}
        {field("phoneBh", "Phone BH")}
      </div>
      {field("mobile", "Mobile No.")}
      {field("email1", "Email 1")}
      {field("email2", "Email 2")}
      <TextArea
        label="Notes"
        hideRequiredIndicator
        rows={4}
        value={draft.notes}
        onChange={(v) => set({ notes: v })}
      />
    </div>
  );
}

/** A contact's dialog: its details, and Edit to change them where the person may. `startEditing` opens a new contact straight into the form. */
function ContactDialog({
  contact,
  startEditing,
  canEdit,
  onSave,
  onClose,
}: {
  contact: PropertyContact;
  startEditing: boolean;
  canEdit: boolean;
  onSave: (c: PropertyContact) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(startEditing);
  const [draft, setDraft] = useState(contact);
  const named = !!(draft.firstName.trim() || draft.lastName.trim());
  return (
    <ModalOverlay
      isOpen
      onOpenChange={(open) => !open && onClose()}
      isDismissable
    >
      <Modal className="w-full sm:max-w-136">
        <Dialog
          aria-label={editing ? "Edit property contact" : contactName(contact)}
        >
          <ModalHeader
            icon={User01}
            iconColor="gray"
            layout="horizontal"
            title={
              editing
                ? startEditing
                  ? "Add property contact"
                  : `Edit ${contactName(contact)}`
                : contactName(contact)
            }
            description={
              <ContactsTag>
                Only visible to the project team and admins
              </ContactsTag>
            }
          />
          <div className="max-h-[60vh] overflow-y-auto px-4 pt-5 sm:px-6">
            {editing ? (
              <ContactForm
                draft={draft}
                set={(p) => setDraft((d) => ({ ...d, ...p }))}
              />
            ) : (
              <ContactDetails contact={contact} />
            )}
          </div>
          <ModalFooter layout="horizontal">
            {editing ? (
              <>
                <Button
                  color="secondary"
                  size="md"
                  iconLeading={XClose}
                  onPress={() =>
                    startEditing
                      ? onClose()
                      : (setDraft(contact), setEditing(false))
                  }
                >
                  {startEditing ? "Cancel" : "Cancel edit"}
                </Button>
                <Button
                  color="primary"
                  size="md"
                  iconLeading={startEditing ? Plus : Save01}
                  isDisabled={!named}
                  onPress={() => onSave(draft)}
                >
                  {startEditing ? "Add contact" : "Save changes"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  color="secondary"
                  size="md"
                  iconLeading={XClose}
                  slot="close"
                >
                  Close
                </Button>
                {canEdit && (
                  <Button
                    color="primary"
                    size="md"
                    iconLeading={Edit05}
                    onPress={() => setEditing(true)}
                  >
                    Edit
                  </Button>
                )}
              </>
            )}
          </ModalFooter>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

/**
 * The Property Contacts value. `onChange` is given where the person may edit: in view mode it saves the record, in a card in edit mode it changes the draft (`editing`, which also offers Add
 * contact and Remove). Without it the names open a read-only dialog.
 */
export function PropertyContacts({
  value,
  onChange,
  editing = false,
}: {
  value: string;
  onChange?: (v: string) => void;
  editing?: boolean;
}) {
  const list = parseContacts(value);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState<PropertyContact | null>(null);
  const { sees } = useSeesContacts(undefined, list.map(contactName));
  if (!sees)
    return (
      <ContactsTag>Only visible to the project team and admins</ContactsTag>
    );

  const commit = (next: PropertyContact[], message: string) => {
    onChange?.(serializeContacts(next));
    // In a card in edit mode the draft is what changes; the record is saved with the card.
    if (!editing) toast.success(message);
  };
  const save = (c: PropertyContact) => {
    const exists = list.some((x) => x.id === c.id);
    commit(
      exists ? list.map((x) => (x.id === c.id ? c : x)) : [...list, c],
      exists ? "Contact saved" : "Contact added",
    );
    setOpenId(null);
    setAdding(null);
  };
  const open = list.find((c) => c.id === openId);

  const canChange = editing && !!onChange;
  const rowEdge = "border-t border-secondary first:border-t-0";

  return (
    <div className="flex w-full max-w-md flex-col">
      {list.length === 0 && !canChange && (
        <span className="text-quaternary">{NOT_PROVIDED}</span>
      )}
      {(list.length > 0 || canChange) && (
        // One bordered list, as the product's embedded tables are: a row for each contact (the name, and who they are under it), and in a card in edit mode a row to add another.
        <ul className="overflow-hidden rounded-lg border border-secondary bg-primary">
          {list.map((c) => {
            const who = [c.position, c.organisation]
              .filter((v) => v.trim())
              .join(", ");
            return (
              <li key={c.id} className={cx("flex items-center", rowEdge)}>
                <button
                  type="button"
                  onClick={() => setOpenId(c.id)}
                  className="group/contact flex min-h-14 min-w-0 flex-1 cursor-pointer flex-col justify-center gap-0.5 px-3 py-2 text-left outline-focus-ring -outline-offset-2 hover:bg-primary_hover focus-visible:outline-2"
                >
                  <span className="truncate text-sm font-medium text-primary group-hover/contact:underline">
                    {contactName(c)}
                  </span>
                  {who && (
                    <span className="truncate text-sm text-tertiary">
                      {who}
                    </span>
                  )}
                </button>
                {canChange && (
                  <span className="shrink-0 pr-2">
                    <ButtonUtility
                      size="xs"
                      color="tertiary"
                      icon={Trash01}
                      tooltip="Remove contact"
                      aria-label={`Remove ${contactName(c)}`}
                      onPress={() =>
                        commit(
                          list.filter((x) => x.id !== c.id),
                          "Contact removed",
                        )
                      }
                    />
                  </span>
                )}
              </li>
            );
          })}
          {canChange && (
            <li className={cx("px-3 py-1", rowEdge)}>
              <Button
                color="link-color"
                size="md"
                iconLeading={Plus}
                onPress={() => setAdding(blank())}
              >
                Add contact
              </Button>
            </li>
          )}
        </ul>
      )}
      {open && (
        <ContactDialog
          contact={open}
          startEditing={false}
          canEdit={!!onChange}
          onSave={save}
          onClose={() => setOpenId(null)}
        />
      )}
      {adding && (
        <ContactDialog
          contact={adding}
          startEditing
          canEdit
          onSave={save}
          onClose={() => setAdding(null)}
        />
      )}
    </div>
  );
}
