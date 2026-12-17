"use client";

// The Overview tab (it was called Project until 26 Oct 2026). Same sections, cards, titles and rows as the previous (inline edit) version, less "Project at a glance" (the
// designer removed it: its counts and rows repeated what the tabs, the header and the records already say):
// Overview (Project details, Published by, Project managers); Data collection and
// storage (Geographic extent; Focus, species and method; Permits and identifiers); Privacy and
// restrictions (one card per restriction). The only difference is where editing happens: each
// card's Edit opens that card's form in the edit drawer (project-edit.tsx), built from the Add
// Project registration's own pieces.
//
// "On this page" lists every section and, under it, every card, and follows the scroll at card level.
// Public users see the same cards without Edit.
//
// CONTRACTS 4.6: each data owner contact carries its own role, shown with that contact. There is no
// "Project team" card, and no separate role field for whoever registered the project.

import { createContext, createElement, useContext, useEffect, useImperativeHandle, useRef, useState, type Key, type ReactNode, type Ref } from "react";
import { getLocalTimeZone } from "@internationalized/date";
import type { DateValue } from "react-aria-components";
import { ArrowLeft, Edit05, LockUnlocked01, Mail01, MarkerPin04, Phone01, Plus, Trash01, User01 } from "@untitledui/icons";
import { Accordion } from "@/components/base/accordion/accordion";
import { AvatarLabelGroup } from "@/components/base/avatar/avatar-label-group";
import { Badge, CountBadge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ListEmptyState } from "@/app/pages/_shared/list-empty-state";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { DestructiveModal } from "@/components/application/modals/modal";
import { toast } from "@/components/application/toast/toast";
import { LocationDetailsTable } from "@/app/pages/_shared/location-details-table";
import { ExpandableMap } from "@/app/pages/_shared/map-search/expandable-map";
import { collectionMethodLabels, EMBARGO_TYPE_OPTIONS, PROJECT_METADATA_CONCEPTS, REGISTRATION_SPECIES, SPECIES_CONCEPTS } from "@/app/pages/project-registration/data";
import { conceptLabel, conceptValueLabel } from "@/app/pages/project-registration/concept-rows";
import { usePermitNumbers } from "@/app/pages/_shared/dataset-upload/permit-numbers";
import { drawnShapeLine } from "@/app/pages/_shared/map-search/draw-tool-buttons";
import { geoExtentSummary } from "@/app/pages/project-registration/geo-extent-picker";
import { RESTRICTION_TYPE_META } from "@/app/pages/project-registration/step-3-privacy-restrictions";
import { allRecordsOf, culturalOf, isGeoExtentComplete, ownerGroupsOf, ownerLabel, type RestrictionTypeKey } from "@/app/pages/project-registration/types";
import { expectationLabel } from "@/app/pages/project-registration/restriction-fields";
import { cx } from "@/utils/cx";
import { useEditStore } from "./edit-store";
import { boundaryCentre } from "./field-schema";
import { OwnersSummary, Label, contactsNote, ownersAndPeople, useSeesContacts } from "./people-summary";
import { Chip, ExtentBlock, FoldedChapter, MethodologyBlock, Peek, PermitNumbersBlock, RestrictionRow, TaxonBlock } from "./overview-blocks";
import { contentOf } from "./overview-content";
import { sectionMeta } from "@/app/pages/project-registration/option-2/sections";
import { shownRestrictionKinds } from "@/app/pages/project-registration/option-2/form-sections";
import { CARD_TITLES, InlineCardEditor, ProjectCardDrawer, cardMissing, contactRole, roleLabel, type ProjectCardId } from "./project-edit";

export function formatDay(d: DateValue | null): string {
  return d ? d.toDate(getLocalTimeZone()).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";
}

export const RESTRICTION_DESCRIPTIONS: Record<RestrictionTypeKey, string> = {
  embargo: "The whole dataset is withheld from public release until the end date.",
  species: "Records of these species are released with less detail than the rest.",
  cultural: "Culturally sensitive data, released only as its Indigenous Information Authority agrees.",
  all: "Every record in this project is restricted.",
  locations: "Records from these locations are protected.",
  metadata: "These project details are withheld from public view.",
  other: "Any other rule on how this project's data is shared.",
};

// ── Building blocks (same look as the previous version) ──

/**
 * In version 3 a field row can be edited on its own: on hover it shows an edit icon that opens its
 * card in edit mode, focused on that field (the same as a record's fields). Not for restrictions.
 */
function useFieldEdit(): ((label: string) => void) | null {
  const layout = useContext(LayoutContext);
  const inline = useContext(InlineEditContext);
  const card = useContext(CardIdContext);
  const { canEdit } = useEditStore();
  if (layout !== "v3" || !canEdit || !card || inline.editing !== null || RESTRICTION_TYPE_META.some((m) => m.key === card)) return null;
  return (label) => inline.open(card, label);
}

function FieldEditIcon({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tooltip title={`Edit ${label.toLowerCase()}`}>
      <TooltipTrigger
        aria-label={`Edit ${label}`}
        onPress={onPress}
        className="-my-1 flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-quaternary opacity-0 outline-focus-ring transition-opacity group-hover/field:opacity-100 hover:bg-secondary hover:text-fg-quaternary_hover focus-visible:opacity-100 focus-visible:outline-2"
      >
        <Edit05 className="size-3.5" />
      </TooltipTrigger>
    </Tooltip>
  );
}

function Rows({ rows }: { rows: { label: string; value?: ReactNode; empty?: boolean }[] }) {
  const edit = useFieldEdit();
  return (
    <dl className="flex flex-col">
      {rows.map((r) => {
        const empty = r.empty || r.value === "" || r.value == null;
        return (
          <div
            key={r.label}
            className={cx(
              "grid gap-x-4 border-b border-secondary py-2.5 last:border-b-0",
              edit ? "group/field grid-cols-[minmax(0,11rem)_minmax(0,1fr)_1.75rem] px-3 transition-colors hover:bg-primary_hover" : "grid-cols-[minmax(0,11rem)_minmax(0,1fr)]",
            )}
          >
            <dt className="text-sm text-tertiary">{r.label}</dt>
            <dd className={cx("min-w-0 max-w-prose text-sm text-balance whitespace-pre-line", empty ? "text-quaternary" : "text-primary")}>{empty ? "Not provided" : r.value}</dd>
            {edit && <FieldEditIcon label={r.label} onPress={() => edit(r.label)} />}
          </div>
        );
      })}
    </dl>
  );
}

/** How a person is drawn on the Published by and Project managers cards (the designer, 30 Oct 2026: "where do I start reading? What if we could maybe look into contact cards?"). "rows" is the page as it was;
 *  the others are the options of `/proto/project-people`. Opt-in on `ProjectTab`, so the product page is unchanged until one is chosen. */
export type PeopleStyle = "rows" | "ladder" | "avatar" | "card";
const PeopleStyleContext = createContext<PeopleStyle>("rows");

/** With the `summary` Overview the cards are named as Add Project's sections are: Data owners (the hero keeps "Published by"), Species restrictions and the rest. */
/** The three chapters of the Overview, in this edition's own wording (the designer, 25 Nov 2026: the text of `sai-wips` stands over `mohan-wips`). The same as the
 *  page's sections before the Folded Overview, so the chapters and "On this page" read as the rest of the project page does. */
const CHAPTER_TITLES = { 1: "Overview", 2: "Data collection and methodology", 3: "Privacy and restrictions" } as const;
const SUMMARY_TITLES: Partial<Record<ProjectCardId, string>> = {
  owner: "Data owners",
  collection: "Methodology",
  ...Object.fromEntries((["embargo", "species", "cultural", "locations", "all", "metadata", "other"] as const).map((k) => [k, sectionMeta(k, 2).title])),
};
const TitleContext = createContext<Partial<Record<ProjectCardId, string>>>({});

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function Person({ name, role, team, email, phone, primary }: { name: string; role?: string; team?: string; email?: string; phone?: string; primary?: boolean }) {
  const edit = useFieldEdit();
  const style = useContext(PeopleStyleContext);
  const badge = primary && (
    <Badge size="sm" color="brand">
      Primary
    </Badge>
  );
  const contacts = (email || phone) && (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-tertiary">
      {email && (
        <span className="flex max-w-full min-w-0 items-center gap-1.5" title={email}>
          <Mail01 className="size-3.5 shrink-0 text-quaternary" />
          <span className="truncate">{email}</span>
        </span>
      )}
      {phone && (
        <span className="flex items-center gap-1.5">
          <Phone01 className="size-3.5 text-quaternary" />
          {phone}
        </span>
      )}
    </div>
  );
  // Role and team are one line of what the person is, the first thing under the name, not a second and a third treatment.
  const supporting = [role, team].filter(Boolean).join(", ");
  const nameText = name || <span className="text-quaternary">Name not provided</span>;

  let body: ReactNode;
  if (style === "ladder") {
    // The name is the one semibold line; everything under it is one step down.
    body = (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-primary">
          {nameText}
          {badge}
        </p>
        {supporting && <p className="text-sm text-tertiary">{supporting}</p>}
        {contacts}
      </div>
    );
  } else if (style === "avatar" || style === "card") {
    // The design system's own person (an avatar, a semibold name, one supporting line); the contact lines sit under the text, not under the avatar.
    body = (
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <AvatarLabelGroup
          size="md"
          initials={initialsOf(name)}
          title={
            <span className="flex flex-wrap items-center gap-x-2">
              {nameText}
              {badge}
            </span>
          }
          subtitle={supporting || "No role given"}
        />
        {contacts && <div className="pl-12">{contacts}</div>}
      </div>
    );
  } else {
    body = (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm font-medium text-primary">
          {nameText}
          {badge}
          {role && <span className="font-normal text-tertiary">{role}</span>}
        </p>
        {team && <p className="text-sm text-tertiary">{team}</p>}
        {contacts}
      </div>
    );
  }

  return (
    <div
      className={cx(
        "flex min-w-0 items-start gap-2",
        style === "card" ? "rounded-xl border border-secondary bg-primary p-5" : "py-2",
        edit && "group/field transition-colors hover:bg-primary_hover",
        edit && style !== "card" && "-mx-3 rounded-md px-3",
      )}
    >
      {body}
      {edit && <FieldEditIcon label={name || "contact"} onPress={() => edit(name)} />}
    </div>
  );
}

// "v3" (version 3 only): icon-only card actions that appear on hover or focus, and a content column
// that fills the width. "default" is the current version, unchanged.
const LayoutContext = createContext<"default" | "v3">("default");
/** True when the sections are drawn as one sheet (`sheet` prop): each is divided from the one above by a line and padded, not spaced apart. */
const SheetContext = createContext(false);
// Version 3 edits a card inline: which card is open, and how to open or close one.
const InlineEditContext = createContext<{
  editing: ProjectCardId | null;
  setEditing: (next: ProjectCardId | null) => void;
  /** Opens a card in edit mode, focused on one field (by its label). */
  open: (card: ProjectCardId, focusLabel?: string) => void;
  focusLabel?: string;
  /** A whole section is being edited (`SectionEditor`): its cards are not drawn, and no other edit is offered beside it. */
  sectionEditing?: boolean;
}>({ editing: null, setEditing: () => {}, open: () => {} });
const CardIdContext = createContext<ProjectCardId | null>(null);
/** With the `disclosure` prop: the sections after the first are collapsed under their headings (progressive disclosure). `mounted` holds the ones opened at least once: a section's cards are not drawn until then. */
const DisclosureContext = createContext<{ openKeys: Set<Key>; mounted: Set<Key>; onOpenKeysChange: (keys: Set<Key>) => void } | null>(null);

function CardIcon({ label, icon, onPress, always }: { label: string; icon: typeof Edit05; onPress: () => void; always?: boolean }) {
  return (
    <Tooltip title={label}>
      <TooltipTrigger
        aria-label={label}
        onPress={onPress}
        className={cx(
          "flex size-8 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-focus-ring transition-opacity hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:opacity-100 focus-visible:outline-2",
          !always && "opacity-0 group-hover/card:opacity-100",
        )}
      >
        {createElement(icon, { className: "size-4" })}
      </TooltipTrigger>
    </Tooltip>
  );
}

/**
 * A card's edit control, in the Button's smallest size (xs). An icon alone did not say that the card could be edited (the designer, 30 Nov 2026: "the user is unable to identify that this is a button they
 * can click to edit"), so it is a small secondary button that says what it does, "Edit details", shown while the card is pointed at or has focus. A card that needs details
 * keeps it on screen as "Add details". Where there is no hover (touch) it stays on screen, since there is nothing to point with.
 */
function CardEditButton({ title, needs, onPress }: { title: string; needs: boolean; onPress: () => void }) {
  return (
    <Button
      color="secondary"
      size="xs"
      iconLeading={Edit05}
      onClick={onPress}
      aria-label={needs ? `Add details to ${title.toLowerCase()}` : `Edit details of ${title.toLowerCase()}`}
      className={cx("transition-opacity focus-visible:opacity-100", !needs && "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100")}
    >
      {needs ? "Add details" : "Edit details"}
    </Button>
  );
}

function Card({ card, description, onEdit, onRemove, editFromSection = false, className, bare = false, hideTitle = false, actionsInset = false, children }: { /** The badge and icons of a card whose title is hidden sit inside its block's own padding (a restriction, a bordered block), not in the corner. */ actionsInset?: boolean; card: ProjectCardId; description?: string; onEdit: (id: ProjectCardId) => void; onRemove?: () => void; /** The card is edited with the rest of its section, from the section "Edit details" button: it draws no edit button of its own, only its Remove. */ editFromSection?: boolean; /** Where the card sits in a grid it is placed in (a row span). */ className?: string; /** No border, fill or padding of its own, while it is not being edited: what is inside it (a person, as a card) carries them. Its title and its actions stay. */ bare?: boolean; /** The block names itself (a label inside it): the title is kept for a screen reader and the actions sit at the card's top right, until the card is edited. */ hideTitle?: boolean; children: ReactNode }) {
  const { canEdit, project } = useEditStore();
  const layout = useContext(LayoutContext);
  const inline = useContext(InlineEditContext);
  const titles = useContext(TitleContext);
  const title = titles[card] ?? CARD_TITLES[card];
  const needs = cardMissing(card, project).length > 0;
  const isEditing = layout === "v3" && inline.editing === card;
  const hidden = hideTitle && layout === "v3" && !isEditing;
  const anyEditing = layout === "v3" && (inline.editing !== null || !!inline.sectionEditing);
  const stripped = bare && !isEditing;
  // Where the editing card puts its Cancel and Save changes: the foot of the card itself, pinned to the bottom of the window while the card runs past it.
  const [footerSlot, setFooterSlot] = useState<HTMLElement | null>(null);
  return (
    <section
      id={`card-${card}`}
      aria-label={title}
      className={cx(
        "group/card relative flex scroll-mt-4 flex-col gap-4",
        stripped ? "gap-3" : "rounded-xl border bg-primary p-5",
        // A card in a two-up row takes the whole row while it is edited, so its form has room.
        isEditing ? "col-span-full border-[var(--color-brand-500)] ring-4 ring-[var(--color-brand-50)]" : stripped ? "border-transparent" : needs ? "border-warning-300" : "border-secondary",
        anyEditing && !isEditing && "opacity-70",
        className,
      )}
    >
      <div className={cx("flex items-start justify-between gap-3", hidden && (actionsInset ? "absolute top-3 right-3 z-10" : "absolute top-0 right-0 z-10"))}>
        <div className={cx("flex flex-col gap-0.5", hidden && "flex-row items-center")}>
          <h3 className={cx("flex items-center gap-2 text-sm font-semibold text-primary", hidden && "sr-only")}>
            {title}
            {needs && !hidden && (
              <Badge size="sm" color="warning">
                Details needed
              </Badge>
            )}
          </h3>
          {hidden && needs && (
            <Badge size="sm" color="warning">
              Details needed
            </Badge>
          )}
          {description && <p className="text-sm text-balance text-tertiary">{description}</p>}
        </div>
        {canEdit && layout === "v3" && !anyEditing && (onRemove || !editFromSection) && (
          <div className="flex shrink-0 items-center gap-0.5">
            {onRemove && <CardIcon label={`Remove ${title.toLowerCase()}`} icon={Trash01} onPress={onRemove} />}
            {!editFromSection && <CardEditButton title={title} needs={needs} onPress={() => onEdit(card)} />}
          </div>
        )}
        {canEdit && layout === "default" && (
          <div className="flex shrink-0 items-center gap-2">
            {onRemove && <Button color="tertiary" size="sm" iconLeading={Trash01} aria-label={`Remove ${title}`} onClick={onRemove} />}
            <Button color="secondary" size="sm" iconLeading={Edit05} onClick={() => onEdit(card)} aria-label={`Edit ${title}`}>
              Edit
            </Button>
          </div>
        )}
      </div>
      {isEditing ? (
        <InlineCardEditor id={card} focusLabel={inline.focusLabel} footer={footerSlot} onClose={() => inline.setEditing(null)} onOpenNext={(next) => inline.setEditing(next)} />
      ) : (
        <CardIdContext.Provider value={card}>{children}</CardIdContext.Provider>
      )}
      {isEditing && <div ref={setFooterSlot} className="sticky bottom-0 z-10 -mx-5 -mb-5" />}
    </section>
  );
}

/**
 * A whole section edited at once (the designer, 30 Nov 2026: "why not let the user edit the whole section ... what if we have edit on the section"): every card the section holds in one
 * editing card, with one Cancel and Save changes at its foot, in the same editing treatment a card has (brand border and halo, CONTRACTS 4.8).
 */
function SectionEditor({ ids, title, onClose }: { ids: ProjectCardId[]; title: string; onClose: () => void }) {
  const [footerSlot, setFooterSlot] = useState<HTMLElement | null>(null);
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-brand-500)] bg-primary p-5 ring-4 ring-[var(--color-brand-50)]">
      <InlineCardEditor id={ids[0]} alsoIds={ids.slice(1)} title={title} footer={footerSlot} onClose={onClose} onOpenNext={() => {}} />
      <div ref={setFooterSlot} className="sticky bottom-0 z-10 -mx-5 -mb-5" />
    </div>
  );
}

function Section({ id, title, description, action, bare = false, alwaysOpen = false, count, collapsedNote, children }: { id: string; title: string; description?: string; action?: ReactNode; /** No heading: the section is already named by where it sits (the Overview tab's first section). The `id` stays, for "On this page". */ bare?: boolean; /** With `disclosure`: the section keeps its plain heading and is never closed (the Overview, the first thing read). */ alwaysOpen?: boolean; /** With `disclosure`: a count beside the title, shown open or closed. */ count?: number; /** With `disclosure`: a note beside the title while the section is closed, for what its cards would otherwise show (a card that needs details). */ collapsedNote?: ReactNode; children: ReactNode }) {
  const sheet = useContext(SheetContext);
  const disclosure = useContext(DisclosureContext);
  if (disclosure && !bare && !alwaysOpen) {
    const isOpen = disclosure.openKeys.has(id);
    // The heading is the real Accordion's toggle (the compact variant, as the user record's permissions use it). The section's cards are drawn the first time it opens and kept after, with `inert` while it is
    // closed so Tab and a screen reader skip them; the map in a closed section is not built until it is wanted (lazy loading).
    return (
      <section id={id} className={cx("scroll-mt-4", sheet && "border-t border-secondary px-6 py-3 first:border-t-0")}>
        <Accordion
          variant="compact"
          actionPlacement="beforeChevron"
          visibleWhenOpen
          openKeys={disclosure.openKeys}
          onOpenKeysChange={disclosure.onOpenKeysChange}
          items={[
            {
              id,
              title: (
                <span className="flex flex-col gap-0.5">
                  <span className="flex items-center gap-2 text-sm font-semibold text-primary">
                    {title}
                    {count !== undefined && count > 0 && <CountBadge count={count} color="gray" />}
                    {!isOpen && collapsedNote}
                  </span>
                  {description && <span className="text-sm font-normal text-balance text-tertiary">{description}</span>}
                </span>
              ),
              action,
              content: disclosure.mounted.has(id) ? (
                <div inert={!isOpen} className="flex flex-col gap-4 pt-2 pb-3">
                  {children}
                </div>
              ) : null,
            },
          ]}
        />
      </section>
    );
  }
  return (
    <section id={id} aria-label={bare ? title : undefined} className={cx("flex scroll-mt-4 flex-col gap-4", sheet && "border-t border-secondary p-6 first:border-t-0")}>
      {(!bare || action) && (
        <div className="flex items-end justify-between gap-3">
          {!bare && (
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-primary">{title}</h2>
              {description && <p className="text-sm text-balance text-tertiary">{description}</p>}
            </div>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export interface TocItem {
  id: string;
  label: string;
  children?: TocItem[];
}

// The item (section or card) whose top was last scrolled past the top of the shell's <main>.
// react-aria keeps a hidden copy of tab content, so only the visible copy of each element counts.
// A clicked item stays active while the page scrolls to it (the bottom of the page can't bring a
// late card to the top, which would otherwise hand "active" to the last item).
function useActiveItem(ids: string[]) {
  const [active, setActive] = useState<string>(ids[0]);
  const pinnedUntil = useRef(0);
  const key = ids.join("|");
  useEffect(() => {
    const list = key.split("|");
    const find = (id: string) => Array.from(document.querySelectorAll<HTMLElement>(`#${id}`)).find((el) => el.getBoundingClientRect().height > 0 && !el.closest("[inert]"));
    const update = () => {
      if (Date.now() < pinnedUntil.current) return;
      const scroller = find(list[0])?.closest("main");
      if (!scroller) return;
      const top = scroller.getBoundingClientRect().top + 96;
      let current = list[0];
      for (const id of list) {
        const el = find(id);
        if (el && el.getBoundingClientRect().top <= top) current = id;
      }
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) current = list[list.length - 1];
      setActive(current);
    };
    document.addEventListener("scroll", update, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", update, { capture: true });
  }, [key]);
  const pin = (id: string) => {
    pinnedUntil.current = Date.now() + 1000;
    setActive(id);
  };
  return { active, pin };
}

export function OnThisPage({ items, onBeforeGo }: { items: TocItem[]; /** Called before a link scrolls; returns true when it opened something (a closed section), so the scroll waits for it to finish opening. */ onBeforeGo?: (id: string) => boolean }) {
  const flat = items.flatMap((i) => [i.id, ...(i.children ?? []).map((c) => c.id)]);
  const { active, pin } = useActiveItem(flat);
  const go = (id: string) => {
    const opened = onBeforeGo?.(id) ?? false;
    pin(id);
    const scroll = () =>
      Array.from(document.querySelectorAll<HTMLElement>(`#${id}`))
        .find((el) => el.getBoundingClientRect().height > 0 && !el.closest("[inert]"))
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (opened) window.setTimeout(scroll, 350);
    else scroll();
  };
  const link = (item: TocItem, child: boolean) => {
    const isActive = active === item.id;
    const inSection = !child && item.children?.some((c) => c.id === active);
    return (
      <a
        href={`#${item.id}`}
        onClick={(e) => {
          e.preventDefault();
          go(item.id);
        }}
        aria-current={isActive ? "location" : undefined}
        // The weight never changes with the state (a heavier face is wider, so the label would reflow as the active link moved down the page): the state is the colour and the 2px bar. The focus ring is
        // drawn inside the link, because the column scrolls (`overflow-y-auto`) and clips an outline that sits outside it, and the links run flush to its edges.
        className={cx(
          "-ml-px flex min-h-8 items-center border-l-2 py-1 outline-focus-ring transition-colors focus-visible:-outline-offset-2 focus-visible:outline-2",
          "text-sm pointer-coarse:min-h-11",
          child ? "pl-6" : "pl-3",
          // One size (14px) for every link, so the type is a single step; what tells a section from the cards under it is the indent (12px against 24px) and one step of grey (gray-700 against gray-600). The section you are inside goes darker again.
          isActive
            ? "border-[var(--color-brand-500)] text-brand-secondary"
            : inSection
              ? "border-transparent text-primary"
              : cx("border-transparent hover:text-primary", child ? "text-tertiary" : "text-secondary"),
        )}
      >
        {item.label}
      </a>
    );
  };
  return (
    <nav aria-label="On this page" className="sticky top-4 hidden max-h-[calc(100dvh-8rem)] w-56 shrink-0 self-start overflow-y-auto xl:block">
      {/* The section label every column and panel uses (12px, semibold, tracked, uppercase, gray-500), set to start where the link labels do (the list's 1px rule, the link's 2px bar less the 1px it overlaps it by, and its 12px of padding), not at the column's edge. */}
      <p className="font-barlow mb-2 border-l-2 border-transparent pl-3 text-xs font-semibold tracking-wide text-quaternary uppercase">On this page</p>
      {/* Spaced by relationship (the designer, 10 Dec 2026: "improve the spacing for this ToC"): a section and its cards are rows of 32px that touch, and 12px stands between one section's group and the next. On a touch screen each row is 44px (CONTRACTS 2.16). */}
      <ul className="flex flex-col gap-3 border-l border-secondary">
        {items.map((item) => (
          <li key={item.id}>
            {link(item, false)}
            {item.children && item.children.length > 0 && (
              <ul className="flex flex-col">
                {item.children.map((c) => (
                  <li key={c.id}>{link(c, true)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ── The tab ──

/** Whether the project still has a kind of restriction it does not carry: the one test behind "Add restriction", on this tab and in the header's Add menu. */
export function hasRestrictionToAdd(restrictions: { hasRestrictions: boolean; enabledTypes: Set<RestrictionTypeKey> }): boolean {
  // What the add card can add: the kinds Add Project offers, and cultural sensitivities through its First Nations question.
  const addable: RestrictionTypeKey[] = [...shownRestrictionKinds(new Set()).map((m) => m.key), "cultural"];
  return addable.some((key) => !(restrictions.hasRestrictions && restrictions.enabledTypes.has(key)));
}

/** What the page can ask of the Overview from outside it (the header's Add menu, CONTRACTS 3.5). */
export interface ProjectTabHandle {
  /** Opens "Add restriction", as the section's own button does. */
  addRestriction: () => void;
  /** Opens the Overview chapter's editor (Project details and Data owner), as its own "Edit details" button does: the project's Edit, from the records panel (designer, 17 Dec 2026). */
  editOverview: () => void;
}

export function ProjectTab({
  ref,
  onEditingChange,
  layout = "default",
  lead,
  sheet = false,
  repeatHeaderFacts = true,
  overviewHeading = true,
  sheetTop,
  disclosure = false,
  peopleStyle = "rows",
  summary = false,
}: {
  ref?: Ref<ProjectTabHandle>;
  /** Told when a card goes into or out of edit mode, so the page does not offer a second edit beside it (one card at a time, CONTRACTS 4.8). */
  onEditingChange?: (editing: boolean) => void;
  /** "v3": icon-only card actions on hover and a full-width content column. */
  layout?: "default" | "v3";
  /** Content above the first section, inside the content column, so "On this page" starts level with it. */
  lead?: ReactNode;
  /** Draw the four sections as one white sheet, divided by lines, instead of stacked with gaps. Nothing in them changes. */
  sheet?: boolean;
  /** Repeat the status and the start and end dates in the Project details card. A layout whose header already shows them turns this off (CONTRACTS 4.3: never restate a
   *  fact in two treatments on one screen). @default true */
  repeatHeaderFacts?: boolean;
  /** Give the Overview section its own heading. The tab that holds it may already be called Overview, so a layout can turn it off. @default true */
  overviewHeading?: boolean;
  /** With `sheet`: rows across the top of the sheet, above its first section, flush with its edges (the designer's frame, Figma 484:4583: a banner is the sheet's first row). */
  sheetTop?: ReactNode;
  /** Progressive disclosure (the post-6-oct lab, 22 Oct 2026): the first section stays open and the sections after it start closed under their headings, each opening in place; "On this page" and editing a
   *  card open the section that holds it. Needs `sheet`. The product page (30 Oct 2026) and the post-6-oct lab turn it on. @default false */
  disclosure?: boolean;
  /** How a person on the Published by and Project managers cards is drawn (`/proto/project-people`): "rows" is as it was; "ladder" makes the name the one semibold line; "avatar" is the design system's person
   *  (an avatar, a name, one supporting line); "card" is that, each person in a card of their own with the section's cards dissolved. @default "rows" */
  peopleStyle?: PeopleStyle;
  /** The Overview as the designer chose it (19 Nov 2026, `/proto/project-overview`): the full title and the abstract as prose, and the data owners as a line each (a count of who is current, who to contact) with
   *  the people in a dialog. There is no Project managers card for a project whose owners are a list (a manager is a person whose role is Project Manager); a project saved before that keeps it. Needs `layout="v3"`. @default false */
  summary?: boolean;
}) {
  const { project, meta, saveProject, canEdit } = useEditStore();
  const [editing, setEditingState] = useState<ProjectCardId | null>(null);
  const [focusLabel, setFocusLabel] = useState<string | undefined>(undefined);
  const setEditing = (next: ProjectCardId | null) => {
    setFocusLabel(undefined);
    setEditingState(next);
    onEditingChange?.(next !== null);
    if (next) revealSection(`card-${next}`);
  };
  const openCard = (card: ProjectCardId, label?: string) => {
    setEditingState(card);
    setFocusLabel(label);
    onEditingChange?.(true);
    revealSection(`card-${card}`);
  };
  const [removing, setRemoving] = useState<RestrictionTypeKey | null>(null);
  // The summary Overview is edited a section at a time: which chapter is being edited as a whole, if one is.
  const [editingSection, setEditingSection] = useState<"overview" | "data-collection" | "privacy" | null>(null);
  const { details: d, collection: c, restrictions: r } = project;
  const [openSections, setOpenSections] = useState<Set<Key>>(new Set(summary ? ["overview"] : []));
  const [mountedSections, setMountedSections] = useState<Set<Key>>(new Set(summary ? ["overview"] : []));
  const changeOpenSections = (keys: Set<Key>) => {
    setOpenSections(keys);
    setMountedSections((prev) => new Set([...prev, ...keys]));
  };

  const boundary = c.geographicExtent.boundary;
  const extentCentre = boundary ? boundaryCentre(boundary) : null;
  const hasExtent = !!boundary || isGeoExtentComplete(c.geographicExtent);
  const method = collectionMethodLabels(c.collectionMethods);
  const taxa = c.targetedSpeciesIds.map((id) => REGISTRATION_SPECIES.find((s) => s.id === id)?.commonName ?? id);
  // A permit number is on a dataset; the project shows its datasets' numbers, rolled up.
  const permitNumbers = usePermitNumbers(meta.id);
  const enabled = r.hasRestrictions ? RESTRICTION_TYPE_META.filter((m) => r.enabledTypes.has(m.key)) : [];
  const card = (id: ProjectCardId): TocItem => ({ id: `card-${id}`, label: (summary ? SUMMARY_TITLES[id] : undefined) ?? CARD_TITLES[id] });

  // Progressive disclosure: which closed section holds an element ("On this page" id), and opening it. A card that is being edited, or that "On this page" points at, is never left inside a closed section.
  const sectionOf = (id: string): "overview" | "data-collection" | "privacy" | null => {
    if (summary && (id === "overview" || id === "card-details" || id === "card-owner" || id === "card-managers")) return "overview";
    if (id === "data-collection" || id === "card-extent" || id === "card-collection") return "data-collection";
    if (id === "privacy" || id === "card-add-restriction" || enabled.some((m) => id === `card-${m.key}`)) return "privacy";
    return null;
  };
  const revealSection = (id: string): boolean => {
    const key = disclosure ? sectionOf(id) : null;
    if (!key || openSections.has(key)) return false;
    changeOpenSections(new Set([...openSections, key]));
    return true;
  };
  // A person is there when something of them is written: a contact or manager the form left blank is not one.
  const written = (p: { firstName: string; lastName: string; email: string }) => `${p.firstName}${p.lastName}${p.email}`.trim() !== "";
  // A person's details are for the project's team and the admins (the designer, 1 Dec 2026): anyone else sees the data owner's organisation and no one in it, and no Project managers card
  // (`useSeesContacts`, people-summary.tsx, over `personDetails` in config/role-access.config.ts).
  const { owners: ownerList, people } = ownersAndPeople(d);
  const { sees: seesPeople, admin: seesAsAdmin } = useSeesContacts(meta.contributor, [...people.map((p) => p.name), ...d.projectManagers.filter((m) => written(m)).map((m) => `${m.firstName} ${m.lastName}`)]);
  const hasContact = seesPeople && d.dataOwnerContacts.some(written);
  const owners = d.dataOwners ? ownerGroupsOf(d) : [];
  // A project saved before owners were a list keeps its managers as a list of their own, and this card is the only place that edits it.
  const overviewStacked = editing === "details" || editing === "owner";
  const needsDetails = (ids: ProjectCardId[]) => ids.some((x) => cardMissing(x, project).length > 0);
  const detailsNeeded = (
    <Badge size="sm" color="warning">
      Details needed
    </Badge>
  );

  const toc: TocItem[] = [
    { id: "overview", label: CHAPTER_TITLES[1], children: [card("details"), card("owner")] },
    { id: "data-collection", label: CHAPTER_TITLES[2], children: [card("extent"), card("collection")] },
    { id: "privacy", label: CHAPTER_TITLES[3], children: enabled.map((m) => card(m.key)) },
  ];

  const removeType = (key: RestrictionTypeKey) => {
    const enabledTypes = new Set(r.enabledTypes);
    enabledTypes.delete(key);
    // Removing cultural sensitivities also takes back the First Nations answer that added it, and removing species takes its species with it, so adding either again starts empty, as unticking does on Add Project.
    saveProject({ ...project, restrictions: { ...r, enabledTypes, hasRestrictions: enabledTypes.size > 0, ...(key === "cultural" ? { firstNations: "none" as const } : {}), ...(key === "species" ? { species: [], speciesOfConcern: [], speciesCovered: null } : {}) } });
    toast.success(`${CARD_TITLES[key]} removed`, { description: "Changes are kept for this session only. This preview has no backend." });
  };


  // ── The summary Overview (the designer, 19 Nov 2026, the Folded option of /proto/project-overview): Add Project's three chapters, each saying its answer while closed and opening to the whole. Every block
  // keeps its card, so the hover edit icon and the inline editor are the page's own; the card's title is for a screen reader and the block names itself. ──
  const oc = contentOf(project, permitNumbers);
  const toggleChapter = (key: string) => {
    const next = new Set(openSections);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    changeOpenSections(next);
  };
  const chapter = (key: string) => ({ id: key, open: openSections.has(key), mounted: mountedSections.has(key), onToggle: () => toggleChapter(key) });
  const noteFor = (ids: ProjectCardId[]) => (needsDetails(ids) ? detailsNeeded : undefined);
  const methodPeek = [oc.methodKind, oc.methodologies.length > 1 ? `${oc.methodologies.length} methodologies` : oc.methodologies.length === 1 ? oc.methodologies[0].name : ""].filter(Boolean).join(", ");
  // A chapter is edited as a whole (the designer, 30 Nov 2026): its "Edit details" button on its title row opens every card it holds in one editor, with one Cancel and Save changes. The chapter opens
  // if it is closed. While any card or section is being edited, none is offered, as the page edits one thing at a time (CONTRACTS 4.8).
  const startSection = (key: "overview" | "data-collection" | "privacy") => {
    setFocusLabel(undefined);
    setEditingState(null);
    setEditingSection(key);
    onEditingChange?.(true);
    if (!openSections.has(key)) changeOpenSections(new Set([...openSections, key]));
  };
  const endSection = () => {
    setEditingSection(null);
    onEditingChange?.(false);
  };
  useImperativeHandle(ref, () => ({ addRestriction: () => setEditing("add-restriction"), editOverview: () => startSection("overview") }));
  const overviewIds: ProjectCardId[] = ["details", "owner"];
  const collectionIds: ProjectCardId[] = ["extent", "collection"];
  const privacyIds: ProjectCardId[] = enabled.map((m) => m.key);
  const idle = editing === null && editingSection === null;
  const editChapterButton = (key: "overview" | "data-collection" | "privacy", title: string, ids: ProjectCardId[]) =>
    canEdit && layout === "v3" && idle && ids.length > 0 ? (
      <Button
        color="secondary"
        size="xs"
        iconLeading={Edit05}
        onClick={() => startSection(key)}
        aria-label={`Edit details of ${title.toLowerCase()}`}
      >
        {/* Always "Edit details" (the designer, 1 Dec 2026: "add details, add restriction? this is weird. it should be edit details"): a chapter holds cards that are filled as well as ones that are not, and the "Details needed" badge already says something is missing. */}
        Edit details
      </Button>
    ) : null;
  const addRestrictionButton =
    canEdit && idle && hasRestrictionToAdd(r) ? (
      <Button color="secondary" size="xs" iconLeading={Plus} onClick={() => setEditing("add-restriction")}>
        Add restriction
      </Button>
    ) : null;
  const summaryView = (
    <>
      <FoldedChapter
        {...chapter("overview")}
        title={CHAPTER_TITLES[1]}
        action={editChapterButton("overview", CHAPTER_TITLES[1], overviewIds)}
        note={noteFor(["details", "owner"])}
        peek={<span className="line-clamp-2 block max-w-prose text-sm text-primary">{d.abstract || "Not provided"}</span>}
      >
        {editingSection === "overview" ? (
          <SectionEditor ids={overviewIds} title={CHAPTER_TITLES[1]} onClose={endSection} />
        ) : (
        <div className="flex flex-col gap-8">
          <Card card="details" onEdit={setEditing} bare hideTitle editFromSection>
            <div className="flex min-w-0 flex-col gap-6">
              {!d.sameAsShortTitle && d.fullTitle && (
                <div className="flex flex-col gap-2">
                  <Label>Full title</Label>
                  <p className="text-sm font-medium text-primary">{d.fullTitle}</p>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Label>Abstract</Label>
                {d.abstract ? <p className="max-w-prose text-sm text-pretty text-primary">{d.abstract}</p> : <p className="text-sm text-quaternary">Not provided</p>}
              </div>
            </div>
          </Card>
          <Card card="owner" onEdit={setEditing} bare hideTitle editFromSection>
            <OwnersSummary
              owners={ownerList}
              people={people}
              seesPeople={seesPeople}
              note={contactsNote(seesAsAdmin)}
              reserveEdit={canEdit && layout === "v3"}
              empty={
                <ListEmptyState
                  compact
                  icon={User01}
                  title="No contact named"
                  description={canEdit ? "Add the person to contact about this project's data." : "No one has been named to contact about this project's data."}
                  action={canEdit ? { label: "Add contact", icon: Plus, onPress: () => setEditing("owner") } : undefined}
                />
              }
            />
          </Card>
        </div>
        )}
      </FoldedChapter>

      <FoldedChapter
        {...chapter("data-collection")}
        title={CHAPTER_TITLES[2]}
        action={editChapterButton("data-collection", CHAPTER_TITLES[2], collectionIds)}
        note={noteFor(["extent", "collection"])}
        peek={
          <span className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
            <Peek label="Geographic extent">{oc.hasExtent ? oc.extentText : "Not provided"}</Peek>
            <Peek label="Targeted taxon">{oc.taxa.join(", ") || "Not provided"}</Peek>
            <Peek label="Methodology">{methodPeek || "Not provided"}</Peek>
          </span>
        }
      >
        {editingSection === "data-collection" ? (
          <SectionEditor ids={collectionIds} title={CHAPTER_TITLES[2]} onClose={endSection} />
        ) : (
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <Card card="extent" onEdit={setEditing} bare hideTitle editFromSection>
            {hasExtent ? (
              <ExtentBlock c={oc} />
            ) : (
              <ListEmptyState
                compact
                icon={MarkerPin04}
                title="No geographic extent yet"
                description={canEdit ? "Draw or choose the area this project's data collection covers." : "The area this project's data collection covers has not been defined yet."}
                action={canEdit ? { label: "Add geographic extent", icon: Plus, onPress: () => setEditing("extent") } : undefined}
              />
            )}
          </Card>
          <Card card="collection" onEdit={setEditing} bare hideTitle editFromSection className="min-w-0">
            <div className="flex min-w-0 flex-col gap-6">
              <TaxonBlock c={oc} />
              <MethodologyBlock c={oc} />
              <PermitNumbersBlock c={oc} />
            </div>
          </Card>
        </div>
        )}
      </FoldedChapter>

      <FoldedChapter
        {...chapter("privacy")}
        title={CHAPTER_TITLES[3]}
        // With no restrictions and nothing being added, the line under the title is all there is, so there is nothing to open.
        foldable={oc.hasRestrictions || editing === "add-restriction" || editingSection === "privacy"}
        action={
          addRestrictionButton || editChapterButton("privacy", CHAPTER_TITLES[3], privacyIds) ? (
            <>
              {/* Add restriction first, then Edit details (the designer, 9 Dec 2026). */}
              {addRestrictionButton}
              {editChapterButton("privacy", CHAPTER_TITLES[3], privacyIds)}
            </>
          ) : null
        }
        note={noteFor(enabled.map((m) => m.key))}
        peek={
          oc.hasRestrictions ? (
            <span className="flex flex-wrap items-center gap-1.5">
              {oc.restrictions.map((x) => (
                <Chip key={x.key}>{x.title}</Chip>
              ))}
            </span>
          ) : (
            <span className="text-sm text-primary">No restrictions, openly available to every BioData SA user.</span>
          )
        }
      >
        {layout === "v3" && editing === "add-restriction" && <Card card="add-restriction" onEdit={setEditing}>{null}</Card>}
        {editingSection === "privacy" ? (
          <SectionEditor ids={privacyIds} title={CHAPTER_TITLES[3]} onClose={endSection} />
        ) : oc.hasRestrictions ? (
          <ul className="flex flex-col gap-3">
            {oc.restrictions.map((x) => (
              <li key={x.key}>
                <Card card={x.key} onEdit={setEditing} onRemove={() => setRemoving(x.key)} bare hideTitle editFromSection actionsInset>
                  <RestrictionRow item={x} reserve={canEdit && layout === "v3"} />
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          editing !== "add-restriction" && <p className="text-sm text-primary">No restrictions, openly available to every BioData SA user.</p>
        )}
      </FoldedChapter>
    </>
  );

  return (
    <>
    <div className="flex gap-10">
      <LayoutContext.Provider value={layout}>
      <PeopleStyleContext.Provider value={peopleStyle}>
      <TitleContext.Provider value={summary ? SUMMARY_TITLES : {}}>
      <InlineEditContext.Provider value={{ editing, setEditing, open: openCard, focusLabel, sectionEditing: editingSection !== null }}>
      <div className={cx("flex min-w-0 flex-1 flex-col", sheet ? "gap-8" : "gap-10", layout === "default" && "max-w-4xl")}>
        {lead}
        <SheetContext.Provider value={sheet}>
        <DisclosureContext.Provider value={disclosure ? { openKeys: openSections, mounted: mountedSections, onOpenKeysChange: changeOpenSections } : null}>
        {/* `overflow-clip` rounds the sheet's corners without making it a scroll container, so a card's Cancel and Save changes still pin to the bottom of the window (`overflow-hidden` would stop them). */}
        <div className={sheet ? "flex flex-col overflow-clip rounded-xl border border-secondary bg-primary" : "contents"}>
        {sheet && sheetTop}
        {summary ? summaryView : (
        <>
        <Section id="overview" title="Overview" description="What the project is and who runs it." bare={!overviewHeading} alwaysOpen>
          {/* Two columns from a wide window (the designer, 30 Oct 2026): the project's own details on the left, who published it and who manages it
              stacked on the right, the left card as tall as the two beside it. Narrower, the three stack in that order. While one of the three is
              being edited they stack whatever the width, so its editor has the whole row, as a card in a two-up row always has. */}
          <div className={cx("gap-4", overviewStacked ? "flex flex-col" : "grid lg:grid-cols-2")}>
            <Card card="details" onEdit={setEditing} className="lg:row-span-2">
              <Rows
                rows={[
                  ...(repeatHeaderFacts ? [{ label: "Status", value: project.status }] : []),
                  { label: "Short title", value: d.shortTitle },
                  { label: "Full title", value: d.sameAsShortTitle ? d.shortTitle : d.fullTitle },
                  { label: "Abstract", value: d.abstract },
                  ...(repeatHeaderFacts
                    ? [
                        { label: "Start date", value: formatDay(d.startDate) },
                        { label: "End date", value: d.endDate ? formatDay(d.endDate) : "Ongoing" },
                      ]
                    : []),
                ]}
              />
            </Card>
            <Card card="owner" onEdit={setEditing} bare={peopleStyle === "card" && hasContact}>
              {owners.filter((o) => seesPeople || !o.affiliate).length > 1 ? (
              // Several data owners (Add Project, 16 Nov 2026): each owner's name, then its project officers, one owner after another.
              <div className="flex flex-col gap-5">
                {owners.filter((o) => seesPeople || !o.affiliate).map((o, oi) => (
                  <div key={o.id} className={cx("flex flex-col gap-3", oi > 0 && "border-t border-secondary pt-5")}>
                    <p className="text-sm font-medium text-primary">{ownerLabel(o) || "Unaffiliated individual"}</p>
                    {seesPeople &&
                      o.officers.filter(written).map((p) => (
                        <div key={p.id} className={cx(peopleStyle !== "card" && "border-t border-secondary pt-3")}>
                          <Person name={`${p.firstName} ${p.lastName}`.trim()} role={roleLabel(p.role, p.roleOther)} team={p.organisation} email={p.email} phone={p.phone} primary={p.isPrimary} />
                        </div>
                      ))}
                  </div>
                ))}
              </div>
              ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  {d.dataOwnerType === "organisation" && d.dataOwnerOrgLogo && (
                    // eslint-disable-next-line @next/next/no-img-element -- a local object URL picked in this session
                    <img src={d.dataOwnerOrgLogo.previewUrl} alt={`${d.dataOwnerOrgName} logo`} className="size-10 rounded-md border border-secondary object-contain" />
                  )}
                  <p className="text-sm font-medium text-primary">{d.dataOwnerType === "organisation" ? d.dataOwnerOrgName : "Unaffiliated individual"}</p>
                </div>
                {!seesPeople ? null : hasContact ? (
                  d.dataOwnerContacts.map((contact, i) => {
                    const role = contactRole(d, i);
                    return (
                      <div key={contact.id} className={cx(peopleStyle !== "card" && "border-t border-secondary pt-3")}>
                        <Person
                          name={`${contact.firstName} ${contact.lastName}`.trim()}
                          role={roleLabel(role.role, role.roleOther)}
                          team={contact.organisation}
                          email={contact.email}
                          phone={contact.phone}
                          primary={i === 0}
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="border-t border-secondary">
                    <ListEmptyState
                      compact
                      icon={User01}
                      title="No contact named"
                      description={canEdit ? "Add the person to contact about this project's data." : "No one has been named to contact about this project's data."}
                      action={canEdit ? { label: "Add contact", icon: Plus, onPress: () => setEditing("owner") } : undefined}
                    />
                  </div>
                )}
              </div>
              )}
            </Card>
          </div>
        </Section>

        <Section id="data-collection" title="Data collection and methodology" description="Where and how the data was collected." collapsedNote={needsDetails(["extent", "collection"]) ? detailsNeeded : undefined}>
          <Card card="extent" onEdit={setEditing}>
            {!hasExtent ? (
              <ListEmptyState
                compact
                icon={MarkerPin04}
                title="No geographic extent yet"
                description={canEdit ? "Draw or choose the area this project's data collection covers." : "The area this project's data collection covers has not been defined yet."}
                action={canEdit ? { label: "Add geographic extent", icon: Plus, onPress: () => setEditing("extent") } : undefined}
              />
            ) : (
              // One shell for every project and every kind of extent (the designer, 30 Oct 2026: "The shell for project details has to be consistent. no exceptions."):
              // the location details on the left and the map on the right, half the card each, the map as tall as the table beside it, and what the extent is in a row under
              // the pair; stacked (details first) below the lg breakpoint. A shape that has no point of its own (a polygon) is located by its centre, as a record's location
              // is; an extent that is only a name (a shapefile) has no point, so the table says so.
              <div className="flex flex-col gap-4">
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-stretch">
                  <LocationDetailsTable lat={extentCentre?.[0]} lon={extentCentre?.[1]} />
                  <ExpandableMap
                    title={`${d.shortTitle}, geographic extent`}
                    boundaries={boundary ? [{ ...boundary, id: "project-extent" }] : []}
                    onBoundaryAdd={() => {}}
                    activeDrawTool={null}
                    onDrawToolChange={() => {}}
                    className="h-64 w-full lg:h-full lg:min-h-64"
                  />
                </div>
                <Rows rows={[{ label: "Extent", value: boundary ? drawnShapeLine(boundary) : geoExtentSummary(c.geographicExtent) }]} />
              </div>
            )}
          </Card>
          <Card card="collection" onEdit={setEditing}>
            <div className="flex flex-col gap-4">
              <Rows
                rows={[
                  { label: "Targeted taxon", value: taxa.join(", ") },
                  { label: "Collection method", value: method },
                  { label: "Methodology", value: c.methodDetails },
                  { label: "Limitations and biases", value: c.limitationsAndBiases },
                  // Rolled up from the project's datasets; changed on the dataset, not here.
                  { label: permitNumbers.length > 1 ? "Permit numbers" : "Permit number", value: permitNumbers.join(", ") },
                ]}
              />
            </div>
          </Card>
        </Section>

        <Section
          id="privacy"
          title="Privacy and restrictions"
          description="What is held back from public release, and why."
          count={enabled.length}
          collapsedNote={needsDetails(enabled.map((m) => m.key)) ? detailsNeeded : undefined}
          action={
            canEdit && hasRestrictionToAdd(r) && !(layout === "v3" && editing !== null) ? (
              <Button color="secondary" size="sm" iconLeading={Plus} onClick={() => setEditing("add-restriction")}>
                Add restriction
              </Button>
            ) : undefined
          }
        >
          {layout === "v3" && editing === "add-restriction" && <Card card="add-restriction" onEdit={setEditing}>{null}</Card>}
          {/* Nothing is held back: said as a state, in the card every other part of this page uses, not as a dashed placeholder. Adding one is the
              section's own button above, so it is not offered a second time here, and the line goes while the add form is open. */}
          {enabled.length === 0 && editing !== "add-restriction" && (
            <div className="flex flex-col rounded-xl border border-secondary bg-primary">
              <ListEmptyState compact headingLevel={3} icon={LockUnlocked01} title="No restrictions" description="Everything in this project is openly available." />
            </div>
          )}
          {enabled.map((m) => (
            <Card key={m.key} card={m.key} description={RESTRICTION_DESCRIPTIONS[m.key]} onEdit={setEditing} onRemove={() => setRemoving(m.key)}>
              {m.key === "embargo" && (
                <Rows
                  rows={[
                    { label: "Embargo type", value: r.embargo.types.map((t) => EMBARGO_TYPE_OPTIONS.find((o) => o.id === t)?.label ?? t).join(", ") },
                    { label: "Justification", value: r.embargo.reason },
                    { label: "Ends", value: formatDay(r.embargo.endDate) },
                  ]}
                />
              )}
              {m.key === "species" &&
                (r.species.length === 0 ? (
                  <p className="text-sm text-quaternary">No species nominated yet.</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {r.species.map((s) => (
                      <Rows
                        key={s.id}
                        rows={[
                          { label: "Species", value: REGISTRATION_SPECIES.find((x) => x.id === s.speciesId)?.commonName ?? s.speciesId },
                          {
                            label: "Restricted concept",
                            value: s.scope === "all" ? "All concepts" : s.concepts.filter((cr) => cr.concept).map((cr) => conceptLabel(cr, SPECIES_CONCEPTS)).join(", "),
                          },
                          ...(s.scope === "selected" ? [{ label: "Rule", value: s.concepts.filter((cr) => cr.concept).map((cr) => conceptValueLabel(cr, SPECIES_CONCEPTS) || "Withheld").join(", ") }] : []),
                          { label: "Expectations data restrictions", value: expectationLabel(s.expectation) },
                          ...(s.scope === "all"
                            ? [{ label: "Justification", value: s.justification }]
                            : s.concepts.filter((cr) => cr.concept).map((cr) => ({ label: `Justification: ${conceptLabel(cr, SPECIES_CONCEPTS)}`, value: cr.justification }))),
                        ]}
                      />
                    ))}
                  </div>
                ))}
              {m.key === "locations" &&
                (r.locations.length === 0 ? (
                  <p className="text-sm text-quaternary">No locations nominated yet.</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {r.locations.map((l) => (
                      <Rows
                        key={l.id}
                        rows={[
                          { label: "Location", value: l.name },
                          { label: "Extent", value: isGeoExtentComplete(l.extent) ? geoExtentSummary(l.extent) : "" },
                          { label: "Expectations data restrictions", value: expectationLabel(l.expectation) },
                          { label: "Justification", value: l.justification },
                        ]}
                      />
                    ))}
                  </div>
                ))}
              {m.key === "metadata" && (
                <Rows
                  rows={[
                    ...r.metadata.concepts
                      .filter((cr) => cr.concept)
                      .flatMap((cr) => [
                        { label: conceptLabel(cr, PROJECT_METADATA_CONCEPTS), value: conceptValueLabel(cr, PROJECT_METADATA_CONCEPTS) },
                        { label: "Justification", value: cr.justification },
                      ]),
                  ]}
                />
              )}
              {m.key === "cultural" && (
                <Rows
                  rows={[
                    { label: "Indigenous Information Authority (IIA)", value: culturalOf(r).authority },
                    { label: "Justification", value: culturalOf(r).justification },
                  ]}
                />
              )}
              {m.key === "all" && (
                <Rows
                  rows={[
                    { label: "Expectations data restrictions", value: expectationLabel(allRecordsOf(r).expectation) },
                    { label: "Justification", value: allRecordsOf(r).justification },
                  ]}
                />
              )}
              {m.key === "other" && <Rows rows={[{ label: "Restriction", value: r.otherRestrictions }]} />}
            </Card>
          ))}
        </Section>
        </>
        )}
        </div>
        </DisclosureContext.Provider>
        </SheetContext.Provider>
      </div>
      </InlineEditContext.Provider>
      </TitleContext.Provider>
      </PeopleStyleContext.Provider>
      </LayoutContext.Provider>

      <OnThisPage items={toc} onBeforeGo={revealSection} />

      {layout === "default" && <ProjectCardDrawer card={editing} onChange={setEditing} />}
      <DestructiveModal confirmIcon={Trash01} cancelIcon={ArrowLeft}
        isOpen={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing ? CARD_TITLES[removing] : "restriction"}?`}
        description="This project's data will no longer be protected by this restriction. You can add it again with Add restriction."
        confirmLabel="Remove restriction"
        cancelLabel="Keep restriction"
        onConfirm={() => {
          if (removing) removeType(removing);
          setRemoving(null);
        }}
      />
    </div>
    </>
  );
}
