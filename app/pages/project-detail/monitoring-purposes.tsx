"use client";

// Monitoring Purposes: why a visit was made, and what was done about it (the BCM application's Monitoring Assessment form, Monitoring Purp tab, 6 Dec 2026).
//
// A record row of type "purposes". Its value is a JSON list of groups, as the events and contacts rows' are, so a draft, a save and the change tint work on it as on any row. The form takes up to
// three groups (the concept sheet: "new (up to 3)" for the purposes and for the management actions); a group is a Monitoring Purpose, its Management Action and its Action Details, and each is
// numbered by its place: Monitoring Purpose 1, Management Action 1, Action Details 1, then 2 and 3. The designer: a maximum of three, each a group, "the best possible way to load and view".
//
// View: only the groups that were filled in, each a block of rows with the group's numbered labels; a field left empty is omitted, as on any record. Edit: each group is a block of its three fields
// with a remove icon at its first field, and "Add monitoring purpose" is the last row, disabled with "Up to 3" once there are three. Removing a group renumbers the ones after it.
//
// The purpose and the action are dropdowns (the designer, 6 Dec 2026), of the BCM's lists (tblMonPurp, flagged "?" in the concept sheet, and tblManAct). The values of those lists are in neither the
// sheet nor the manual and are not known yet, so MONITORING_PURPOSES and MANAGEMENT_ACTIONS below hold placeholder options, named as such, and nothing else in the product reads them: replace the
// two lists and every dropdown follows. A value a record already holds that is not in the list is still shown and kept.
//
// The limit is said first: the edit list opens with how many of three are added, so nobody meets it at the third.

import { Plus, Trash01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { cx } from "@/utils/cx";

export interface MonitoringGroup {
  id: string;
  purpose: string;
  action: string;
  details: string;
}

/** The form has three groups. */
export const MAX_PURPOSES = 3;

const NONE = "None recorded";

/** Placeholder options: the BCM's lists of monitoring purposes (tblMonPurp) and management actions (tblManAct) are not known yet. Replace these two lists. */
export const MONITORING_PURPOSES = [
  "Purpose option 1",
  "Purpose option 2",
  "Purpose option 3",
];
export const MANAGEMENT_ACTIONS = [
  "Action option 1",
  "Action option 2",
  "Action option 3",
];

/** The list's options, with the value the record holds even where the list does not have it. */
const optionsOf = (list: string[], current: string) =>
  (current && !list.includes(current) ? [...list, current] : list).map((v) => ({
    id: v,
    label: v,
  }));

export function parsePurposes(value: string): MonitoringGroup[] {
  try {
    const list: unknown = JSON.parse(value);
    return Array.isArray(list)
      ? (list as Partial<MonitoringGroup>[])
          .slice(0, MAX_PURPOSES)
          .map((g, i) => ({
            id: g.id ?? `mp-${i}`,
            purpose: g.purpose ?? "",
            action: g.action ?? "",
            details: g.details ?? "",
          }))
      : [];
  } catch {
    return [];
  }
}

export const serializePurposes = (list: MonitoringGroup[]): string =>
  list.length ? JSON.stringify(list) : NONE;

const newGroup = (): MonitoringGroup => ({
  id: `mp-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  purpose: "",
  action: "",
  details: "",
});

const LIST =
  "flex w-full max-w-md flex-col overflow-hidden rounded-lg border border-secondary bg-primary";
const ROWBORDER = "border-t border-secondary first:border-t-0";

export function MonitoringPurposes({
  value,
  onChange,
  editing = false,
}: {
  value: string;
  onChange?: (value: string) => void;
  editing?: boolean;
}) {
  const list = parsePurposes(value);
  const commit = (next: MonitoringGroup[]) =>
    onChange?.(serializePurposes(next));
  const patch = (id: string, p: Partial<MonitoringGroup>) =>
    commit(list.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const full = list.length >= MAX_PURPOSES;

  if (!editing) {
    // A group left empty is not shown; the rest keep their numbers, as the form's fields do.
    const filled = list
      .map((g, i) => ({
        g,
        rows: [
          { label: `Monitoring Purpose ${i + 1}`, value: g.purpose },
          { label: `Management Action ${i + 1}`, value: g.action },
          { label: `Action Details ${i + 1}`, value: g.details },
        ].filter((r) => r.value.trim()),
      }))
      .filter((x) => x.rows.length > 0);
    if (filled.length === 0)
      return <span className="text-quaternary">{NONE}</span>;
    return (
      <ul className={LIST}>
        {filled.map(({ g, rows }) => (
          <li key={g.id} className={ROWBORDER}>
            <dl className="flex flex-col px-3">
              {rows.map((r) => (
                <div
                  key={r.label}
                  className="grid min-w-0 grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] gap-x-4 border-t border-secondary py-2.5 first:border-t-0"
                >
                  <dt className="min-w-0 text-sm text-tertiary">{r.label}</dt>
                  <dd className="min-w-0 text-sm text-balance text-primary">
                    <span className="whitespace-pre-line">{r.value}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={LIST}>
      <li className={cx("px-3 py-2 text-sm text-tertiary", ROWBORDER)}>
        Up to {MAX_PURPOSES} monitoring purposes, {list.length} added
      </li>
      {list.map((g, i) => (
        <li key={g.id} className={cx("flex flex-col gap-3 p-3", ROWBORDER)}>
          <div className="flex items-end gap-2">
            <Select
              className="min-w-0 flex-1"
              label={`Monitoring Purpose ${i + 1}`}
              placeholder="Select monitoring purpose"
              hideRequiredIndicator
              items={optionsOf(MONITORING_PURPOSES, g.purpose)}
              selectedKey={g.purpose || null}
              onSelectionChange={(k) =>
                patch(g.id, { purpose: k ? String(k) : "" })
              }
            >
              {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
            </Select>
            <ButtonUtility
              size="xs"
              color="tertiary"
              icon={Trash01}
              tooltip="Remove this group"
              aria-label={`Remove monitoring purpose ${i + 1} and its action`}
              onClick={() => commit(list.filter((x) => x.id !== g.id))}
            />
          </div>
          <Select
            label={`Management Action ${i + 1}`}
            placeholder="Select management action"
            hideRequiredIndicator
            items={optionsOf(MANAGEMENT_ACTIONS, g.action)}
            selectedKey={g.action || null}
            onSelectionChange={(k) =>
              patch(g.id, { action: k ? String(k) : "" })
            }
          >
            {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
          </Select>
          <TextArea
            label={`Action Details ${i + 1}`}
            hideRequiredIndicator
            rows={3}
            value={g.details}
            onChange={(v) => patch(g.id, { details: v })}
          />
        </li>
      ))}
      <li className={cx("px-3 py-1", ROWBORDER)}>
        <Button
          color="link-color"
          size="md"
          iconLeading={Plus}
          isDisabled={full}
          onClick={() => commit([...list, newGroup()])}
        >
          Add monitoring purpose
        </Button>
      </li>
    </ul>
  );
}
