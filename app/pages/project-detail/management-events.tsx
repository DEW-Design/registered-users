"use client";

// Management & Disturbance: the events that have happened on a site (the BCM application's Management & Disturbance tab, 3 Dec 2026).
//
// A record row of type "events". Its value is a JSON list, as a codes row's and the contacts row's are, so a draft, a save and the change tint work on it as on any row. The designer: no Custom event
// per event; Management & Disturbance is an accordion of the Site, and each event type is added when it is needed, as a custom property is, with a Date From, a Date To and Comments.
//
// The event types are the BCM's own list (Lst_Event_Types, the designer's screenshot of 3 Dec 2026). The same type can be added again: the tab is 1:many, with dates, so a Fire in 2019 and a Fire in 2021
// are two entries. On a record the entries read as a bordered list (the type, its dates, its comments). In a card in edit mode each entry is its own bordered block with a remove control, and
// "Add event type" is the last row of the list, as Add contact is in the contacts row.

import { Plus, Trash01 } from "@untitledui/icons";
import { parseDate } from "@internationalized/date";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { InputDatePicker } from "@/components/custom/date-picker/input-date-picker";
import { cx } from "@/utils/cx";
import { formatDate } from "./survey-data";

export interface ManagementEvent {
  id: string;
  eventType: string;
  dateFrom: string;
  dateTo: string;
  comments: string;
}

/** The BCM's event types (Lst_Event_Types). "Active recreaction" in the source list is a typo and is spelt here as "Active recreation". */
export const EVENT_TYPES = [
  "Active recreation",
  "Bee keeping",
  "Conservation",
  "Cropping/Horticulture",
  "Domestic stock grazing",
  "Fire",
  "Quarry",
  "Shrub clearing",
  "Tree clearing",
  "Woodcutting",
  "Grazing",
  "Other",
] as const;

const NONE = "None recorded";
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseEvents(value: string): ManagementEvent[] {
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list)
      ? (list as Partial<ManagementEvent>[]).map((e, i) => ({
          id: e.id ?? `me-${i}`,
          eventType: e.eventType ?? "",
          dateFrom: e.dateFrom ?? "",
          dateTo: e.dateTo ?? "",
          comments: e.comments ?? "",
        }))
      : [];
  } catch {
    return [];
  }
}

export const serializeEvents = (list: ManagementEvent[]): string =>
  list.length ? JSON.stringify(list) : NONE;

/** What a place that does not draw the control shows of the list: how many events. */
export const eventsCount = (value: string): string => {
  const n = parseEvents(value).length;
  return n === 0 ? NONE : n === 1 ? "1 event" : `${n} events`;
};

/** "12 Apr 2021 to 30 Jun 2021"; one date reads "From ..." or "Until ..."; none says nothing. */
function dateLine(e: ManagementEvent): string {
  const from = ISO.test(e.dateFrom) ? formatDate(e.dateFrom) : "";
  const to = ISO.test(e.dateTo) ? formatDate(e.dateTo) : "";
  if (from && to) return from === to ? from : `${from} to ${to}`;
  if (from) return `From ${from}`;
  if (to) return `Until ${to}`;
  return "";
}

const newEvent = (): ManagementEvent => ({
  id: `me-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  eventType: "",
  dateFrom: "",
  dateTo: "",
  comments: "",
});

const LIST =
  "flex w-full max-w-md flex-col overflow-hidden rounded-lg border border-secondary bg-primary";
const ROWBORDER = "border-t border-secondary first:border-t-0";

export function ManagementEvents({
  value,
  onChange,
  editing = false,
}: {
  value: string;
  onChange?: (value: string) => void;
  editing?: boolean;
}) {
  const list = parseEvents(value);
  const commit = (next: ManagementEvent[]) => onChange?.(serializeEvents(next));
  const patch = (id: string, p: Partial<ManagementEvent>) =>
    commit(list.map((e) => (e.id === id ? { ...e, ...p } : e)));

  if (!editing) {
    if (list.length === 0)
      return <span className="text-quaternary">{NONE}</span>;
    return (
      <ul className={LIST}>
        {list.map((e) => {
          const dates = dateLine(e);
          return (
            <li
              key={e.id}
              className={cx("flex flex-col gap-0.5 px-3 py-2.5", ROWBORDER)}
            >
              <span className="text-sm font-medium text-primary">
                {e.eventType || "Not provided"}
              </span>
              {dates && <span className="text-sm text-tertiary">{dates}</span>}
              {e.comments && (
                <span className="mt-1 whitespace-pre-wrap text-sm text-secondary">
                  {e.comments}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className={LIST}>
      {list.map((e, i) => {
        const from = ISO.test(e.dateFrom) ? parseDate(e.dateFrom) : null;
        const to = ISO.test(e.dateTo) ? parseDate(e.dateTo) : null;
        const before = !!from && !!to && to.compare(from) < 0;
        return (
          <li key={e.id} className={cx("flex flex-col gap-3 p-3", ROWBORDER)}>
            <div className="flex items-end gap-2">
              <Select
                className="min-w-0 flex-1"
                label="Event Type"
                placeholder="Select event type"
                items={EVENT_TYPES.map((t) => ({ id: t, label: t }))}
                selectedKey={e.eventType || null}
                onSelectionChange={(k) =>
                  patch(e.id, { eventType: k ? String(k) : "" })
                }
              >
                {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
              </Select>
              <ButtonUtility
                size="xs"
                color="tertiary"
                icon={Trash01}
                tooltip="Remove event"
                aria-label={`Remove event ${i + 1}`}
                onClick={() => commit(list.filter((x) => x.id !== e.id))}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InputDatePicker
                label="Date From"
                hideRequiredIndicator
                value={from}
                onChange={(d) =>
                  patch(e.id, { dateFrom: d ? d.toString() : "" })
                }
              />
              <InputDatePicker
                label="To"
                hideRequiredIndicator
                value={to}
                minValue={from ?? undefined}
                isInvalid={before}
                hint={before ? "Can't be before the start date" : undefined}
                onChange={(d) => patch(e.id, { dateTo: d ? d.toString() : "" })}
              />
            </div>
            <TextArea
              label="Comments"
              hideRequiredIndicator
              rows={3}
              value={e.comments}
              onChange={(v) => patch(e.id, { comments: v })}
            />
          </li>
        );
      })}
      <li className={cx("px-3 py-1", ROWBORDER)}>
        <Button
          color="link-color"
          size="md"
          iconLeading={Plus}
          onClick={() => commit([...list, newEvent()])}
        >
          Add event type
        </Button>
      </li>
    </ul>
  );
}
