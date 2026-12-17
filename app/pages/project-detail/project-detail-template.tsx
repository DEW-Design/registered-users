"use client";

// The project page template: one page for every project, at /pages/project-list/<id>/project-details
// (and at /pages/project-detail, the Adelaide Hills project's canonical route). It is the "v3 records"
// page rolled in from bc8ad0fb on 29 Sept 2026 as Option 1, made the look of every project page on
// 30 Sept 2026 by direct instruction ("all the project details' look should match option 1's
// survey-records features"). What it shows comes from a `ProjectSeed` (project-seed.ts): Adelaide
// Hills' hand-written records, or another project's records built from Explore's data.
//
// The shell: icon rail and the gradient project header, with no column 2 (designer, 30 Sept 2026,
// CONTRACTS 3.7): the project's actions are in the header's "..." menu, and the breadcrumb's Projects
// crumb switches project. The main area has four tabs:
//
//  - Project: the whole registration (Overview, Data collection and methodology, Privacy and
//    restrictions) as one readable page with an "On this page" list (project-tab.tsx).
//  - Project records: every event, occurrence and observation in a tree or a table, beside a record
//    inspector that shows the selected record's metadata grouped by Darwin Core class
//    (records-explorer.tsx, record-inspector.tsx).
//  - Species: every species recorded in the project, with where and when. (Hidden for now, 19 Nov 2026: its tab and content are commented out below.)
//  - Datasets (30 Oct 2026): every upload to this project, the one in progress with its pre-flight validation, and each dataset's own page
//    (`?view=datasets&dataset=<id>`, datasets-view.tsx), whose Back link returns here (`?tab=datasets`).
//  - Attachments: every file attached to a record, each linked back to its record.
//
// The Overview tab (called Project until 26 Oct 2026) opens with the project's own cards. It had a "Project at a glance" section above them (a Datasets card over a records card);
// the designer removed it as a double-up of the tabs' counts and the header.
//
// Everyone but public users can edit: project metadata on the Overview tab and each record's metadata
// in the inspector, through one shared card and edit flow (editable-section.tsx). Edits are kept for
// the session (edit-store.tsx).

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  TabList,
  Tab,
  TabPanel,
  Tabs as ContentTabs,
} from "@/components/application/tabs/tabs";
// `Feather` (the Species tab's icon) is left out while that tab is hidden.
import { ProjectAuditTab } from "./project-audit-tab";
import { ownersAndPeople, useSeesContacts } from "./people-summary";
import { ArrowNarrowRight, ClockRewind, Database01, Grid01, Lock01, Paperclip, Upload01, UploadCloud02 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { Breadcrumb } from "@/components/scaffold/breadcrumb";
import { PrimaryRail } from "@/app/pages/_shared/primary-rail";
import { sectionIcons } from "@/app/pages/_shared/nav-icons";
import { AppHeader } from "@/app/pages/_shared/app-header";
import { MobileNavTrigger } from "@/app/pages/_shared/mobile-nav";
import { PrototypeTools } from "@/app/_prototype-tools/prototype-tools";
import { ProjectCardActions } from "@/app/pages/_shared/project-card-actions";
import { ArtefactLightbox } from "@/app/pages/_shared/artefact-lightbox";
import { ArtefactsView, fieldArtefact } from "./artefacts-view";
import { BulkAttachModal } from "./bulk-attach-modal";
import { DatasetScreen, DatasetSwitcher, DatasetsTab, useProjectDatasetCount } from "./datasets-view";
import { ReviewScreen, useLiveEntries, useReviewItems } from "./review-view";
import { useCanReview } from "./field-notes";
import { PROJECT_FIELD_KEY, allFiles, recordFieldKeys, useFieldNotes } from "./field-notes-store";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useUserRole } from "@/lib/use-user-role";
import { useRoleHref } from "@/lib/use-role-href";
import { navForRole, keyHref, type NavNode } from "@/lib/registered-user-nav";
import { ProjectTab, formatDay, hasRestrictionToAdd, type ProjectTabHandle } from "./project-tab";
// import { SpeciesView, useProjectSpecies } from "./species-view"; // The Species tab is hidden for now.
import { ProjectSwitcher } from "@/app/pages/_shared/project-switcher";
import { HeroMeta, RecordBackLink, RecordHero } from "@/app/pages/_shared/record-hero";
import { EditStoreProvider, useEditStore } from "./edit-store";
import { speciesIdsNeedingNomination, speciesNominationNeeded } from "@/app/pages/project-registration/step-3-privacy-restrictions";
import { NOMINATION_ROOT, projectNomination, projectNominationState } from "@/app/pages/_shared/nominations/nomination-data";
import { useNominations } from "@/app/pages/_shared/nominations/nomination-store";
import { useCanOpen } from "@/lib/use-can-open";
import { useDatasets } from "@/app/pages/_shared/dataset-upload/dataset-store";
import { ADELAIDE_HILLS_ID, adelaideHillsSeed, exploreProject, seedFromExplore, type ProjectSeed } from "./project-seed";
import {
  RecordsExplorer,
  type RecordsExplorerHandle,
  type RecordsView,
} from "./records-explorer";
import { KIND_PLURAL } from "./record-inspector";
import { childOptions } from "./record-rules";
import { kindShape, type RecordKind } from "@/app/pages/_shared/record-shapes";
import { uploadPath } from "@/app/pages/_shared/project-routes";
import { useCreateContext, type CreateContext } from "@/lib/create-context";
import { RecordExtrasProvider, type RecordExtras } from "./record-extras";
import type { FilterSelection } from "@/app/pages/_shared/list-filter";
import { ownerName, ownersOf } from "@/app/pages/project-registration/types";
import { REGISTRATION_SPECIES } from "@/app/pages/project-registration/data";

// "species" is out of the tabs while the Species tab is hidden, so a link with `?tab=species` opens the default tab and not an empty one.
type DetailTab = "project" | "records" | /* "species" | */ "datasets" | "artefacts" | "audit";
const isDetailTab = (v: string | null): v is DetailTab => v === "project" || v === "records" || v === "datasets" || v === "artefacts" || v === "audit";

function ProjectHero({ onUploadAttachments }: { onUploadAttachments: () => void }) {
  const { project, meta } = useEditStore();
  const d = project.details;
  const status = project.status;
  const statusColor =
    status === "Active"
      ? "success"
      : status === "Under review"
        ? "warning"
        : "gray";
  // The shared record hero, so the title, eyebrow and facts are set exactly as on every other record page.
  return (
    <RecordHero
      eyebrow="Project"
      title={d.shortTitle}
      actions={<ProjectCardActions projectId={meta.id} projectCode={meta.code} onUploadAttachments={onUploadAttachments} />}
    >
      <HeroMeta label="Project ID">{meta.code}</HeroMeta>
      <HeroMeta label="Start Date">{formatDay(d.startDate) || "Not provided"}</HeroMeta>
      <HeroMeta label="End Date">{d.endDate ? formatDay(d.endDate) : "Ongoing"}</HeroMeta>
      <HeroMeta label="Status">
        <BadgeWithDot size="sm" color={statusColor} className="inline-flex align-baseline">
          {status}
        </BadgeWithDot>
      </HeroMeta>
      <HeroMeta label="Published by">
        {/* Every data owner, by name (CONTRACTS 2.3: attributes of one thing take a comma). */}
        {d.dataOwners
          ? ownersOf(d).map(ownerName).filter(Boolean).join(", ")
          : d.dataOwnerType === "organisation"
            ? d.dataOwnerOrgName
            : `${d.dataOwnerContacts[0]?.firstName ?? ""} ${d.dataOwnerContacts[0]?.lastName ?? ""}`.trim()}
      </HeroMeta>
    </RecordHero>
  );
}

function SectionPlaceholder({ node }: { node: NavNode }) {
  const relatedLink = node.key ? node : node.items?.find((item) => item.key);
  const roleHref = useRoleHref();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center">
      <h1 className="text-lg font-medium text-primary">{node.label}</h1>
      <p className="max-w-sm text-sm text-tertiary">
        {relatedLink
          ? "This section has its own page - it isn't embedded here."
          : "This section's content hasn't been scoped yet - only its place in the navigation is decided so far."}
      </p>
      {relatedLink && (
        <Button
          color="link-color"
          size="sm"
          href={roleHref(keyHref(relatedLink.key!))}
          iconTrailing={ArrowNarrowRight}
        >
          Go to {relatedLink.label}
        </Button>
      )}
    </div>
  );
}

/** Adds a query to a path that may already have one. */
const withQuery = (path: string, query: string) => `${path}${path.includes("?") ? "&" : "?"}${query}`;

export interface ProjectDetailTemplateProps {
  /** The project's route id, e.g. `adelaide-hills`. */
  projectId: string;
  /** This page's own path, which the review screen (`?view=review`) returns to. It may carry a query of its
   *  own (a created project's page is `/pages/project-detail/created?project=<id>`). */
  basePath: string;
  /** The project's data, when it is not one the page can find itself (a project created in this browser). */
  seed?: ProjectSeed;
  /** An alert shown above the tabs, e.g. that a followed record is not available. */
  notice?: ReactNode;
  /** What to show above a record's sections, in the panel and the full view (record-extras.tsx): the BCM lab's Visit scores. */
  recordExtras?: RecordExtras;
}

export function ProjectDetailTemplate(props: ProjectDetailTemplateProps) {
  return (
    <Suspense fallback={null}>
      <ProjectDetailWithEdits {...props} />
    </Suspense>
  );
}

function ProjectDetailWithEdits(props: ProjectDetailTemplateProps) {
  const role = useUserRole();
  const canEdit = role !== "public-user";
  const seed = useMemo(() => {
    if (props.seed) return props.seed;
    if (props.projectId === ADELAIDE_HILLS_ID) return adelaideHillsSeed;
    const project = exploreProject(props.projectId);
    return project ? seedFromExplore(project, role) : null;
  }, [props.projectId, props.seed, role]);
  if (!seed) return null;
  return (
    <EditStoreProvider key={`${props.projectId}:${role}`} canEdit={canEdit} role={role} seed={seed}>
      <RecordExtrasProvider value={props.recordExtras ?? null}>
        <ProjectDetail {...props} />
      </RecordExtrasProvider>
    </EditStoreProvider>
  );
}

function ProjectDetail({ basePath, notice }: ProjectDetailTemplateProps) {
  const router = useRouter();
  const role = useUserRole();
  const nav = navForRole(role);
  const roleHref = useRoleHref();
  const [activeSection, setActiveSection] = useState("Projects");
  const { project, records, recordById, meta, canEdit } = useEditStore();
  // Datasets are the uploaders' and the admins' (the roles that can upload a dataset): a visitor who is not signed in does not see them, as the Datasets card never showed for them.
  const canSeeDatasets = useFeatureAccess("datasetUpload");
  // The project's audit log is for the people who own the project or are on its team, and the admins (the designer, 1 Dec 2026: "audit log only visible to ones that own the project or are on the project team"), the same
  // people who see its contacts: whoever created it, or is named on it.
  const { sees: canSeeAudit } = useSeesContacts(meta.contributor, [...ownersAndPeople(project.details).people.map((p) => p.name), ...project.details.projectManagers.map((m) => `${m.firstName} ${m.lastName}`)]);
  const searchParams = useSearchParams();
  const datasetParam = searchParams.get("dataset");
  // A tab can be asked for by address (`?tab=datasets`), and the old address of the Datasets page (`?view=datasets`) is the Datasets tab.
  const requestedTab = searchParams.get("tab") ?? (searchParams.get("view") === "datasets" && !datasetParam ? "datasets" : null);
  const askedFor = (v: string | null): v is DetailTab => isDetailTab(v) && (v !== "datasets" || canSeeDatasets) && (v !== "audit" || canSeeAudit);
  // A project with no records yet (one just created through Add Project) opens on Project records, whose empty state offers
  // the two ways to start: upload a dataset or add a record (the designer, 16 Oct 2026). Every other project opens on Overview.
  const [bulkAttach, setBulkAttach] = useState(false);
  const [detailTab, setDetailTab] = useState<DetailTab>(() => (askedFor(requestedTab) ? requestedTab : records.length === 0 ? "records" : "project"));
  // A page that is already open follows a new address (a dataset's Back link returns to the Datasets tab): adjusted during render.
  const [seenTab, setSeenTab] = useState(requestedTab);
  if (seenTab !== requestedTab) {
    setSeenTab(requestedTab);
    if (askedFor(requestedTab)) setDetailTab(requestedTab);
  }
  const datasetCount = useProjectDatasetCount(meta.id);
  // Adelaide Hills opens on its first site; another project opens on the project's own summary.
  const [selectedId, setSelectedId] = useState<string | null>(meta.id === ADELAIDE_HILLS_ID ? "su1" : null);
  const [recordFilter, setRecordFilter] = useState<FilterSelection>({});
  const [recordsView, setRecordsView] = useState<RecordsView>("tree");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  // const species = useProjectSpecies(); // The Species tab is hidden for now.
  // Reviewing flagged concepts is an admin's job (BioData Admin, Privileged Admin). It is management
  // work, not a view of the records, so it is its own screen (`?view=review`, same route so the
  // session's edits stay), opened from a banner in Project records or from the admin's Home.
  const canReview = useCanReview();
  const openReviews = useReviewItems().open.length;
  const liveEntries = useLiveEntries();
  const reviewing = canReview && searchParams.get("view") === "review";
  const reviewItem = searchParams.get("item");
  // One dataset's own page (datasets-view.tsx): its own view on the same route, like review. Its Back link returns to the Datasets tab.
  const viewingDataset = !reviewing && canSeeDatasets && searchParams.get("view") === "datasets" && !!datasetParam;
  // The tab is in the address (`?tab=`), so a refresh, a reload and a copied link open the tab the person was on, not Overview (the designer, 1 Dec 2026). It is written when the tab changes, whatever changed it: the tabs, an
  // Add menu item that opens one, Back from a dataset or a review. It replaces the entry (the back button is not a trail of tabs) and keeps every other parameter, the role included. The one-time "go to" parameters
  // (`record`, `field`) go when the person leaves Project records: they open a record there and would take a refresh off the tab chosen since. Not while a dataset or a review is on screen (their own views of this route), and not on
  // arrival: the tab the page opened on came from the address or the default, and an address that arrived with `record` keeps it.
  const writtenTab = useRef(detailTab);
  useEffect(() => {
    if (reviewing || viewingDataset || writtenTab.current === detailTab) return;
    writtenTab.current = detailTab;
    const url = new URL(window.location.href);
    if (url.searchParams.get("tab") === detailTab) return;
    url.searchParams.set("tab", detailTab);
    // They go when the person leaves Project records; an address that opened a record there (the page moves to Project records itself) keeps them, so a refresh opens it again.
    if (detailTab !== "records") {
      url.searchParams.delete("record");
      url.searchParams.delete("field");
    }
    // The write comes back through the block above as the tab already shown, which changes nothing.
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [detailTab, reviewing, viewingDataset]);
  const datasetsHref = roleHref(withQuery(basePath, "tab=datasets"));
  const datasetHref = (id: string) => roleHref(withQuery(basePath, `view=datasets&dataset=${encodeURIComponent(id)}`));
  // The review returns to where it was opened from (`&from=`): the Overview tab (the lab's
  // flagged concepts link), or Project records' banner. Anything else (an old link) goes back to Project records.
  const reviewFrom: DetailTab = searchParams.get("from") === "project" ? "project" : "records";
  const openReview = (from: DetailTab) => router.push(roleHref(withQuery(basePath, `view=review&from=${from}`)));
  const closeReview = () => {
    setDetailTab(reviewFrom);
    router.push(roleHref(basePath));
  };
  // Attachments belong to a property: every file attached to a field, from the
  // persisted field-notes store, shaped for the shared artefact viewer.
  const notes = useFieldNotes();
  const artefacts = useMemo(
    () =>
      allFiles(notes).flatMap(({ recordId, key, file }) => {
        // On the project as a whole: the project stands in for the record.
        if (recordId === meta.id && key === PROJECT_FIELD_KEY) return [fieldArtefact({ recordId, key, file }, { name: project.details.shortTitle, type: "Project", code: meta.code }, meta)];
        const rec = recordById(recordId);
        // Only files on a field the record still has.
        if (!rec || !recordFieldKeys(rec).has(key)) return [];
        return [fieldArtefact({ recordId, key, file }, rec, meta)];
      }),
    [notes, recordById, meta, project.details.shortTitle],
  );
  const projectTitle = project.details.shortTitle;
  const activeSectionNode =
    nav.find((section) => section.label === activeSection) ?? nav[0];

  const goToSection = (section: NavNode) => {
    const relatedLink = section.key
      ? section
      : section.items?.find((item) => item.key);
    if (relatedLink?.key) router.push(roleHref(keyHref(relatedLink.key)));
    else setActiveSection(section.label);
  };

  // "Open record" from an artefact goes to the record and to the field the file is attached to.
  const [focusField, setFocusField] = useState<{
    recordId: string;
    key: string;
    nonce: number;
  } | null>(null);
  // A counter, not a timestamp, so opening the same field twice still counts as a new jump.
  const [focusSeq, setFocusSeq] = useState(0);
  const openRecord = (id: string, fieldKey?: string) => {
    // An attachment on the project as a whole goes to the project's own tab.
    if (id === meta.id) return setDetailTab("project");
    setRecordFilter({});
    setSelectedId(id);
    setDetailTab("records");
    setRecordsView("tree");
    const nonce = focusSeq + 1;
    setFocusSeq(nonce);
    setFocusField(fieldKey ? { recordId: id, key: fieldKey, nonce } : null);
  };

  // What the header's Add menu offers on this project (lib/create-context.ts; the designer, 11 Nov 2026: "Add on the project page would be: Add a
  // dataset, event, occ, obs, add restrictions"). Each item is one the page already has a control for, with the same test for who gets it, and
  // picking it does what that control does: it opens the tab the thing lives on and starts it there. Offered on the project's own page only, not
  // on a dataset's page or the flagged concepts review, which do not have the tabs.
  const overviewRef = useRef<ProjectTabHandle>(null);
  const explorerRef = useRef<RecordsExplorerHandle>(null);
  // A card of the Overview is being edited (one at a time, CONTRACTS 4.8): "Add restriction" is not offered beside it, as on the tab itself.
  // The Overview forgets its edit when it leaves the screen, so this does too (adjusted during render).
  const [cardEditing, setCardEditing] = useState(false);
  const overviewShown = activeSection === "Projects" && !reviewing && !viewingDataset && detailTab === "project";
  if (!overviewShown && cardEditing) setCardEditing(false);
  const onProjectPage = activeSection === "Projects" && !reviewing && !viewingDataset;
  const canAddRestriction = canEdit && hasRestrictionToAdd(project.restrictions) && !cardEditing;
  const uploadHref = roleHref(uploadPath(meta.id));
  const canOpenNominate = useCanOpen()("/pages/nominations/new");
  // The same notice when a dataset of this project names species the statewide list does not cover (1 Dec 2026: "exact same experience as the one for project creation").
  const datasets = useDatasets();
  const datasetNeedsNomination = datasets.some((d) => d.projectId === meta.id && d.speciesNominationNeeded);
  // The nomination form opens on the species the banner names (the designer, 1 Dec 2026: "if brown toadlet chosen, when i click on open nomination form - then pre-select all my sensitive species"). The form takes one species
  // per nomination, so with several it opens on the first one that has no open nomination yet, and the next click goes on to the next. The project's own species are ids; a dataset names them by common name.
  const nominations = useNominations();
  const nominationSpeciesIds = [
    ...new Set([
      ...speciesIdsNeedingNomination(project.restrictions),
      ...datasets.filter((d) => d.projectId === meta.id && d.speciesNominationNeeded).flatMap((d) => (d.nominationSpecies ?? []).flatMap((name) => REGISTRATION_SPECIES.find((s) => s.commonName === name)?.id ?? [])),
    ]),
  ];
  // Where each species stands, from the latest nomination made from this project for it (the designer, 1 Dec 2026: once a species has been nominated, the page says where it stands): to nominate, with the panel (under review),
  // returned, rejected; an accepted one is restricted and is not listed. The form opens on the project it is for, so the nomination can be found from here.
  const nameOf = (id: string) => REGISTRATION_SPECIES.find((s) => s.id === id)?.commonName ?? id;
  const stateOf = (id: string) => projectNominationState(projectNomination(nominations, meta.id, id));
  const nominateHrefFor = (id?: string) =>
    roleHref(`/pages/nominations/new?${id ? `species=${encodeURIComponent(id)}&` : ""}project=${encodeURIComponent(meta.id)}&code=${encodeURIComponent(meta.code)}&title=${encodeURIComponent(project.details.shortTitle)}`);
  const toNominate = nominationSpeciesIds.filter((id) => ["none", "draft"].includes(stateOf(id)));
  const withPanel = nominationSpeciesIds.filter((id) => stateOf(id) === "pending");
  const returned = nominationSpeciesIds.filter((id) => stateOf(id) === "returned");
  const rejected = nominationSpeciesIds.filter((id) => stateOf(id) === "rejected");
  const nominationRecord = (id: string) => roleHref(`${NOMINATION_ROOT}/${projectNomination(nominations, meta.id, id)?.id}`);
  // The first that has no nomination yet, else the first draft, so the next click goes on to the next one.
  const speciesToNominate = toNominate.find((id) => stateOf(id) === "none") ?? toNominate[0];
  const nominateHref = speciesToNominate && stateOf(speciesToNominate) === "draft" ? nominationRecord(speciesToNominate) : nominateHrefFor(speciesToNominate);
  const listOf = (ids: string[]) => new Intl.ListFormat("en-AU", { style: "long", type: "conjunction" }).format(ids.map(nameOf));
  // Closed for the rest of the visit (the page banner's rule): it comes back on the next visit while the nomination is still to be made.
  const [closedNotices, setClosedNotices] = useState<Set<string>>(new Set());
  const closeNotice = (key: string) => setClosedNotices((c) => new Set([...c, key]));
  // Picking one. The tab is on screen before its view is asked to start something (`flushSync`), so the view is there to ask.
  const onAdd = useCallback(
    (id: string, type?: string) => {
      if (id === "dataset") return router.push(uploadHref);
      if (id === "attachments") return setBulkAttach(true);
      if (id === "restriction") {
        flushSync(() => setDetailTab("project"));
        return overviewRef.current?.addRestriction();
      }
      const option = childOptions(null, []).find((o) => o.kind === id && o.type === type);
      if (!option) return;
      flushSync(() => setDetailTab("records"));
      explorerRef.current?.add(option);
    },
    [router, uploadHref, setDetailTab, setBulkAttach],
  );
  const createContext = useMemo<CreateContext | null>(() => {
    if (!onProjectPage) return null;
    const options = canEdit ? childOptions(null, []) : [];
    const kinds: RecordKind[] = ["event", "occurrence", "observation"];
    return {
      title: "This project",
      replaces: ["dataset"],
      onAction: onAdd,
      // Grouped by what they are (the designer, 1 Dec 2026: "these could be grouped better"): what is added to the project itself, named as the actions they are (the designer: "upload a dataset, add attachment(s), add a restriction"), then its records (each with its types beside it).
      items: [
        ...(canSeeDatasets ? [{ id: "dataset", label: "Upload a dataset", icon: Upload01 }] : []),
        { id: "attachments", label: "Add attachment(s)", icon: Paperclip },
        ...(canAddRestriction ? [{ id: "restriction", label: "Add a restriction", icon: Lock01 }] : []),
        ...kinds
          .filter((kind) => options.some((o) => o.kind === kind))
          .map((kind) => ({ id: kind, label: KIND_PLURAL[kind], icon: kindShape(kind), group: "Records in this project", children: options.filter((o) => o.kind === kind).map((o) => ({ id: o.type, label: o.type })) })),
      ],
    };
  }, [onProjectPage, canEdit, canSeeDatasets, canAddRestriction, onAdd]);
  useCreateContext(createContext);

  // "Go to record" from the all-projects Flagged concepts page arrives as `?record=<id>&field=<key>`:
  // open that record in Project records at the field, once per link (adjusted during render).
  const recordParam = searchParams.get("record");
  const fieldParam = searchParams.get("field");
  const [openedFromUrl, setOpenedFromUrl] = useState<string | null>(null);
  const urlTarget = recordParam ? `${recordParam}|${fieldParam ?? ""}` : null;
  if (urlTarget && urlTarget !== openedFromUrl) {
    setOpenedFromUrl(urlTarget);
    openRecord(recordParam!, fieldParam ?? undefined);
  }

  return (
    <div className="font-body relative flex h-screen flex-col overflow-hidden">
      <PrototypeTools />
      <AppHeader
        mobileNav={
          <MobileNavTrigger
            sections={nav}
            sectionIcons={sectionIcons}
            activeSection={activeSection}
            onSelectSection={(label) => {
              const section = nav.find((s) => s.label === label);
              if (section) goToSection(section);
            }}
          />
        }
        renderBreadcrumb={(orgLabel) =>
          activeSection === "Projects" && reviewing ? (
            <Breadcrumb
              section={
                <span className="flex items-center gap-2">
                  <ProjectSwitcher currentProjectId={meta.id} />
                  <span className="text-quaternary">/</span>
                  <Link href={roleHref(basePath)} onClick={() => setDetailTab(reviewFrom)} className="hit-area hover:text-primary">
                    {projectTitle}
                  </Link>
                </span>
              }
              current="Flagged concepts"
              orgLabel={orgLabel}
            />
          ) : activeSection === "Projects" && viewingDataset ? (
            <Breadcrumb
              section={
                <span className="flex items-center gap-2">
                  <ProjectSwitcher currentProjectId={meta.id} />
                  <span className="text-quaternary">/</span>
                  <Link href={roleHref(basePath)} className="hit-area hover:text-primary">
                    {projectTitle}
                  </Link>
                  <span className="text-quaternary">/</span>
                  <DatasetSwitcher projectId={meta.id} currentId={datasetParam ?? undefined} datasetHref={datasetHref} datasetsHref={datasetsHref} />
                </span>
              }
              current={datasetParam ?? undefined}
              orgLabel={orgLabel}
            />
          ) : activeSection === "Projects" ? (
            <Breadcrumb
              section={<ProjectSwitcher currentProjectId={meta.id} />}
              current={projectTitle}
              orgLabel={orgLabel}
            />
          ) : (
            <Breadcrumb
              section={
                activeSection === "Home" ? undefined : activeSectionNode.label
              }
              orgLabel={orgLabel}
            />
          )
        }
      />

      <div className="flex flex-1 overflow-hidden">
        <PrimaryRail
          sections={nav}
          activeSection={activeSection}
          onSelectSection={goToSection}
        />

        {reviewing ? (
          <ReviewScreen
            key={reviewItem ?? "review"}
            entries={liveEntries}
            initialItem={reviewItem}
            exitLabel={reviewFrom === "project" ? "Back to project" : "Back to project records"}
            onExit={closeReview}
            onGoToRecord={(entry) => {
              router.push(roleHref(basePath));
              if (entry.live) openRecord(entry.live.recordId, entry.live.key);
            }}
          />
        ) : (
          <>
            {/* No column 2 on the project page (designer, 30 Sept 2026, CONTRACTS 3.7): the project's actions
                are in the hero's "..." menu, its records are on the Project records tab. */}
            <main className="flex min-w-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable]">
              {activeSection === "Projects" && viewingDataset ? (
                <DatasetScreen datasetId={datasetParam ?? ""} datasetsHref={datasetsHref} recordsHref={roleHref(withQuery(basePath, "tab=records"))} />
              ) : activeSection === "Projects" ? (
                <div className="flex flex-col pb-6">
                  <RecordBackLink href={roleHref("/pages/project-list")}>Back to projects</RecordBackLink>

                  <BulkAttachModal isOpen={bulkAttach} onClose={() => setBulkAttach(false)} />
                  <ProjectHero onUploadAttachments={() => setBulkAttach(true)} />

                  {notice && <div className="px-6 pt-4">{notice}</div>}

                  {/* A Completed project still takes datasets (the designer, 20 Nov 2026: "Project completed, but open for dataset uploads"): said once, under the card, to a role that can upload (4.6 item 3, 3.15). */}
                  {project.status === "Completed" && canEdit && (
                    <div className="px-6 pt-4">
                      <AlertFullWidth
                        contained
                        inline
                        color="gray"
                        actionType="link"
                        title="Project completed,"
                        description="but still open for dataset uploads"
                        confirmLabel="Upload dataset"
                        onConfirm={() => router.push(uploadHref)}
                      />
                    </div>
                  )}

                  {/* A species restriction and where its nomination stands (the designer, 1 Dec 2026): the person said, on Add Project, that the species already restricted statewide do not cover their concerns. Said under the card,
                      like the Completed notice, to a role that can add to the project and open the form (3.15): to nominate (yellow), with the panel (the primary colour, the restriction stays under review), returned for more
                      information (yellow), not accepted (gray, with the reason, and the way to nominate again). An accepted species is restricted: no notice, and the Overview says so. */}
                  {canEdit && canOpenNominate && (
                    <>
                      {!closedNotices.has("needs") && (toNominate.length > 0 || (nominationSpeciesIds.length === 0 && (speciesNominationNeeded(project.restrictions) || datasetNeedsNomination))) && (
                        <div className="px-6 pt-4">
                          {/* A real button, not a link in the alert's colour (the designer, 1 Dec 2026: "very easy to miss", "wrong hover state"), and a close control. The title names the species. */}
                          <AlertFullWidth
                            contained
                            inline
                            color="warning"
                            actionType="button"
                            actionColor="secondary"
                            actionSize="xs"
                            confirmIcon={ArrowNarrowRight}
                            confirmIconPosition="trailing"
                            hideDismissButton
                            onClose={() => closeNotice("needs")}
                            title={toNominate.length > 0 ? `${listOf(toNominate)} ${toNominate.length === 1 ? "needs" : "need"} a nomination.` : "Some species need a nomination."}
                            description={`Fill out the sensitive species nomination form so the panel can review ${toNominate.length === 1 ? "it" : "them"}.`}
                            confirmLabel={speciesToNominate && stateOf(speciesToNominate) === "draft" ? "Continue the nomination" : "Open the nomination form"}
                            onConfirm={() => router.push(nominateHref)}
                          />
                        </div>
                      )}
                      {withPanel.length > 0 && !closedNotices.has("panel") && (
                        <div className="px-6 pt-4">
                          <AlertFullWidth
                            contained
                            inline
                            color="brand"
                            actionType="button"
                            actionColor="secondary"
                            actionSize="xs"
                            confirmIcon={ArrowNarrowRight}
                            confirmIconPosition="trailing"
                            hideDismissButton
                            onClose={() => closeNotice("panel")}
                            title={`${listOf(withPanel)} ${withPanel.length === 1 ? "is" : "are"} with the sensitive species panel.`}
                            description="The restriction stays under review until the panel decides."
                            confirmLabel="View nomination"
                            onConfirm={() => router.push(nominationRecord(withPanel[0]))}
                          />
                        </div>
                      )}
                      {returned.length > 0 && !closedNotices.has("returned") && (
                        <div className="px-6 pt-4">
                          <AlertFullWidth
                            contained
                            inline
                            color="warning"
                            actionType="button"
                            actionColor="secondary"
                            actionSize="xs"
                            confirmIcon={ArrowNarrowRight}
                            confirmIconPosition="trailing"
                            hideDismissButton
                            onClose={() => closeNotice("returned")}
                            title={`The panel needs more information on ${listOf(returned)}.`}
                            description={projectNomination(nominations, meta.id, returned[0])?.decisionNote || "Open the nomination, add what it asks for and send it again."}
                            confirmLabel="Open the nomination"
                            onConfirm={() => router.push(nominationRecord(returned[0]))}
                          />
                        </div>
                      )}
                      {rejected.length > 0 && !closedNotices.has("rejected") && (
                        <div className="px-6 pt-4">
                          <AlertFullWidth
                            contained
                            inline
                            color="gray"
                            actionType="button"
                            actionColor="secondary"
                            actionSize="xs"
                            confirmIcon={ArrowNarrowRight}
                            confirmIconPosition="trailing"
                            hideDismissButton
                            onClose={() => closeNotice("rejected")}
                            title={`The panel did not accept the nomination for ${listOf(rejected)}.`}
                            description={`${projectNomination(nominations, meta.id, rejected[0])?.decisionNote ? `${projectNomination(nominations, meta.id, rejected[0])?.decisionNote} ` : ""}You can nominate again.`}
                            confirmLabel="Nominate again"
                            onConfirm={() => router.push(nominateHrefFor(rejected[0]))}
                          />
                        </div>
                      )}
                    </>
                  )}

                  <ContentTabs
                    selectedKey={detailTab}
                    onSelectionChange={(key) => setDetailTab(key as DetailTab)}
                    className="flex flex-col px-6 pt-4"
                  >
                    <TabList
                      aria-label="Project views"
                      type="underline"
                      size="md"
                      className="gap-6"
                    >
                      <Tab id="project" label="Overview" icon={Grid01} />
                      <Tab
                        id="records"
                        label="Project records"
                        icon={Database01}
                        badge={records.length}
                      />
                      {/* The Species tab is hidden for now (19 Nov 2026). To bring it back: restore this tab and its panel below, the `Feather` import, the `species-view`
                          import, `const species`, and "species" in `DetailTab` and `isDetailTab`.
                      <Tab
                        id="species"
                        label="Species"
                        icon={Feather}
                        badge={species.length}
                      />
                      */}
                      {canSeeDatasets && <Tab id="datasets" label="Datasets" icon={UploadCloud02} badge={datasetCount} />}
                      <Tab
                        id="artefacts"
                        label="Attachments"
                        icon={Paperclip}
                        badge={artefacts.length}
                      />
                      {/* The project's own audit log (the designer, 1 Dec 2026), to its owner, its team and the admins. */}
                      {canSeeAudit && <Tab id="audit" label="Audit Log" icon={ClockRewind} />}
                    </TabList>

                    <TabPanel id="project" className="pt-6">
                      {/* One sheet, as the designer's frame (30 Oct 2026): the Overview open, "Data collection and methodology" and "Privacy and restrictions" closed under their headings, each opening in place.
                          The header already shows the status and the dates, so the details card does not repeat them (4.3). */}
                      <ProjectTab ref={overviewRef} onEditingChange={setCardEditing} layout="v3" sheet repeatHeaderFacts={false} disclosure summary />
                    </TabPanel>

                    <TabPanel id="records" className="flex flex-col gap-4 pt-4">
                      {canReview && openReviews > 0 && (
                        <AlertFullWidth
                          contained
                          inline
                          color="warning"
                          actionType="link"
                          title={`${openReviews} flagged concept${openReviews === 1 ? "" : "s"}`}
                          description={`need${openReviews === 1 ? "s" : ""} review across this project`}
                          confirmLabel="Review"
                          onConfirm={() => openReview("records")}
                        />
                      )}
                      <RecordsExplorer
                        ref={explorerRef}
                        focusField={focusField}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        filter={recordFilter}
                        onFilterChange={setRecordFilter}
                        view={recordsView}
                        onViewChange={setRecordsView}
                        onEditProject={() => {
                          flushSync(() => setDetailTab("project"));
                          overviewRef.current?.editOverview();
                        }}
                      />
                    </TabPanel>

                    {/* The Species tab's content, hidden with its tab.
                    <TabPanel id="species" className="pt-6">
                      <SpeciesView onOpenRecord={(id) => openRecord(id)} />
                    </TabPanel>
                    */}

                    {canSeeDatasets && (
                      <TabPanel id="datasets" className="pt-6">
                        <DatasetsTab datasetHref={datasetHref} />
                      </TabPanel>
                    )}

                    <TabPanel id="artefacts" className="pt-6">
                      <ArtefactsView
                        artefacts={artefacts}
                        onOpen={setLightboxIndex}
                        onOpenRecord={openRecord}
                        onUploadAttachments={() => setBulkAttach(true)}
                      />
                    </TabPanel>
                    {canSeeAudit && (
                      <TabPanel id="audit" className="pt-6">
                        <ProjectAuditTab />
                      </TabPanel>
                    )}
                    {/* The Project access tab (25 Oct 2026) was archived on 16 Nov 2026: not a tranche 1 feature, not in the approved
                        wireframes or the BRD. The idea stays in the project-access lab. */}
                  </ContentTabs>
                </div>
              ) : (
                <SectionPlaceholder node={activeSectionNode} />
              )}
            </main>
          </>
        )}
      </div>

      <ArtefactLightbox
        artefacts={artefacts}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}
