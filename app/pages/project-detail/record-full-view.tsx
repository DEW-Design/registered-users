"use client";

// VERSION 3: a record, full screen. Laid out the way full record pages read in Linear (an issue's
// full view: title and content on the left, properties on the right) and GBIF (an occurrence
// page: the record's data in sections, a summary and map beside it):
//
//   top bar      the full path on the left; Actions (the same menu as the panel) and Exit on the right
//   main column  a large header (photo or icon, name, type, scientific name), then every section as a
//                card; a card's edit icon (on hover), or a field's, puts that card in edit mode
//   right column a Record summary, the location map, and "Notes on this record", listing every
//                flagged, commented or attached field with a link that jumps to it
//
// Editing happens here, one card at a time: only the card being edited turns into fields
// (card-editor.tsx), the rest stay as they are. Its notes are added under each field. While a card is
// in edit mode its header has a "Manage concepts" checklist of that section's concepts (visibility-panel.tsx), "Add section"
// under the cards puts back a section that isn't on screen, the right column keeps the Record card with where the
// record sits, and Cancel and Save changes sit in a footer across the bottom.
// Save commits the record, its notes and the fields shown together; Cancel discards all three.
//
// Designer override of CONTRACTS 4.1, logged in CONTEXT.md: this edit form does not render FormPage,
// because the designer asked for inline editing on the record's own cards.

import {
  createElement,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ChevronDown,
  EyeOff,
  InfoCircle,
  Plus,
  Save01,
  Trash01,
  XClose,
} from "@untitledui/icons";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { DestructiveModal } from "@/components/application/modals/modal";
import { toast } from "@/components/application/toast/toast";
import { Button } from "@/components/base/buttons/button";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { SpeciesPhoto } from "@/app/pages/_shared/map-search/species-photo";
import { cx } from "@/utils/cx";
import { useSampleContent } from "@/app/_prototype-tools/sample-content";
import { useEditStore } from "./edit-store";
import {
  fromDraft,
  localId,
  missingFor,
  takeSectionIntoDraft,
  toDraft,
  type Draft,
} from "./record-form";
import {
  InheritedBody,
  InheritedMarker,
  UseParentButton,
} from "./inherited-section";
import { sampleRecord, type RecordSample } from "./record-sample";
import { RecordIcon, recordIcon } from "./record-inspector";
import { RedAlertWeedBadge } from "./red-alert-weeds";
import { RecordHeaderMeta } from "./record-header-meta";
import { RecordTypeTag } from "./record-type-tag";
import { speciesImage } from "@/app/pages/_shared/map-search/species-images";
import { SiblingPager } from "./sibling-pager";
import { Badge } from "@/components/base/badges/badges";
import { RecordQuickActions } from "./record-quick-actions";
import {
  inheritableSections,
  inheritanceSource,
  nameSubline,
  resolveInherited,
  withInherits,
  type ChildOption,
} from "./record-rules";
import {
  type MetaRow,
  type MetaSection,
  type SurveyRecord,
} from "./survey-data";
import { CardEditor } from "./card-editor";
import { FILE_ICON, NoteIndicators } from "./field-notes";
import {
  fieldNotesActions,
  hasNotes,
  recordFieldKeys,
  useFieldNotes,
  type FieldNotes,
} from "./field-notes-store";
import {
  emptyFieldKeys,
  isSectionShown,
  sectionHasContent,
  sectionFieldEntries,
  sectionKey,
  sectionRemovable,
  sectionShownInEdit,
  setHiddenFields,
  useHiddenFields,
} from "./field-visibility-store";
import {
  ExpandAllToggle,
  FullscreenToggle,
  Path,
  SectionEditIcon,
  SectionFields,
  SectionTitle,
  shownPosition,
  useDeleteRecord,
} from "./record-panel";
import { SectionFieldsMenu } from "./visibility-panel";
import { RecordExtrasSlot } from "./record-extras";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { EventShape } from "@/app/pages/_shared/record-shapes";
import { TreeView } from "@/components/application/tree-view/tree-view";
import { RecordMap } from "./record-map";
import { flashElement } from "./flash";
import {
  changedFieldKeys,
  publishSavedChanges,
  useShowSavedChanges,
} from "./record-changes";

function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-3 rounded-xl border border-secondary bg-primary p-4"
    >
      <h3 className="font-barlow text-xs font-semibold tracking-wide text-quaternary uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** The row that says who recorded: in the Observers section, or in Details for an Opportune and a Point intercept. */
function observersEntry(
  record: SurveyRecord,
): { key: string; row: MetaRow } | undefined {
  for (const s of record.sections) {
    const row = s.rows?.find((r) => r.term === "recordedBy");
    if (row) return { key: `${s.id}:${row.label}`, row };
  }
  return undefined;
}

function observerNames(record: SurveyRecord): string[] {
  const row = observersEntry(record)?.row;
  if (!row || !row.value || row.value === "Not provided") return [];
  return row.value
    .split("|")
    .map((n) => n.trim())
    .filter(Boolean);
}

const PROJECT_KEY = "project";

/**
 * Where the record sits, from the project down to this record, drawn with the records tree's own component and rows (`TreeView`,
 * the shape, the name cut with an ellipsis, the type as `RecordTypeTag` at the right), open down to the record, which is marked
 * (designer, 17 Dec 2026: "bring the tree component here"). Shown in view and while editing, so an edit always says which record
 * it is in (designer, 23 Oct 2026: "not just IDs"). Steps open their record, except while editing, when leaving would lose the edit.
 */
function Hierarchy({
  ancestors,
  current,
  onSelect,
}: {
  ancestors: SurveyRecord[];
  current: SurveyRecord;
  onSelect?: (id: string | null) => void;
}) {
  const { project } = useEditStore();
  const steps = [
    {
      key: PROJECT_KEY,
      record: null as SurveyRecord | null,
      name: project.details.shortTitle,
    },
    ...ancestors.map((a) => ({
      key: a.id,
      record: a as SurveyRecord | null,
      name: a.name,
    })),
    {
      key: current.id,
      record: current as SurveyRecord | null,
      name: current.name || "New record",
    },
  ];
  const allKeys = steps.map((st) => st.key);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(allKeys));
  const row = (i: number): ReactNode => {
    const st = steps[i];
    const isCurrent = i === steps.length - 1;
    return (
      <TreeView.Item key={st.key} id={st.key} textValue={st.name}>
        <TreeView.ItemContent
          icon={st.record ? recordIcon(st.record) : EventShape}
          className={cx(isCurrent && "bg-brand-50 hover:bg-brand-50")}
          action={
            <span className="flex shrink-0 items-center gap-2">
              {st.record ? (
                // The record itself has no tag: the header says what it is (4.3), and the card has no room for the longest.
                isCurrent ? null : (
                  <RecordTypeTag record={st.record} />
                )
              ) : (
                <Badge size="sm" color="gray">
                  Project
                </Badge>
              )}
            </span>
          }
        >
          <span
            className={cx(
              "block min-w-0 truncate",
              isCurrent ? "text-brand-secondary" : "text-secondary",
              !!st.record?.scientificName &&
                st.record.scientificName === st.record.name &&
                "italic",
            )}
            title={st.name}
          >
            {st.name}
          </span>
        </TreeView.ItemContent>
        {i < steps.length - 1 && row(i + 1)}
      </TreeView.Item>
    );
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-tertiary">Location in hierarchy</p>
      <TreeView
        aria-label="Location in hierarchy"
        showConnectors
        chevronHover
        size="md"
        selectionMode="none"
        expandedKeys={expanded}
        onExpandedChange={(keys) => setExpanded(new Set([...keys].map(String)))}
        onAction={(key) => {
          if (key !== current.id)
            onSelect?.(key === PROJECT_KEY ? null : String(key));
        }}
      >
        {row(0)}
      </TreeView>
    </div>
  );
}

/**
 * While editing, Add section puts back a section of this record that is not on screen (removed, hidden or empty). It is
 * always there while editing, so adding a section can be found; with every section on screen it is disabled and says so.
 */
function AddSectionMenu({
  sections,
  onAdd,
}: {
  sections: MetaSection[];
  onAdd: (id: string) => void;
}) {
  if (sections.length === 0)
    return (
      <div className="flex items-center gap-3">
        <Button color="secondary" size="sm" iconLeading={Plus} isDisabled>
          Add section
        </Button>
        <p className="text-sm text-tertiary">
          Every section is on this record.
        </p>
      </div>
    );
  return (
    <Dropdown.Root>
      <Button
        color="secondary"
        size="sm"
        iconLeading={Plus}
        iconTrailing={ChevronDown}
        className="self-start"
      >
        Add section
      </Button>
      <Dropdown.Popover placement="bottom start" className="w-60">
        <Dropdown.Menu
          aria-label="Add a section"
          onAction={(key) => onAdd(String(key))}
        >
          {sections.map((section) => (
            <Dropdown.Item
              key={section.id}
              id={section.id}
              label={section.title}
            />
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown.Root>
  );
}

/**
 * Remove section, in the header of a card being edited. A section holding a field that must stay (an ID, a name, a
 * start date) can't be removed: the control stays, disabled, and its tooltip says why.
 */
function RemoveSectionButton({
  title,
  removable,
  onPress,
}: {
  title: string;
  removable: boolean;
  onPress: () => void;
}) {
  return (
    <Tooltip
      title={
        removable
          ? `Remove ${title.toLowerCase()}`
          : `${title} holds required fields, so it can't be removed`
      }
    >
      <TooltipTrigger
        aria-label={`Remove ${title}`}
        // Not isDisabled: a disabled button shows no tooltip, and the tooltip is what says why.
        aria-disabled={!removable || undefined}
        onPress={removable ? onPress : undefined}
        className={cx(
          "flex size-9 items-center justify-center rounded-lg text-fg-quaternary outline-focus-ring focus-visible:outline-2",
          removable
            ? "cursor-pointer hover:bg-primary_hover hover:text-fg-error-secondary"
            : "cursor-not-allowed opacity-40",
        )}
      >
        <Trash01 className="size-4" />
      </TooltipTrigger>
    </Tooltip>
  );
}

export interface EditTarget {
  /** A section id, or "*" for every card at once (Edit record). */
  sectionId: string;
  fieldKey?: string;
  /** The section is being added from the "+" menu: it is put back on the record (every field shown) as the edit opens. */
  addSection?: boolean;
}

const ALL = "*";

interface Session {
  /** The cards in edit mode, in the order they were opened ("*" = every card). More can join while editing. */
  sectionIds: string[];
  focusField?: string;
  draft: Draft;
  notes: Record<string, FieldNotes>;
  hidden: Set<string>;
  /** The sections that are the parent event's, not entered here (`SurveyRecord.inherits`): shown shaded, with an Override. */
  inheriting: Set<string>;
  dirty: boolean;
  attempted: boolean;
}

export function RecordFullView({
  record,
  onSelect,
  onAdd,
  onExit,
  initialEdit,
  onEditingChange,
  isNew = false,
  onCreated,
  onDiscardNew,
  variant = "full",
  foldedInEdit,
}: {
  /** "panel": the same record and edit, laid out to fit the details panel beside the list (one column, no right-hand
   *  column, no full-screen control), so Edit happens where it was started (designer, 23 Oct 2026). */
  variant?: "full" | "panel";
  record: SurveyRecord;
  onSelect: (id: string | null) => void;
  onAdd: (parent: SurveyRecord | null, option: ChildOption) => void;
  onExit: () => void;
  /** Opens with this card (and field) in edit mode. */
  initialEdit?: EditTarget;
  /** Told when a card goes in or out of edit mode, so the full-screen view can block dismissal. */
  onEditingChange?: (editing: boolean) => void;
  /** A record being added: every card starts in edit mode, and it only joins the list on save. */
  isNew?: boolean;
  onCreated?: (record: SurveyRecord) => void;
  /** Cancelling a new record. */
  onDiscardNew?: () => void;
  /** Cards that start folded while the record is edited (record-rules.ts `occurrenceStart`). A folded card opens and closes like a card being read, and keeps what it holds. */
  foldedInEdit?: string[];
}) {
  const store = useEditStore();
  const panel = variant === "panel";
  const notes = useFieldNotes();
  const savedHidden = useHiddenFields(record.id, record);
  // A section whose fields are all empty is left out of the view (it still shows in edit mode).
  const hasContent = (section: MetaSection) =>
    sectionHasContent(section, (k) => hasNotes((notes[record.id] ?? {})[k]));
  // Scoped to this view: the details panel behind it renders the same ids.
  const rootRef = useRef<HTMLDivElement>(null);
  const del = useDeleteRecord(record, (parentId) => {
    onSelect(parentId);
    onExit();
  });

  const begin = (target: EditTarget): Session => {
    // Empty concepts start hidden: they are added by ticking them in the section's Manage concepts checklist.
    const locked = new Set(
      record.sections
        .flatMap((x) => sectionFieldEntries(x))
        .filter((f) => f.locked)
        .map((f) => f.key),
    );
    const hidden = new Set([
      ...savedHidden,
      ...[...emptyFieldKeys(record)].filter((k) => !locked.has(k)),
    ]);
    const added = target.addSection
      ? record.sections.find((x) => x.id === target.sectionId)
      : undefined;
    if (added) {
      hidden.delete(sectionKey(added.id));
      for (const f of sectionFieldEntries(added)) hidden.delete(f.key);
    }
    return {
      sectionIds: [target.sectionId],
      focusField: target.fieldKey,
      draft: toDraft(record, store.artefactsFor(record.id)),
      notes: { ...(notes[record.id] ?? {}) },
      hidden,
      // A record that takes sections from its parent event starts with those inherited; pressing the edit icon of one is choosing to override it.
      inheriting: new Set(
        (record.inherits ?? []).filter((id) => id !== target.sectionId),
      ),
      dirty: !!added,
      attempted: false,
    };
  };
  const [session, setSession] = useState<Session | null>(() =>
    isNew
      ? begin({ sectionId: ALL })
      : initialEdit && store.canEdit
        ? begin(initialEdit)
        : null,
  );
  // The Pre-fill sample content switch (Prototype tools): every question the new record asks, with every concept shown. Only a record being added has it.
  const sampled: RecordSample | null = session
    ? { draft: session.draft, hidden: session.hidden, notes: session.notes }
    : null;
  const sampleKey = useSampleContent<RecordSample | null>({
    value: sampled,
    onChange: (next) =>
      next && setSession((s) => (s ? { ...s, ...next, dirty: true } : s)),
    sample: () => sampled && sampleRecord(sampled, localId),
    enabled: isNew && session !== null,
  });
  const [confirm, setConfirm] = useState<null | "cancel" | "exit">(null);
  // A section added from "+" may sit far down the record: once it is drawn, take the eye to it.
  const [reveal, setReveal] = useState<string | null>(
    initialEdit?.addSection ? initialEdit.sectionId : null,
  );
  useEffect(() => {
    if (!reveal) return;
    const t = setTimeout(() => {
      const el = rootRef.current?.querySelector<HTMLElement>(
        `[id="full-card-${reveal}"]`,
      );
      el?.scrollIntoView({ block: "start", behavior: "smooth" });
      flashElement(el);
      setReveal(null);
    }, 400);
    return () => clearTimeout(t);
  }, [reveal]);
  // Cards are accordions too: all open to start; a card in edit mode always stays open.
  const [closedCards, setClosedCards] = useState<Set<string>>(
    () => new Set(foldedInEdit ?? []),
  );
  const editing = session !== null;

  // After a Save: open the cards the change is in, then scroll to the first changed field and hold the highlight on each.
  useShowSavedChanges(
    record.id,
    rootRef,
    (cards) =>
      setClosedCards(
        (c) => new Set([...c].filter((id) => !cards.includes(id))),
      ),
    !editing,
  );

  useEffect(() => {
    onEditingChange?.(editing);
  }, [editing, onEditingChange]);

  // Other cards stay editable while one is being edited: their edit icon adds them to the same edit.
  const startEdit = (sectionId: string, fieldKey?: string) => {
    if (!store.canEdit) return;
    if (!session) {
      setSession(begin({ sectionId, fieldKey }));
      return;
    }
    setSession((s) =>
      s && !s.sectionIds.includes(ALL) && !s.sectionIds.includes(sectionId)
        ? {
            ...s,
            sectionIds: [...s.sectionIds, sectionId],
            focusField: fieldKey ?? s.focusField,
          }
        : s
          ? { ...s, focusField: fieldKey ?? s.focusField }
          : s,
    );
  };
  const allEditing = !!session?.sectionIds.includes(ALL);
  const firstEditing = session
    ? allEditing
      ? record.sections[0].id
      : session.sectionIds[0]
    : undefined;
  // Sections not on the record when viewed (removed, hidden or empty): what "+" > Add section offers.
  const offRecord = record.sections.filter(
    (x) => !isSectionShown(x, savedHidden) || !hasContent(x),
  );
  const update = (p: Partial<Session>) =>
    setSession((s) => (s ? { ...s, ...p, dirty: true } : s));
  // Remove section: the whole card comes off the record (its values are kept, and Add section puts it back).
  const removeSection = (sectionId: string) => {
    const title =
      record.sections.find((x) => x.id === sectionId)?.title ?? "Section";
    update({
      hidden: new Set([...(session?.hidden ?? []), sectionKey(sectionId)]),
    });
    toast.success(`${title} removed`, {
      description: "Add section puts it back. Nothing changes until you save.",
    });
  };
  // Add section: show every field of it, put it in edit mode with the rest, and take the eye to it.
  const addSection = (sectionId: string) => {
    const section = record.sections.find((x) => x.id === sectionId);
    if (!section) return;
    setSession((s) => {
      if (!s) return s;
      const next = new Set(s.hidden);
      next.delete(sectionKey(sectionId));
      for (const f of sectionFieldEntries(section)) next.delete(f.key);
      return {
        ...s,
        hidden: next,
        sectionIds:
          s.sectionIds.includes(ALL) || s.sectionIds.includes(sectionId)
            ? s.sectionIds
            : [...s.sectionIds, sectionId],
        dirty: true,
      };
    });
    setTimeout(() => {
      const el = rootRef.current?.querySelector<HTMLElement>(
        `[id="full-card-${sectionId}"]`,
      );
      el?.scrollIntoView({ block: "start", behavior: "smooth" });
      flashElement(el);
    }, 60);
  };
  const missing = session ? missingFor(session.draft) : [];
  // Where an inheriting record's sections come from, named as a person names it ("Transect TR00501"), and which of its sections it can take at all.
  const inheritable =
    record.inherits !== undefined
      ? inheritableSections(record, record.sections, store.recordById)
      : [];
  const sourceName = (sectionId: string) => {
    const src = inheritanceSource(sectionId, record, store.recordById);
    return src ? `${src.type} ${src.code}` : "";
  };
  const override = (sectionId: string) =>
    setSession((s) =>
      s
        ? {
            ...s,
            inheriting: new Set(
              [...s.inheriting].filter((id) => id !== sectionId),
            ),
            dirty: true,
          }
        : s,
    );
  const takeFromParent = (sectionId: string) =>
    setSession((s) => {
      const src = inheritanceSource(sectionId, record, store.recordById);
      return s && src
        ? {
            ...s,
            draft: takeSectionIntoDraft(s.draft, src, sectionId),
            inheriting: new Set([...s.inheriting, sectionId]),
            dirty: true,
          }
        : s;
    });

  const save = () => {
    if (!session) return;
    if (missing.length > 0) {
      setSession({ ...session, attempted: true });
      rootRef.current
        ?.querySelector(`[id="full-card-${firstEditing}"]`)
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    // What is stored: the sections still inherited are left empty and named in `inherits`; the event holds them.
    const entered = fromDraft(session.draft, store.records);
    const next =
      record.inherits !== undefined
        ? withInherits(entered, [...session.inheriting])
        : entered;
    // What the person will read, for the highlight and the hidden concepts.
    const shown = resolveInherited(next, store.recordById);
    if (isNew) store.addRecord(next);
    else store.saveRecord(next);
    if (!isNew) {
      const keys = changedFieldKeys(record, shown);
      publishSavedChanges(record.id, keys);
    }
    fieldNotesActions.setRecordNotes(record.id, session.notes);
    // Only a choice to hide a field with a value is kept: an empty field is left out anyway.
    const empty = emptyFieldKeys(shown);
    setHiddenFields(
      record.id,
      new Set([...session.hidden].filter((k) => !empty.has(k))),
      shown,
      session.hidden,
    );
    const title = allEditing
      ? next.name
      : session.sectionIds.length > 1
        ? "Changes"
        : (record.sections.find((s) => s.id === session.sectionIds[0])?.title ??
          "Changes");
    toast.success(isNew ? `${next.name} added` : `${title} saved`, {
      description:
        "Changes are kept in this browser. This preview has no backend.",
    });
    if (isNew) onCreated?.(next);
    setSession(null);
  };
  const discard = () => {
    setSession(null);
    if (isNew) onDiscardNew?.();
  };
  const cancel = () => (session?.dirty ? setConfirm("cancel") : discard());
  const exit = () =>
    session?.dirty ? setConfirm("exit") : isNew ? discard() : onExit();

  const [lat, lon] = shownPosition(record);
  const hasLocation = record.sections.some((s) => s.withMap);
  const hidden = session ? session.hidden : savedHidden;
  const noted = Object.entries(notes[record.id] ?? {})
    .filter(([, n]) => hasNotes(n))
    .map(([key, n]) => {
      const [sectionId, label] = [
        key.slice(0, key.indexOf(":")),
        key.slice(key.indexOf(":") + 1),
      ];
      return {
        key,
        sectionId,
        label,
        section:
          record.sections.find((s) => s.id === sectionId)?.title ?? sectionId,
        n,
      };
    })
    .filter((x) => recordFieldKeys(record).has(x.key));

  const jumpTo = (key: string) => {
    const el = rootRef.current?.querySelector<HTMLElement>(
      `[id="field-${record.id}-${key}"]`,
    );
    if (!el) return;
    // Open its card first if it was folded, then show where the field is.
    const sectionId = key.slice(0, key.indexOf(":"));
    setClosedCards((c) => {
      if (!c.has(sectionId)) return c;
      const next = new Set(c);
      next.delete(sectionId);
      return next;
    });
    setTimeout(() => {
      flashElement(
        rootRef.current?.querySelector<HTMLElement>(
          `[id="field-${record.id}-${key}"]`,
        ),
      );
      rootRef.current
        ?.querySelector<HTMLElement>(`[id="field-${record.id}-${key}"] button`)
        ?.focus({ preventScroll: true });
    }, 60);
  };
  return (
    <div ref={rootRef} className="flex min-h-full flex-col">
      <div
        className={cx(
          "sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-secondary bg-primary",
          panel ? "px-4 py-2" : "px-8 py-2.5",
        )}
      >
        <Path
          ancestors={store.ancestorsOf(record)}
          current={record}
          onSelect={onSelect}
        />
        <div className="flex shrink-0 items-center gap-3">
          {!isNew && !editing && (
            <SiblingPager record={record} onSelect={onSelect} />
          )}
          {!panel && <FullscreenToggle isFullscreen onToggle={exit} />}
        </div>
      </div>

      <div
        className={cx(
          "grid w-full flex-1 grid-cols-1",
          panel
            ? "gap-6 p-5"
            : "mx-auto max-w-6xl gap-10 px-8 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]",
        )}
      >
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              {record.scientificName && speciesImage(record.scientificName) && (
                <SpeciesPhoto
                  scientificName={record.scientificName}
                  alt={record.name}
                  fallbackIcon={recordIcon(record)}
                  className="size-14"
                />
              )}
              <div className="flex min-w-0 flex-col gap-1">
                {/* The kind's shape leads the name, as in the tree; the type is the strip's Type, said once (designer, 17 Dec 2026: "extremely messy"). */}
                <div className="flex items-start gap-2">
                  <RecordIcon
                    record={record}
                    className="mt-2 size-4 shrink-0"
                  />
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h1
                      className={cx(
                        "font-semibold text-balance text-primary",
                        panel ? "text-xl" : "text-2xl",
                        !isNew &&
                          record.scientificName === record.name &&
                          "italic",
                      )}
                    >
                      {isNew
                        ? `New ${(record.kind === "event" ? record.type : `${record.type} ${record.kind}`).toLowerCase()}`
                        : record.name}
                    </h1>
                  </div>
                </div>
                {!isNew && nameSubline(record) && (
                  <p
                    className={cx(
                      "text-base text-tertiary",
                      nameSubline(record)?.italic && "italic",
                    )}
                  >
                    {nameSubline(record)?.text}
                  </p>
                )}
              </div>
            </div>
            {!editing && !isNew && (
              <div className="shrink-0">
                <RecordQuickActions
                  record={record}
                  onAdd={(o) => onAdd(record, o)}
                  onEdit={() => startEdit(ALL)}
                  onDuplicate={onAdd}
                  onDelete={del.ask}
                  sections={offRecord}
                  onAddSection={(id) => {
                    setSession(begin({ sectionId: id, addSection: true }));
                    setReveal(id);
                  }}
                />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <RecordHeaderMeta record={record} isNew={isNew} />
            {!isNew && <RedAlertWeedBadge record={record} />}
          </div>

          {record.locationNote && (
            <p className="flex items-start gap-2 rounded-lg bg-warning-25 px-3 py-2 text-sm text-secondary">
              <InfoCircle className="mt-0.5 size-4 shrink-0 text-fg-warning-primary" />
              {record.locationNote}
            </p>
          )}

          <RecordExtrasSlot record={record} />

          {(() => {
            const visible = record.sections.filter((sec) =>
              session && (allEditing || session.sectionIds.includes(sec.id))
                ? sectionShownInEdit(sec, session.hidden)
                : isSectionShown(sec, hidden) && hasContent(sec),
            );
            const allOpen = visible.every((sec) => !closedCards.has(sec.id));
            return (
              <div className="-mb-3 flex items-center justify-between">
                <p className="text-xs font-medium text-tertiary">
                  {visible.length} sections
                </p>
                {!allEditing && (
                  <ExpandAllToggle
                    allOpen={allOpen}
                    onToggle={() =>
                      setClosedCards(
                        allOpen
                          ? new Set(visible.map((sec) => sec.id))
                          : new Set(),
                      )
                    }
                  />
                )}
              </div>
            );
          })()}

          {record.sections.map((section, i) => {
            const isEditing =
              !!session &&
              (allEditing || session.sectionIds.includes(section.id));
            const sectionHidden = !isSectionShown(section, hidden);
            if (
              isEditing
                ? !sectionShownInEdit(section, session.hidden)
                : sectionHidden || !hasContent(section)
            )
              return null;
            // The values are the parent event's, not entered here: while editing, until Override; when read, whatever the record holds.
            const inherited =
              isEditing && session
                ? session.inheriting.has(section.id)
                : !!record.inherits?.includes(section.id);
            const canUseParent =
              isEditing && inheritable.includes(section.id) && !inherited;
            // A card in edit mode is open, except one the caller folded and one that is inherited: those open and close like a card being read.
            const folded =
              isEditing && (!!foldedInEdit?.includes(section.id) || inherited);
            const isOpen =
              (isEditing && !folded) || !closedCards.has(section.id);
            const toggle = () =>
              setClosedCards((c) => {
                const next = new Set(c);
                if (next.has(section.id)) next.delete(section.id);
                else next.add(section.id);
                return next;
              });
            return (
              <section
                key={section.id}
                id={`full-card-${section.id}`}
                aria-label={section.title}
                className={cx(
                  "group/section flex scroll-mt-20 flex-col gap-3 rounded-xl border bg-primary p-5 transition-shadow",
                  isEditing && !inherited
                    ? "border-[var(--color-brand-500)] ring-4 ring-[var(--color-brand-50)]"
                    : "border-secondary",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-primary">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      disabled={isEditing && !folded}
                      onClick={toggle}
                      className="-my-1 -ml-1 flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-3 rounded-md px-1 py-1 text-left outline-focus-ring focus-visible:outline-2 disabled:cursor-default"
                    >
                      <SectionTitle record={record} section={section} />
                      {inherited && (
                        <InheritedMarker from={sourceName(section.id)} />
                      )}
                    </button>
                    {sectionHidden && (
                      <span className="inline-flex items-center gap-1 text-xs font-normal text-tertiary">
                        <EyeOff className="size-3" />
                        Hidden
                      </span>
                    )}
                  </h2>
                  <div className="flex shrink-0 items-center gap-1">
                    {isEditing && session ? (
                      inherited ? null : (
                        <>
                          {canUseParent && (
                            <UseParentButton
                              from={sourceName(section.id)}
                              onPress={() => takeFromParent(section.id)}
                            />
                          )}
                          <SectionFieldsMenu
                            section={section}
                            hidden={session.hidden}
                            onChange={(next) => update({ hidden: next })}
                          />
                          <RemoveSectionButton
                            title={section.title}
                            removable={sectionRemovable(section)}
                            onPress={() => removeSection(section.id)}
                          />
                        </>
                      )
                    ) : (
                      store.canEdit && (
                        <SectionEditIcon
                          title={section.title}
                          onPress={() => startEdit(section.id)}
                        />
                      )
                    )}
                    {(!isEditing || folded) && (
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden
                        onClick={toggle}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-md"
                      >
                        <ChevronDown
                          className={cx(
                            "size-4 text-brand-600 transition-transform duration-150",
                            isOpen && "rotate-180",
                          )}
                        />
                      </button>
                    )}
                  </div>
                </div>
                {!isOpen ? null : isEditing && session ? (
                  <>
                    {session.attempted &&
                      missing.length > 0 &&
                      section.id === firstEditing && (
                        <div role="alert">
                          <AlertFullWidth
                            contained
                            tintedBackground
                            wrap
                            color="error"
                            className="max-w-none rounded-lg border border-error-300 bg-error-50"
                            title="Details missing"
                            description={`Complete these to save: ${missing.join(", ")}.`}
                            confirmLabel="OK"
                          />
                        </div>
                      )}
                    {inherited ? (
                      <InheritedBody
                        record={record}
                        section={
                          session.draft.record.sections.find(
                            (x) => x.id === section.id,
                          ) ?? section
                        }
                        hidden={session.hidden}
                        onOverride={() => override(section.id)}
                      />
                    ) : (
                      <CardEditor
                        key={sampleKey}
                        section={
                          session.draft.record.sections.find(
                            (s) => s.id === section.id,
                          ) ?? section
                        }
                        isFirst={i === 0}
                        state={{
                          draft: session.draft,
                          patch: (p) =>
                            update({ draft: { ...session.draft, ...p } }),
                          notes: session.notes,
                          setNotes: (key, next) =>
                            update({
                              notes: { ...session.notes, [key]: next },
                            }),
                          hidden: session.hidden,
                          showErrors: session.attempted,
                          focusField: session.focusField,
                        }}
                      />
                    )}
                  </>
                ) : (
                  <SectionFields
                    record={record}
                    section={section}
                    showMap={false}
                    labelWidth="12rem"
                    hiddenOverride={session?.hidden}
                    onEditField={startEdit}
                  />
                )}
              </section>
            );
          })}

          {session && store.canEdit && (
            <AddSectionMenu
              sections={record.sections.filter((section) =>
                allEditing || session.sectionIds.includes(section.id)
                  ? !sectionShownInEdit(section, session.hidden)
                  : !isSectionShown(section, hidden) || !hasContent(section),
              )}
              onAdd={addSection}
            />
          )}
        </div>

        <aside
          className={cx(
            "flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start",
            panel && "hidden",
          )}
        >
          <SideCard title="Where it sits">
            {!session && observerNames(record).length > 0 && (
              <div className="flex flex-col gap-1 text-sm">
                <span className="text-tertiary">
                  {observerNames(record).length > 1 ? "Observers" : "Observer"}
                </span>
                <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-primary">
                  {observerNames(record).map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            <Hierarchy
              ancestors={store.ancestorsOf(record)}
              current={record}
              onSelect={editing ? undefined : onSelect}
            />
          </SideCard>
          {!session && (
            <>
              {hasLocation && (
                <SideCard title="Location">
                  <RecordMap
                    record={record}
                    lat={lat}
                    lon={lon}
                    className="h-44"
                  />
                  <p className="text-xs text-tertiary">
                    {record.locationNote
                      ? "Shown only as a block: this is a restricted record."
                      : `${lat.toFixed(3)}, ${lon.toFixed(3)} (GDA2020)`}
                  </p>
                </SideCard>
              )}

              <SideCard title="Notes on this record">
                {noted.length === 0 ? (
                  <p className="text-sm text-tertiary">
                    No flags, comments or files yet.
                    {store.canEdit ? " Edit a concept to add one." : ""}
                  </p>
                ) : (
                  <ul className="-mx-2 flex flex-col">
                    {noted.map((x) => (
                      <li key={x.key}>
                        <button
                          type="button"
                          onClick={() => jumpTo(x.key)}
                          className="flex w-full flex-col gap-1 rounded-md px-2 py-2 text-left outline-focus-ring hover:bg-primary_hover focus-visible:outline-2"
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-medium text-primary">
                              {x.label}
                            </span>
                            <NoteIndicators notes={x.n} />
                          </span>
                          <span className="text-xs text-tertiary">
                            {x.section}
                          </span>
                          {x.n.files.slice(0, 2).map((f) => (
                            <span
                              key={f.id}
                              className="flex items-center gap-1.5 text-xs text-secondary"
                            >
                              {createElement(FILE_ICON[f.kind], {
                                className: "size-3.5 text-fg-quaternary",
                              })}
                              <span className="truncate">{f.name}</span>
                            </span>
                          ))}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </SideCard>
            </>
          )}
        </aside>
      </div>

      {session && (
        // The bar sticks to the bottom of what scrolls: the page in the full view, the panel's own body in the panel (designer, 17 Dec 2026:
        // "the edit bar at the bottom falls out of place"). It was fixed to the window, so in the panel it ran past the panel's rounded
        // corners and hung below the panel's edge. In the panel the panel's `overflow-hidden` rounds it; there is no shadow, as the full
        // view's has none.
        <div className="sticky bottom-0 z-20 mt-auto border-t border-secondary bg-primary">
          <div
            className={cx(
              "flex w-full items-center justify-end gap-3",
              panel ? "px-5 py-3" : "mx-auto max-w-6xl px-8 py-4",
            )}
          >
            {/* It says only what the person cannot see (designer, 17 Dec 2026: "of course you're editing the entire section, UX copy is
                poor"): that there are changes not saved. What is being edited is the cards in edit mode, and what Save does is its label. */}
            {session.dirty && (
              <p className="mr-auto text-sm text-tertiary">Unsaved changes</p>
            )}
            <div className="flex items-center gap-3">
              <Button iconLeading={XClose} color="secondary" onClick={cancel}>
                Cancel
              </Button>
              <Button iconLeading={Save01} color="primary" onClick={save}>
                {isNew
                  ? `Add ${(record.kind === "event" ? record.type : `${record.type} ${record.kind}`).toLowerCase()}`
                  : "Save changes"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <DestructiveModal
        confirmIcon={Trash01}
        cancelIcon={ArrowLeft}
        isOpen={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Discard your changes?"
        description="You have changes that haven't been saved. Leaving now will lose them."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          const leave = confirm === "exit";
          setConfirm(null);
          if (isNew) discard();
          else {
            setSession(null);
            if (leave) onExit();
          }
        }}
      />
      {del.modal}
    </div>
  );
}
