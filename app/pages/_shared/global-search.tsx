"use client";

import { useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ComboBoxStateContext, type Key } from "react-aria-components";
import { Folder, SearchLg, SearchMd, UploadCloud02 } from "@untitledui/icons";
import { ComboBox } from "@/components/base/select/combobox";
import { SelectItem, SelectSection } from "@/components/base/select/select-item";
import { useAllProjects } from "@/app/pages/_shared/created-projects-store";
import { useDatasets, withSampleDatasets } from "@/app/pages/_shared/dataset-upload/dataset-store";
import { projectDetailsPath } from "@/app/pages/_shared/project-routes";
import { rootProjectForParentEventId, searchOccurrences, type SpeciesGroup } from "@/app/pages/_shared/map-search/search-data";
import { SPECIES_GROUP_ICON } from "@/app/pages/_shared/map-search/species-group-icons";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useRoleHref } from "@/lib/use-role-href";
import { useUserRole } from "@/lib/use-user-role";
import type { UserRole } from "@/lib/user-role";
import { recordAccess } from "@/app/pages/_shared/map-search/record-access";

// The header search: projects, species and datasets, and how they relate. Type a species and you see it,
// where it was recorded, and the projects that recorded it; type a project and you see it and the
// species it holds. Anything the dropdown does not list (events, occurrences, observations,
// artefacts) is one click away: "Search all records" opens Explore for the same term across all of
// South Australia, where every related record shows up in its own tab
// (app/pages/observations/page.tsx reads the `?q=` this sends).
//
// Species come from the same occurrence data Explore searches, under the same publication rule: a
// species is listed only when the project that recorded it is Active or Completed, so drafts and
// projects under review never surface one. A sensitive (Level 2) species is findable by name; its
// location is still obscured in Explore, as everywhere else.
//
// Datasets (the designer, 9 Dec 2026: "we've got dataset uploads in"): the sample uploads and the ones made in this browser, found by file name, dataset ID, project name or project
// number, each opening its own page on its project. Only for a role that can see datasets (3.15); Explore does not search them, so a dataset-only result has no "Search all records".
//
// Projects with no detail page are shown but inert (`isDisabled`), so selecting one can never
// misfire - the same convention as TaskItem/ProjectRow only linking rows with a real page, chosen
// directly by the user over explaining "no detail page yet" in the UI.
//
// Built on the real ComboBox (react-aria's AriaComboBox + our Popover/SelectItem/SelectSection).
//
// No status filter chips here - flagged directly by the user: filters belong on a results view
// (Explore) once there is something worth narrowing, not on a typeahead.
const PROMPT_ID = "__prompt__";
const NO_RESULTS_ID = "__no-results__";
const SPECIES_PREFIX = "species:";
const PROJECT_PREFIX = "project:";
const DATASET_PREFIX = "dataset:";

// Each group shows this many rows until "Show N more results" is pressed.
const GROUP_LIMIT = 5;

// Capped groups plus a "Show N more results" footer once there are more matches than fit (Mobbin:
// Codecademy's "View all results", Literal's "See all search results"). It lives in `listboxFooter`
// rather than as a listbox item, because a real item would run through `onSelectionChange` and
// overwrite the input with its own label.
//
// Provenance comes first: the line under a species is the organisation that published it and the
// project it was recorded in (the scientific name sits beside the common name), so where a record
// came from is the first thing read after what it is.
//
// Layout follows the Mobbin search patterns (Whop, Juicebox, Langdock: results grouped under
// headings with counts; komoot, Langdock: a short second line and the typed text in bold; Hashnode:
// "press Enter for all results"). Species and Projects are two titled groups, each row is a title
// with one line under it (organisation and project for a species; organisation for a project) and a
// short label on the right, and each species carries the icon for its group (mammal, bird, reptile, amphibian, plant).

export interface SpeciesEntry {
  species: string;
  commonName: string;
  family: string;
  group: SpeciesGroup;
  /** The published projects that recorded it, and the organisation behind each (same order). */
  projectNames: string[];
  projectOrgs: string[];
  projectIds: string[];
}

// One entry per species (scientific name), built from the occurrence data the role may see (a
// public user sees Level 1 only, see map-search/record-access.ts). Non-Biotic and Community rows
// (no family/group) are not species and are skipped.
export function buildSpeciesIndex(role: UserRole): SpeciesEntry[] {
  const byName = new Map<string, SpeciesEntry>();
  for (const o of searchOccurrences) {
    if (!o.family || !o.group || recordAccess(o, role) === "hidden") continue;
    const root = rootProjectForParentEventId(o.parentEventId);
    if (!root || (root.status !== "Active" && root.status !== "Completed")) continue;
    const entry = byName.get(o.species) ?? { species: o.species, commonName: o.commonName, family: o.family, group: o.group, projectNames: [], projectOrgs: [], projectIds: [] };
    if (!entry.projectIds.includes(root.id)) {
      entry.projectIds.push(root.id);
      entry.projectNames.push(root.name);
      entry.projectOrgs.push(root.org);
    }
    byName.set(o.species, entry);
  }
  return [...byName.values()];
}

export const matchesSpecies = (s: SpeciesEntry, q: string) => [s.commonName, s.species, s.family, s.group].some((v) => v.toLowerCase().includes(q));

// Provenance leads: who published the record and in which project, before anything else. A species
// recorded by several projects shows the first and counts the rest on the right.
const provenanceOf = (s: SpeciesEntry) => `${s.projectOrgs[0]}, ${s.projectNames[0]}`;
const moreProjects = (s: SpeciesEntry) => (s.projectIds.length > 1 ? `+${s.projectIds.length - 1} more` : undefined);

// Enter with no row highlighted opens Explore for what was typed. It is listened for on the window
// while the list is open (the footer only mounts then), before react-aria sees the key, because the
// ComboBox does nothing with Enter when no row is highlighted.
function SearchAllFooter({ term, remaining, searchable, onShowMore, onSearchAll }: { term: string; remaining: number; searchable: boolean; onShowMore: () => void; onSearchAll: () => void }) {
  const state = useContext(ComboBoxStateContext);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!searchable || e.key !== "Enter" || e.isComposing) return;
      if (!state || state.selectionManager.focusedKey != null) return;
      e.preventDefault();
      e.stopPropagation();
      onSearchAll();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [state, onSearchAll, searchable]);

  return (
    <div className="border-t border-secondary">
      {remaining > 0 && (
        <button
          type="button"
          onClick={onShowMore}
          className="w-full cursor-pointer px-3 py-2.5 text-left text-sm font-medium text-brand-secondary hover:bg-secondary hover:text-brand-secondary_hover"
        >
          Show {remaining} more result{remaining === 1 ? "" : "s"}
        </button>
      )}
      {searchable && <button
        type="button"
        onClick={onSearchAll}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm font-medium text-brand-secondary hover:bg-secondary hover:text-brand-secondary_hover"
      >
        <SearchLg className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">Search all records for &ldquo;{term}&rdquo;</span>
        <span className="shrink-0 rounded px-1 py-px text-xs font-medium text-quaternary ring-1 ring-secondary ring-inset" aria-hidden="true">
          Enter
        </span>
      </button>}
    </div>
  );
}

export function GlobalSearch() {
  const router = useRouter();
  const roleHref = useRoleHref();
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const term = query.trim();
  const q = term.toLowerCase();
  const role = useUserRole();
  const speciesIndex = useMemo(() => buildSpeciesIndex(role), [role]);

  // Prefix matches on the common name first, then the rest alphabetically.
  const speciesMatches = useMemo(
    () =>
      q
        ? speciesIndex
            .filter((s) => matchesSpecies(s, q))
            .sort((a, b) => Number(b.commonName.toLowerCase().startsWith(q)) - Number(a.commonName.toLowerCase().startsWith(q)) || a.commonName.localeCompare(b.commonName))
        : [],
    [q, speciesIndex],
  );

  const allProjects = useAllProjects();
  const canSeeDatasets = useFeatureAccess("datasetUpload");
  const storedDatasets = useDatasets();
  const datasetMatches = useMemo(() => {
    if (!q || !canSeeDatasets) return [];
    return withSampleDatasets(storedDatasets)
      .flatMap((dataset) => {
        const project = allProjects.find((p) => p.id === dataset.projectId);
        const projectName = project?.name ?? dataset.projectCode;
        const found = [dataset.id, dataset.projectCode, projectName, ...dataset.files.map((f) => f.name)].some((v) => v.toLowerCase().includes(q));
        return found ? [{ dataset, projectName }] : [];
      })
      .sort((a, b) => b.dataset.uploadedAt.localeCompare(a.dataset.uploadedAt) || b.dataset.id.localeCompare(a.dataset.id));
  }, [q, canSeeDatasets, storedDatasets, allProjects]);

  // Projects: matched by name or organisation, plus the ones that recorded a matching species -
  // the relation - each noting which species so it is clear why it is listed.
  const projectMatches = useMemo(() => {
    if (!q) return [];
    const relatedTo = new Map<string, string>();
    for (const s of speciesMatches.slice(0, GROUP_LIMIT)) for (const id of s.projectIds) if (!relatedTo.has(id)) relatedTo.set(id, s.commonName);
    return allProjects
      .filter((p) => p.name.toLowerCase().includes(q) || p.org.toLowerCase().includes(q) || relatedTo.has(p.id))
      .map((p) => ({ project: p, viaSpecies: p.name.toLowerCase().includes(q) || p.org.toLowerCase().includes(q) ? undefined : relatedTo.get(p.id) }));
  }, [q, speciesMatches, allProjects]);

  const shownSpecies = showAll ? speciesMatches : speciesMatches.slice(0, GROUP_LIMIT);
  const shownProjects = showAll ? projectMatches : projectMatches.slice(0, GROUP_LIMIT);
  const shownDatasets = showAll ? datasetMatches : datasetMatches.slice(0, GROUP_LIMIT);
  const remaining = speciesMatches.length + projectMatches.length + datasetMatches.length - shownSpecies.length - shownProjects.length - shownDatasets.length;

  const searchAllRecords = () => {
    if (!term) return;
    setQuery("");
    router.push(roleHref(`/pages/observations?q=${encodeURIComponent(term)}`));
  };

  const hasResults = shownSpecies.length + shownProjects.length + shownDatasets.length > 0;
  // Explore searches species and projects, not datasets.
  const searchesExplore = shownDatasets.length === 0 || shownSpecies.length + shownProjects.length > 0;
  const scope = canSeeDatasets ? "projects, species and datasets" : "projects and species";

  return (
    <ComboBox
      aria-label={`Search for ${scope}`}
      placeholder={`Search for ${scope}`}
      icon={SearchMd}
      shortcut={false}
      popoverMinWidth={440}
      popoverSize="auto"
      // The results are already filtered above (by species, family, group, project name and
      // organisation, and by relation). The ComboBox's own "text contains the input" filter would
      // hide the ones that match through something other than their label, so it is turned off.
      defaultFilter={() => true}
      inputValue={query}
      onInputChange={(value) => {
        setQuery(value);
        setShowAll(false);
      }}
      listboxFooter={q && (searchesExplore || remaining > 0) && <SearchAllFooter term={term} remaining={remaining} searchable={searchesExplore} onShowMore={() => setShowAll(true)} onSearchAll={searchAllRecords} />}
      onSelectionChange={(id: Key | null) => {
        // The prompt, the no-results row and every project with no page are `isDisabled`, so
        // react-aria never fires a selection for them. The footer controls live outside the
        // listbox entirely, so they cannot reach this handler.
        const key = String(id ?? "");
        if (key.startsWith(SPECIES_PREFIX)) {
          const species = speciesIndex.find((s) => s.species === key.slice(SPECIES_PREFIX.length));
          if (!species) return;
          setQuery("");
          router.push(roleHref(`/pages/observations?q=${encodeURIComponent(species.commonName)}`));
          return;
        }
        if (key.startsWith(PROJECT_PREFIX)) {
          const project = allProjects.find((p) => p.id === key.slice(PROJECT_PREFIX.length));
          if (!project?.href) return;
          setQuery("");
          router.push(roleHref(project.href));
          return;
        }
        if (key.startsWith(DATASET_PREFIX)) {
          const match = datasetMatches.find((m) => m.dataset.id === key.slice(DATASET_PREFIX.length));
          if (!match) return;
          setQuery("");
          const page = projectDetailsPath(match.dataset.projectId);
          router.push(roleHref(`${page}${page.includes("?") ? "&" : "?"}view=datasets&dataset=${encodeURIComponent(match.dataset.id)}`));
        }
      }}
    >
      {!q ? (
        <>
          {/* Keyed, so React never reuses this row as the no-results row below: react-aria rejects
              an item whose id changes ("Cannot change the id of an item"). */}
          <SelectItem key={PROMPT_ID} id={PROMPT_ID} label={`Start typing to search ${scope}`} isDisabled />
        </>
      ) : !hasResults ? (
        <>
          <SelectItem key={NO_RESULTS_ID} id={NO_RESULTS_ID} label={`No ${canSeeDatasets ? "projects, species or datasets" : "projects or species"} found for "${term}"`} isDisabled />
        </>
      ) : (
        <>
          {shownSpecies.length > 0 && (
            <SelectSection title="Species" count={speciesMatches.length}>
              {shownSpecies.map((s) => (
                <SelectItem
                  key={s.species}
                  id={`${SPECIES_PREFIX}${s.species}`}
                  label={s.commonName}
                  textValue={s.commonName}
                  labelSuffix={s.species}
                  supportingText={provenanceOf(s)}
                  trailingText={moreProjects(s)}
                  highlight={term}
                  icon={SPECIES_GROUP_ICON[s.group]}
                  stacked
                />
              ))}
            </SelectSection>
          )}
          {shownProjects.length > 0 && (
            <SelectSection title="Projects" count={projectMatches.length}>
              {shownProjects.map(({ project, viaSpecies }) => (
                <SelectItem
                  key={project.id}
                  id={`${PROJECT_PREFIX}${project.id}`}
                  label={project.name}
                  textValue={project.name}
                  supportingText={project.org}
                  trailingText={viaSpecies ? `Has ${viaSpecies}` : undefined}
                  highlight={term}
                  icon={Folder}
                  isDisabled={!project.href}
                  stacked
                />
              ))}
            </SelectSection>
          )}
          {shownDatasets.length > 0 && (
            <SelectSection title="Datasets" count={datasetMatches.length}>
              {shownDatasets.map(({ dataset, projectName }) => (
                <SelectItem
                  key={dataset.id}
                  id={`${DATASET_PREFIX}${dataset.id}`}
                  label={dataset.files[0]?.name ?? dataset.id}
                  textValue={dataset.files[0]?.name ?? dataset.id}
                  supportingText={`${dataset.id}, ${projectName}`}
                  trailingText={dataset.files.length > 1 ? `+${dataset.files.length - 1} more` : undefined}
                  highlight={term}
                  icon={UploadCloud02}
                  stacked
                />
              ))}
            </SelectSection>
          )}
        </>
      )}
    </ComboBox>
  );
}
