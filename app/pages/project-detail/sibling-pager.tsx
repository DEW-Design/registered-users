"use client";

// "1 of 4" with a chevron each side, for a record that has others under the same parent (a site's visit, transect, quadrat and trap are four; designer,
// 17 Dec 2026: "When I click a record under Cleland Stringybark it should show 1 of 4"): the chevrons step through them in the tree's order (designer, 17 Dec 2026: "if a site has 3 visits, we should have a little < 1 of 3 >").
// Not drawn for a record that is alone under its parent, a new record, or while editing (stepping away would lose the edit). It sits in the path bar, with the full-screen control: it is wayfinding, not part of the header (designer, 17 Dec 2026: "Need a better position for this").

import { ChevronLeft, ChevronRight } from "@untitledui/icons";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { useEditStore } from "./edit-store";
import type { SurveyRecord } from "./survey-data";

export function SiblingPager({ record, onSelect }: { record: SurveyRecord; onSelect: (id: string) => void }) {
  const { childrenOf } = useEditStore();
  const same = childrenOf(record.parentId);
  const at = same.findIndex((r) => r.id === record.id);
  if (same.length < 2 || at < 0) return null;
  return (
    <div role="group" aria-label="Records under the same parent" className="flex items-center gap-1 text-sm text-tertiary">
      <ButtonUtility size="xs" color="tertiary" icon={ChevronLeft} tooltip={"Previous record"} isDisabled={at === 0} onPress={() => onSelect(same[at - 1].id)} />
      <span className="tabular-nums" aria-live="polite">
        {at + 1} of {same.length}
      </span>
      <ButtonUtility size="xs" color="tertiary" icon={ChevronRight} tooltip={"Next record"} isDisabled={at === same.length - 1} onPress={() => onSelect(same[at + 1].id)} />
    </div>
  );
}
