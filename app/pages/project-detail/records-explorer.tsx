"use client";

// VERSION 3 of the Project records explorer (on the project page), once compared through
// the Version floating button. Same list, filter and search as the current version, plus:
// - the list and the details panel are split by a handle you can drag (or move with the arrow keys),
//   so either side can be widened;
// - the details panel is the cleaner v3 panel (record-panel.tsx) with every action in one toolbar;
// - full screen shows the record wide (record-full-view.tsx). Edit, a section's edit icon or a
//   field's opens it there with that one card in edit mode; Add inside opens a new record full
//   screen with every card in edit mode and the Concepts shown panel, as editing does.
// - the tree has one Expand all / Collapse all toggle in its own header, beside the record count
//   (the VS Code explorer and GitHub file tree pattern), instead of two links in the toolbar.
// - the search is the shared ToolbarSearch, the same 384px as every list (CONTRACTS 4.2c).

// Project records explorer: one toolbar, then the records (tree or table) beside the record inspector.
// Tree and table show the same filtered set and share one selection, so switching view never loses
// your place. The tree keeps a record's parents visible when a filter or search hides its siblings,
// so a match is always read in context (Site > Quadrat > Occurrence).
//
// Record types are filtered with the same Filter button the other lists use, in two levels: Events,
// Occurrences and Observations, each with its own types. The inspector can go full screen (its own
// button, or a double-click on a tree item or a table row).

import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type MouseEvent,
} from "react";
import {
  ToggleButton,
  ToggleButtonGroup,
  type Key,
  type SortDescriptor,
} from "react-aria-components";
import {
  Database01,
  Dataflow03,
  Flag01,
  Table as TableIcon,
  Tag01,
} from "@untitledui/icons";
import { FittedText } from "@/app/pages/_shared/fitted-text";
import { Badge } from "@/components/base/badges/badges";
import { MethodologyBadge, useMethodologyLabel } from "./methodology-badge";
import { RecordTypeTag } from "./record-type-tag";
import { ToolbarSearch } from "@/app/pages/_shared/toolbar-search";
import { Table, TableCard } from "@/components/application/table/table";
import { TreeView } from "@/components/application/tree-view/tree-view";
import { cx } from "@/utils/cx";
import { SplitHandle } from "@/components/custom/split-handle/split-handle";
import { segmentClass, segmentTrayClass } from "./segmented";
import {
  KIND_COLOR,
  KIND_LABEL,
  KIND_PLURAL,
  recordIcon,
} from "./record-inspector";
import { AddRecordMenu, ExpandAllToggle, RecordPanel } from "./record-panel";
import { ListEmptyState } from "@/app/pages/_shared/list-empty-state";
import { UploadDatasetButton } from "@/app/pages/_shared/upload-dataset-button";
import { hasDateField } from "./field-schema";
import { RecordFullView, type EditTarget } from "./record-full-view";
import { RecordFullscreenV3 } from "./record-fullscreen";
import { EventShape, KindShapeLegend } from "@/app/pages/_shared/record-shapes";
import { formatDate, type RecordKind, type SurveyRecord } from "./survey-data";
import { useEditStore } from "./edit-store";
import { useFlagCounts } from "./review-view";
import {
  type FilterSection,
  type FilterSelection,
  useSelectionFilter,
} from "@/app/pages/_shared/list-filter";
import { AttributeFilterChips } from "@/app/pages/_shared/attribute-filter";
import { FilterMenu } from "@/app/pages/_shared/filter-menu";
import {
  SAMPLING_TYPES,
  childOptions,
  commonNameOf,
  createRecord,
  duplicateRecord,
  nameSubline,
  occurrenceStart,
  type ChildOption,
} from "./record-rules";

export type KindFilter = "all" | RecordKind;

// Two levels: kind, then its types. A child's id is "kind:type".
const TYPES: Record<RecordKind, string[]> = {
  event: ["Project", "Site", "Visit", ...SAMPLING_TYPES],
  occurrence: ["Individual", "Population"],
  observation: ["Individual", "Population", "Non-biotic", "Community"],
};
const TYPE_FILTER: FilterSection = {
  id: "type",
  label: "Record type",
  icon: Tag01,
  options: (["event", "occurrence", "observation"] as RecordKind[]).map(
    (kind) => ({
      id: kind,
      label: KIND_PLURAL[kind],
      children: TYPES[kind].map((t) => ({ id: `${kind}:${t}`, label: t })),
    }),
  ),
};
const typeKey = (r: SurveyRecord) => `${r.kind}:${r.type}`;
// Records with a value flagged for review (an open questionable value on any field).
const REVIEW_FILTER: FilterSection = {
  id: "review",
  label: "Review",
  icon: Flag01,
  options: [{ id: "flagged", label: "Has flagged concepts" }],
};

// The sections the records filter offers: what kind of record, and whether it has flagged values.
const RECORD_FILTERS: FilterSection[] = [TYPE_FILTER, REVIEW_FILTER];

/** The filter that shows only one kind of record (every one of its types), or nothing for "all". */
export function filterForKind(kind: KindFilter): FilterSelection {
  return kind === "all"
    ? {}
    : { type: new Set(TYPES[kind].map((t) => `${kind}:${t}`)) };
}
export type RecordsView = "tree" | "table";

const PROJECT_NODE = "project";
const TREE_PCT = 38;

function matchesSearch(r: SurveyRecord, q: string, name: string) {
  if (!q) return true;
  const hay =
    `${name} ${r.name} ${r.code} ${r.type} ${r.scientificName ?? ""} ${commonNameOf(r.scientificName) ?? ""} ${r.summary}`.toLowerCase();
  return hay.includes(q.toLowerCase());
}

/** A quiet flag and count on a record row with values flagged for review. */
function FlagMarker({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span
      aria-label={`${count} flagged concept${count === 1 ? "" : "s"}`}
      title={`${count} flagged concept${count === 1 ? "" : "s"}`}
      className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-warning-700 tabular-nums"
    >
      <Flag01 className="size-3.5 text-fg-warning-primary" />
      {count}
    </span>
  );
}

/** What the page can ask of the records view from outside it (the header's Add menu, CONTRACTS 3.5). */
export interface RecordsExplorerHandle {
  /** Starts a new record directly under the project, as the toolbar's own "Add record" does. */
  add: (option: ChildOption) => void;
}

export function RecordsExplorer({
  ref,
  selectedId,
  onSelect,
  filter,
  onFilterChange,
  view,
  onViewChange,
  focusField,
  onEditProject,
}: {
  ref?: Ref<RecordsExplorerHandle>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  filter: FilterSelection;
  onFilterChange: (next: FilterSelection) => void;
  view: RecordsView;
  onViewChange: (next: RecordsView) => void;
  /** A field to scroll to and highlight in the details panel (from an artefact's "Open record"). */
  focusField?: { recordId: string; key: string; nonce: number } | null;
  /** The project's own Edit, in the project's header here: the page opens the Overview's editor (the project's details live there, not in this panel). */
  onEditProject?: () => void;
}) {
  // Records come from the session store, so added, edited and deleted records show here at once.
  const {
    records,
    recordById,
    ancestorsOf,
    project,
    meta,
    canEdit,
    forMethodology,
  } = useEditStore();
  const projectTitle = project.details.shortTitle;
  const methodologyLabel = useMethodologyLabel();
  const ALL_PARENT_IDS = records
    .filter((r) => records.some((c) => c.parentId === r.id))
    .map((r) => r.id);
  const [query, setQuery] = useState("");
  // Full screen: null = closed; "view" shows the record wide, where a card can go into edit mode
  // (`editTarget` opens it that way); "edit" is only for a new record being added (`creating`), which
  // is filled in on every card at once and joins the list on save.
  const [fullscreen, setFullscreen] = useState<null | "view" | "edit">(null);
  const [editTarget, setEditTarget] = useState<EditTarget | undefined>(
    undefined,
  );
  const [cardEditing, setCardEditing] = useState(false);
  // Edit started in the details panel happens in the panel (designer, 23 Oct 2026: "the edit must happen in the same
  // screen unless the user clicks and sees the expanded view"), with the records area brought to the top of the window
  // so the panel has the height. An edit started in the full view stays there. A new record added from the panel is
  // filled in there too. `for` is the selection it belongs to: picking another record leaves it.
  const [panelEdit, setPanelEdit] = useState<
    | null
    | { for: string | null; target: EditTarget; creating?: undefined }
    | { for: string | null; creating: SurveyRecord; target?: undefined }
  >(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bringToTop = () =>
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openEdit = (
    sectionId?: string,
    fieldKey?: string,
    addSection?: boolean,
  ) => {
    if (!recordById(selectedId)) return;
    setPanelEdit({
      for: selectedId,
      target: { sectionId: sectionId ?? "*", fieldKey, addSection },
    });
    bringToTop();
  };
  if (panelEdit && panelEdit.for !== selectedId) setPanelEdit(null);
  const fromPanel = useRef(false);
  const wasEditing = useRef(false);
  const onCardEditingChange = (editing: boolean) => {
    setCardEditing(editing);
    if (wasEditing.current && !editing && fromPanel.current) closeFullscreen();
    wasEditing.current = editing;
  };
  const [creating, setCreating] = useState<SurveyRecord | null>(null);
  // Option 2 of adding an occurrence (Prototype tools bar): under an event the new occurrence inherits Temporal details, Observers and Location
  // information from it and opens with those cards folded (`addFolds`); option 1 is as it was. Only an occurrence under an event is affected.
  const [addFolds, setAddFolds] = useState<string[] | undefined>(undefined);
  // Adding opens the new record full screen, every card in edit mode (the same look as editing),
  // and like edit it returns to where it started: the side panel, or the full view.
  const startAdd = (
    parent: SurveyRecord | null,
    option: ChildOption,
    origin: "panel" | "full" | "empty" = "panel",
  ) => {
    // A record's "Duplicate" starts from a copy of that record (`copyOf` sets `duplicateOf`); any other option starts blank.
    const source = option.duplicateOf
      ? records.find((r) => r.id === option.duplicateOf)
      : undefined;
    const blank = source
      ? duplicateRecord({ source, parent, recordedBy: "Olivia Wyatt", records })
      : createRecord({
          kind: option.kind,
          type: option.type,
          parent,
          name: "",
          date: new Date().toISOString().slice(0, 10),
          recordedBy: "Olivia Wyatt",
          records,
        });
    // Adding an occurrence under an event inherits its Temporal details, Observers and Location (the designer chose this way for the edition, 25 Nov 2026).
    const inherits = !source && option.kind === "occurrence";
    const start = inherits ? occurrenceStart(blank, recordById) : null;
    const record = forMethodology(start?.record ?? blank);
    setAddFolds(start?.folded.length ? start.folded : undefined);
    if (origin === "panel") {
      setPanelEdit({ for: selectedId, creating: record });
      bringToTop();
      return;
    }
    setCreating(record);
    fromPanel.current = origin === "empty";
    setFullscreen("edit");
  };
  useImperativeHandle(ref, () => ({
    add: (option) => startAdd(null, option, "empty"),
  }));
  const closeFullscreen = () => {
    fromPanel.current = false;
    wasEditing.current = false;
    setFullscreen(null);
    setCreating(null);
    setEditTarget(undefined);
    setCardEditing(false);
  };

  // The list and the panel share the row, split by a handle that drags (or moves with the arrow keys).
  // The tree takes 38% of the row to start (designer, 23 Oct 2026: 35 to 40%), the panel the rest; the table,
  // which needs its width, keeps a 440px panel beside it.
  const [panelWidth, setPanelWidth] = useState(440);
  const [treePct, setTreePct] = useState(TREE_PCT);
  const rowRef = useRef<HTMLDivElement>(null);
  const rowTotal = () => rowRef.current?.getBoundingClientRect().width ?? 1200;
  const clampWidth = (w: number) =>
    Math.round(Math.min(Math.max(w, 340), rowTotal() - 360));
  // The tree keeps at least 280px and leaves the panel at least 360px.
  const clampPct = (pct: number) => {
    const total = rowTotal();
    const px = Math.min(Math.max((pct / 100) * total, 280), total - 376);
    return Math.round((px / total) * 1000) / 10;
  };
  // The handle (components/custom/split-handle) owns the gesture; this owns the sizes.
  const onHandleMove = ({ x }: { x: number; y: number }) => {
    const box = rowRef.current?.getBoundingClientRect();
    const left = box?.left ?? 0;
    const right = box?.right ?? window.innerWidth;
    if (view === "tree")
      setTreePct(clampPct(((x - left - 8) / rowTotal()) * 100));
    else setPanelWidth(clampWidth(right - x - 8));
  };
  const onHandleStep = (step: -1 | 1) => {
    if (view === "tree") setTreePct((p) => clampPct(p + step * 2));
    else setPanelWidth((w) => clampWidth(w - step * 24));
  };
  // The tree opens at the first level only: the project and its direct children (designer, 11 Nov 2026). The person
  // expands the rest. A record already selected (a link from elsewhere) also has its parents opened, so it is visible.
  const [expanded, setExpanded] = useState<Set<Key>>(() => {
    const initial = recordById(selectedId);
    return new Set([
      PROJECT_NODE,
      ...(initial ? ancestorsOf(initial).map((a) => a.id) : []),
    ]);
  });
  const [sort, setSort] = useState<SortDescriptor>({
    column: "code",
    direction: "ascending",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const flagCounts = useFlagCounts();
  const getters = useMemo(
    () => ({
      type: typeKey,
      review: (r: SurveyRecord) =>
        (flagCounts.get(r.id) ?? 0) > 0 ? "flagged" : "",
    }),
    [flagCounts],
  );
  const filterApi = useSelectionFilter(
    RECORD_FILTERS,
    getters,
    filter,
    (next) => {
      onFilterChange(next);
      setPage(1);
    },
  );
  const filterOn = filterApi.count > 0 || query.trim() !== "";
  const matches = useMemo(
    () =>
      records.filter(
        (r) => filterApi.matches(r) && matchesSearch(r, query.trim(), r.name),
      ),
    [records, filterApi, query],
  );
  // The project is a record too (an event of type Project): the table lists it first, like the tree's root.
  const projectRow = useMemo(
    () =>
      ({
        ...records[0],
        id: PROJECT_NODE,
        code: meta.code,
        kind: "event",
        type: "Project",
        name: projectTitle,
        parentId: null,
        date: project.details.startDate?.toString() ?? "",
        scientificName: undefined,
        sections: [],
      }) as unknown as SurveyRecord,
    [records, projectTitle, project.details.startDate, meta.code],
  );
  const projectMatches =
    filterApi.matches(projectRow) &&
    matchesSearch(projectRow, query.trim(), projectRow.name);

  // Double-click a tree item or a table row: select it and open its details full screen.
  const openFullscreenFrom = (e: MouseEvent) => {
    const key = (e.target as HTMLElement)
      .closest('[role="row"][data-key]')
      ?.getAttribute("data-key");
    if (!key) return;
    onSelect(key === PROJECT_NODE ? null : key);
    setEditTarget(undefined);
    setFullscreen("view");
  };

  // Tree: matches plus every ancestor, so a match is shown where it lives.
  const matchIds = useMemo(() => new Set(matches.map((m) => m.id)), [matches]);
  const treeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const m of matches) {
      ids.add(m.id);
      for (const a of ancestorsOf(m)) ids.add(a.id);
    }
    return ids;
  }, [matches, ancestorsOf]);

  // When the selection changes (a record added, or picked from a link elsewhere), open its parents so
  // it is visible. Adjusted during render, not in an effect, so there is no extra paint.
  const selectedRecord = recordById(selectedId);
  const [openedFor, setOpenedFor] = useState<string | null>(selectedId);
  if (openedFor !== selectedId) {
    setOpenedFor(selectedId);
    if (selectedRecord)
      setExpanded(
        (e) => new Set([...e, ...ancestorsOf(selectedRecord).map((a) => a.id)]),
      );
  }
  const openKeys = expanded;
  // One toggle, not two links: it collapses when everything is open, and expands otherwise.
  const allOpen = ALL_PARENT_IDS.every((id) => expanded.has(id));

  const sorted = useMemo(() => {
    const key = sort.column as keyof SurveyRecord | "kind";
    const rows = projectMatches ? [projectRow, ...matches] : [...matches];
    rows.sort((a, b) => {
      const av = String(a[key as keyof SurveyRecord] ?? "");
      const bv = String(b[key as keyof SurveyRecord] ?? "");
      const cmp = av.localeCompare(bv, undefined, { numeric: true });
      return sort.direction === "ascending" ? cmp : -cmp;
    });
    return rows;
  }, [matches, sort, projectMatches, projectRow]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const paged = sorted.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const selected = selectedRecord;
  // A record being added in the side panel shows in the tree already, under the record it will sit under, selected (designer, 17 Dec 2026: "If I'm
  // adding a new record ... I need to see a preview of where it's sitting under ... WYSIWYG"). It is not saved: the row is a preview, and goes with the form.
  const pending = panelEdit?.creating ?? null;
  const treeSelectedKey = pending?.id ?? selectedId ?? PROJECT_NODE;
  // The preview row can be far down a long tree: bring it into view once, when the add starts (the tree's own scroller, not the page).
  const pendingId = pending?.id;
  useEffect(() => {
    if (!pendingId) return;
    const t = setTimeout(() => {
      const row = document.querySelector<HTMLElement>(
        `[data-key="${CSS.escape(pendingId)}"]`,
      );
      let box = row?.parentElement ?? null;
      while (box && getComputedStyle(box).overflowY !== "auto")
        box = box.parentElement;
      if (!row || !box) return;
      box.scrollTop +=
        row.getBoundingClientRect().top -
        box.getBoundingClientRect().top -
        box.clientHeight / 2;
    }, 150);
    return () => clearTimeout(t);
  }, [pendingId]);

  // A row is the name, cut with an ellipsis when it is long, then its tag, which is never cut (designer, 17 Dec 2026: "What if the names were really
  // long? We can't control that."); the full name is the tooltip. The ID is not on the row: it is the first fact of the panel's header, a column of the
  // table and found by the search, so the tree keeps the room for the name ("the ids on the right ... weigh whether it is important enough to be there").
  const rowLabel = (name: string, nameClass: string) => (
    <FittedText text={name} className={nameClass} />
  );
  // The tag and the flag marker sit at the far right, where the ID was (designer, 17 Dec 2026: "why not move the tags to the far right now?"):
  // every tag lines up in one column whatever the name's length, and the name takes the rest of the row.
  const rowAction = (tag: ReactNode, flags?: ReactNode) => (
    <span className="flex shrink-0 items-center gap-2">
      {flags}
      {tag}
    </span>
  );

  const previewNode = pending ? (
    <TreeView.Item
      key={pending.id}
      id={pending.id}
      textValue={`New ${pending.type}`}
    >
      <TreeView.ItemContent
        icon={recordIcon(pending)}
        className="bg-brand-50 hover:bg-brand-50"
        action={rowAction(<RecordTypeTag record={pending} quiet />)}
      >
        {rowLabel(
          pending.kind === "event"
            ? `New ${pending.type.toLowerCase()}`
            : `New ${pending.type.toLowerCase()} ${pending.kind}`,
          "text-brand-secondary",
        )}
      </TreeView.ItemContent>
    </TreeView.Item>
  ) : null;

  const renderNode = (r: SurveyRecord) => {
    const kids = records.filter(
      (c) => c.parentId === r.id && treeIds.has(c.id),
    );
    const isMatch = !filterOn || matchIds.has(r.id);
    return (
      <TreeView.Item key={r.id} id={r.id} textValue={r.name}>
        <TreeView.ItemContent
          icon={recordIcon(r)}
          className={cx(
            r.id === treeSelectedKey && "bg-brand-50 hover:bg-brand-50",
            !isMatch && "cursor-default! hover:bg-transparent!",
          )}
          action={rowAction(
            <RecordTypeTag record={r} quiet />,
            <FlagMarker count={flagCounts.get(r.id) ?? 0} />,
          )}
        >
          {rowLabel(
            r.name,
            cx(
              r.id === treeSelectedKey
                ? "text-brand-secondary"
                : "text-secondary",
              r.scientificName === r.name && "italic",
            ),
          )}
        </TreeView.ItemContent>
        {kids.map(renderNode)}
        {pending && pending.parentId === r.id && previewNode}
      </TreeView.Item>
    );
  };

  const roots = records.filter((r) => r.parentId === null && treeIds.has(r.id));

  // The full screen record view: viewing a record wide, or a new record being added (also from the empty state).
  const fullscreenView = (
    <RecordFullscreenV3
      isOpen={fullscreen !== null}
      isEditing={fullscreen === "edit" || cardEditing}
      onClose={closeFullscreen}
      label={`${creating ? "New record" : (selected?.name ?? projectTitle)}, full screen`}
    >
      {fullscreen === "edit" && creating ? (
        <RecordFullView
          key={creating.id}
          record={creating}
          isNew
          foldedInEdit={addFolds}
          onSelect={() => {}}
          onAdd={() => {}}
          onExit={closeFullscreen}
          onEditingChange={setCardEditing}
          onCreated={(r) => {
            setCreating(null);
            onSelect(r.id);
            setEditTarget(undefined);
            if (fromPanel.current) closeFullscreen();
            else setFullscreen("view");
          }}
          onDiscardNew={() => {
            setCreating(null);
            if (fromPanel.current) closeFullscreen();
            else setFullscreen("view");
          }}
        />
      ) : selected ? (
        <RecordFullView
          key={`${selected.id}-${editTarget ? `${editTarget.sectionId}-${editTarget.fieldKey ?? ""}` : "view"}`}
          record={selected}
          onSelect={(id) => {
            setEditTarget(undefined);
            onSelect(id);
          }}
          onAdd={(parent, o) => startAdd(parent, o, "full")}
          onExit={closeFullscreen}
          initialEdit={editTarget}
          onEditingChange={onCardEditingChange}
        />
      ) : (
        <div className="mx-auto w-full max-w-3xl py-8">
          <RecordPanel
            record={undefined}
            onSelect={onSelect}
            onEdit={openEdit}
            onEditProject={onEditProject}
            onAdd={startAdd}
            onFullscreen={closeFullscreen}
          />
        </div>
      )}
    </RecordFullscreenV3>
  );

  // A project with no records yet (a project just created): one empty state in place of the toolbar, the tree and the
  // panel, with the two ways to start: upload a dataset (the primary button) or add records (secondary; the project's own "Add inside" menu,
  // grouped as Events, Occurrences and Observations). The designer, 20 Nov 2026: Upload a dataset is primary and Add records secondary.
  if (records.length === 0)
    return (
      <div className="flex min-h-[560px] flex-col rounded-xl border border-secondary bg-primary">
        <ListEmptyState
          icon={Database01}
          title="No records yet"
          description={
            canEdit
              ? "Upload a dataset to bring in this project's records, or start by adding an event, occurrence or observation."
              : "Records appear here once a dataset is uploaded to this project."
          }
        >
          <UploadDatasetButton
            projectId={meta.id}
            label="Upload a dataset"
            color="primary"
            size="md"
          />
          {canEdit && (
            <AddRecordMenu
              options={childOptions(null, [])}
              onAdd={(o) => startAdd(null, o, "empty")}
              label="Add records"
              size="md"
              color="secondary"
            />
          )}
        </ListEmptyState>
        {fullscreenView}
      </div>
    );

  return (
    <div ref={topRef} className="flex scroll-mt-4 flex-col gap-3">
      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <ToolbarSearch
          label="Search records"
          placeholder="Search by name, ID, species or type"
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
        />

        <FilterMenu filter={filterApi} />

        <ToggleButtonGroup
          aria-label="Records view"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[view]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0];
            if (next === "tree" || next === "table") onViewChange(next);
          }}
          className={cx(segmentTrayClass, "ml-auto")}
        >
          <ToggleButton id="tree" className={segmentClass}>
            <Dataflow03 className="size-4" />
            Tree
          </ToggleButton>
          <ToggleButton id="table" className={segmentClass}>
            <TableIcon className="size-4" />
            Table
          </ToggleButton>
        </ToggleButtonGroup>
      </div>
      <AttributeFilterChips filter={filterApi} />

      {/* ── Records + inspector ── */}
      <div ref={rowRef} className="flex h-[calc(100dvh-9rem)] min-h-[560px]">
        <div
          style={view === "tree" ? { width: `${treePct}%` } : undefined}
          className={cx(
            "flex min-w-0 flex-col overflow-hidden rounded-xl border border-secondary bg-primary",
            view === "tree" ? "shrink-0" : "flex-1",
          )}
        >
          {matches.length === 0 && !(view === "table" && projectMatches) ? (
            <ListEmptyState
              icon={Database01}
              title="No records match"
              description="No record fits this search or filter."
              action={{
                label: "Show all records",
                onPress: () => {
                  setQuery("");
                  filterApi.clear();
                  setPage(1);
                },
              }}
            />
          ) : view === "tree" ? (
            <>
              <div className="flex min-h-10 shrink-0 items-center gap-2 border-b border-secondary py-1.5 pr-2 pl-4">
                <p className="text-xs font-medium text-tertiary tabular-nums">
                  {filterOn
                    ? `${matches.length} of ${records.length} records match`
                    : `${records.length} records`}
                </p>
                <KindShapeLegend
                  className="ml-auto"
                  counts={{
                    event: matches.filter((r) => r.kind === "event").length,
                    occurrence: matches.filter((r) => r.kind === "occurrence")
                      .length,
                    observation: matches.filter((r) => r.kind === "observation")
                      .length,
                  }}
                />
                {!filterOn && (
                  <ExpandAllToggle
                    allOpen={allOpen}
                    onToggle={() =>
                      setExpanded(
                        allOpen
                          ? new Set([PROJECT_NODE])
                          : new Set([PROJECT_NODE, ...ALL_PARENT_IDS]),
                      )
                    }
                  />
                )}
              </div>
              <div
                className="min-h-0 flex-1 overflow-y-auto p-2"
                onDoubleClick={openFullscreenFrom}
              >
                <TreeView
                  aria-label="Project records"
                  showConnectors
                  chevronHover
                  size="md"
                  selectionMode="none"
                  expandedKeys={
                    filterOn
                      ? new Set([PROJECT_NODE, ...treeIds])
                      : pending
                        ? new Set([
                            ...openKeys,
                            ...(pending.parentId
                              ? [
                                  pending.parentId,
                                  ...ancestorsOf(
                                    recordById(pending.parentId)!,
                                  ).map((a) => a.id),
                                ]
                              : []),
                          ])
                        : openKeys
                  }
                  // While a filter or search is on, rows shown only as context (parents of a match)
                  // are disabled: they read as context, and only the matches can be picked.
                  disabledKeys={
                    filterOn
                      ? [
                          PROJECT_NODE,
                          ...[...treeIds].filter((id) => !matchIds.has(id)),
                        ]
                      : []
                  }
                  onExpandedChange={(keys) => setExpanded(new Set(keys))}
                  onAction={(key) => {
                    if (pending && key === pending.id) return;
                    onSelect(key === PROJECT_NODE ? null : String(key));
                  }}
                >
                  <TreeView.Item id={PROJECT_NODE} textValue={projectTitle}>
                    <TreeView.ItemContent
                      icon={EventShape}
                      className={cx(
                        treeSelectedKey === PROJECT_NODE &&
                          "bg-brand-50 hover:bg-brand-50",
                      )}
                      action={rowAction(
                        methodologyLabel ? (
                          <MethodologyBadge />
                        ) : (
                          <Badge size="sm" color="gray">
                            Project
                          </Badge>
                        ),
                      )}
                    >
                      {rowLabel(
                        projectTitle,
                        treeSelectedKey === PROJECT_NODE
                          ? "text-brand-secondary"
                          : "text-secondary",
                      )}
                    </TreeView.ItemContent>
                    {roots.map(renderNode)}
                    {pending && pending.parentId === null && previewNode}
                  </TreeView.Item>
                </TreeView>
              </div>
            </>
          ) : (
            <TableCard.Root
              className="flex min-h-0 flex-1 flex-col rounded-none shadow-none ring-0"
              onDoubleClick={openFullscreenFrom}
            >
              <Table
                layout="fixed"
                className="min-w-[1100px]"
                aria-label="Project records"
                bodyScrollable
                sortDescriptor={sort}
                onSortChange={(next) => {
                  setSort(next);
                  setPage(1);
                }}
              >
                <Table.Header sticky>
                  <Table.Head
                    id="code"
                    label="ID"
                    isRowHeader
                    allowsSorting
                    className="w-[12%]"
                  />
                  <Table.Head
                    id="name"
                    label="Name"
                    allowsSorting
                    className="w-[30%]"
                  />
                  <Table.Head
                    id="kind"
                    label="Record"
                    allowsSorting
                    className="w-[12%]"
                  />
                  <Table.Head
                    id="type"
                    label="Type"
                    allowsSorting
                    className="w-[14%]"
                  />
                  <Table.Head
                    id="date"
                    label="Date"
                    allowsSorting
                    className="w-[12%]"
                  />
                  <Table.Head
                    id="parentId"
                    label="Within"
                    className="w-[20%]"
                  />
                </Table.Header>
                <Table.Body items={paged}>
                  {(r) => {
                    const Icon = recordIcon(r);
                    const parent = recordById(r.parentId);
                    return (
                      <Table.Row
                        id={r.id}
                        textValue={r.name}
                        onAction={() =>
                          onSelect(r.id === PROJECT_NODE ? null : r.id)
                        }
                        className={cx(
                          "cursor-pointer",
                          (r.id === PROJECT_NODE
                            ? selectedId === null
                            : r.id === selectedId) && "bg-brand-50",
                        )}
                      >
                        <Table.Cell>
                          <span className="text-sm whitespace-nowrap text-tertiary">
                            {r.code}
                          </span>
                        </Table.Cell>
                        <Table.Cell>
                          <div className="flex min-w-0 flex-col">
                            <span
                              className={cx(
                                "flex items-center gap-2 text-sm font-medium text-primary",
                                r.scientificName === r.name && "italic",
                              )}
                            >
                              {r.name}
                              <FlagMarker count={flagCounts.get(r.id) ?? 0} />
                            </span>
                            {nameSubline(r) && (
                              <span
                                className={cx(
                                  "text-xs text-tertiary",
                                  nameSubline(r)?.italic && "italic",
                                )}
                              >
                                {nameSubline(r)?.text}
                              </span>
                            )}
                          </div>
                        </Table.Cell>
                        <Table.Cell>
                          <Badge size="sm" color={KIND_COLOR[r.kind]}>
                            {KIND_LABEL[r.kind]}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell>
                          <span className="flex items-center gap-1.5 text-sm whitespace-nowrap text-tertiary">
                            <Icon className="size-4 text-fg-quaternary" />
                            {r.type}
                          </span>
                        </Table.Cell>
                        <Table.Cell>
                          <span className="text-sm whitespace-nowrap text-tertiary">
                            {hasDateField(r) ? formatDate(r.date) : ""}
                          </span>
                        </Table.Cell>
                        <Table.Cell>
                          <span
                            className="text-sm whitespace-nowrap text-tertiary"
                            title={parent ? parent.name : undefined}
                          >
                            {r.id === PROJECT_NODE
                              ? ""
                              : parent
                                ? parent.code
                                : meta.code}
                          </span>
                        </Table.Cell>
                      </Table.Row>
                    );
                  }}
                </Table.Body>
              </Table>
              <TableCard.PaginationNumbered
                page={currentPage}
                pageCount={pageCount}
                onPageChange={setPage}
                pageSize={pageSize}
                onPageSizeChange={(n) => {
                  setPageSize(n);
                  setPage(1);
                }}
                pageSizeOptions={[10, 25, 50]}
                totalCount={sorted.length}
              />
            </TableCard.Root>
          )}
        </div>

        <SplitHandle
          orientation="vertical"
          label="Resize the list and the details panel"
          value={view === "tree" ? treePct : panelWidth}
          onMove={onHandleMove}
          onStep={onHandleStep}
          onReset={() =>
            view === "tree" ? setTreePct(TREE_PCT) : setPanelWidth(440)
          }
        />

        <aside
          key={selectedId ?? "project"}
          aria-label="Record details"
          style={view === "tree" ? undefined : { width: panelWidth }}
          className={cx(
            "flex min-w-0 flex-col overflow-hidden rounded-xl border border-secondary bg-primary",
            view === "tree" ? "flex-1" : "shrink-0",
          )}
        >
          {panelEdit && (panelEdit.creating || selected) ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <RecordFullView
                key={panelEdit.creating?.id ?? `${selectedId}-edit`}
                variant="panel"
                record={panelEdit.creating ?? selected!}
                isNew={!!panelEdit.creating}
                foldedInEdit={panelEdit.creating ? addFolds : undefined}
                initialEdit={panelEdit.target}
                onSelect={onSelect}
                onAdd={(parent, o) => startAdd(parent, o, "panel")}
                onExit={() => setPanelEdit(null)}
                onEditingChange={(editing) => !editing && setPanelEdit(null)}
                onCreated={(r) => {
                  setPanelEdit(null);
                  onSelect(r.id);
                }}
                onDiscardNew={() => setPanelEdit(null)}
              />
            </div>
          ) : (
            <RecordPanel
              record={selected}
              focusField={
                focusField && focusField.recordId === selected?.id
                  ? focusField
                  : null
              }
              onSelect={onSelect}
              onEdit={openEdit}
              onEditProject={onEditProject}
              onAdd={startAdd}
              onFullscreen={() => {
                setEditTarget(undefined);
                setFullscreen("view");
              }}
            />
          )}
        </aside>
        {fullscreenView}
      </div>
    </div>
  );
}
