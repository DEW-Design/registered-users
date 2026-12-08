// A section of the BCM site can carry two versions of itself ("BCM Current", "BCM Proposed"). In the parent prototype a reviewer switches between them with a design tool. This testing edition has no design
// tools (as with the Pre-fill sample switch), so there is no switch: a section shows the version it opens on (its `initial`). The names match the parent's file, so the screens that use them port unchanged.
import type { MetaSection } from "@/app/pages/project-detail/survey-data";

/** The section as it opens: the rows that belong to that version, or to every version. A section with no versions is returned as it is. */
export function useChosenSection(section: MetaSection): MetaSection {
  const def = section.reviewerChoice;
  if (!def) return section;
  return { ...section, rows: section.rows?.filter((r) => !r.variant || r.variant === def.initial) };
}

export const ReviewerChoiceSwitch: (props: { section: MetaSection }) => null = () => null;
