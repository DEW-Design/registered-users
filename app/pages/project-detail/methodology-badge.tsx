"use client";

// A project's methodology as a tag (designer, 17 Dec 2026, a note on the records tree: "can we have a tag if it's a methodology? Like BCM
// Badge"): the project row of the tree and the project's header in the side panel say which methodology the project follows, so the
// methodology is read at a glance and not found by opening the project. Beside the project's name as a record's Red alert badge is beside its
// own (`RedAlertWeedBadge`). It is the design system's Badge. A methodology is only a project's when it is Systematic (the same test as
// `edit-store.tsx`'s `bcm`), and an "Other" one has no name to show, so it is left out (2.12). More than one shows the first and a count. It is
// plain text in a badge, not a control, because it sits inside a tree row.

import { Badge } from "@/components/base/badges/badges";
import { useEditStore } from "./edit-store";

/** The names of the methodologies the project follows, in the order it holds them (a project can have several). */
function useMethodologyNames(): string[] {
  const { project } = useEditStore();
  const { collectionMethods, methodologies } = project.collection;
  if (!collectionMethods.includes("systematic")) return [];
  return (methodologies ?? []).map((m) => m.id).filter((id) => id !== "Other");
}

/** The label to show in a narrow place, or null when the project has no named methodology (`methodologyLabel`, for a row that shows its type text only when there is none). */
export function useMethodologyLabel(): string | null {
  const names = useMethodologyNames();
  if (names.length === 0) return null;
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0];
}

/** `all`: one tag for each methodology (the panel's header has the room); otherwise the first and a count. */
export function MethodologyBadge({ all = false }: { all?: boolean }) {
  const names = useMethodologyNames();
  const label = useMethodologyLabel();
  if (!label) return null;
  if (all)
    return (
      <>
        {names.map((name) => (
          <Badge key={name} size="sm" color="brand" className="shrink-0">
            {name}
          </Badge>
        ))}
      </>
    );
  return (
    <Badge size="sm" color="brand" className="shrink-0">
      {label}
    </Badge>
  );
}
