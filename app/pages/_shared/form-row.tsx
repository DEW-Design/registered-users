import type { ReactNode } from "react";
import { HintText } from "@/components/base/input/hint-text";

// The label-left / fields-right row every long form here is built from (DSA, DLA, and the second
// Add Project layout). One source so a form row reads identically on every create/edit screen.
/** The width of a form's field column, for the few things that sit in a form outside a row (the review, a section's lead-in action). */
export const FORM_FIELD_WIDTH = "max-w-[720px]";

/** `wide` lets the fields use the whole row instead of 720px, for fields shown beside something that needs room (version 2 Append's hierarchy tree). */
/** `titleLink` draws the title underlined, as a link (opt-in, so every other row is unchanged). It has nowhere to go yet: the address is not known, so none is made up (the business, 3 Dec 2026: "underline First Nations considerations, we will add some links later"). */
export function FormRow({ title, description, required, error, wide = false, titleLink = false, children }: { title: string; description?: string; required?: boolean; error?: string; wide?: boolean; titleLink?: boolean; children: ReactNode }) {
  return (
    <div className="grid gap-4 border-b border-secondary py-6 first:pt-0 last:border-b-0 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-primary">
          {titleLink ? (
            <a href="#" onClick={(e) => e.preventDefault()} className="underline underline-offset-2 outline-focus-ring hover:text-brand-secondary focus-visible:outline-2">
              {title}
            </a>
          ) : (
            title
          )}
          {required && <span className="text-brand-tertiary"> *</span>}
        </p>
        {description && <p className="text-sm text-balance text-tertiary">{description}</p>}
      </div>
      <div className={wide ? "flex flex-col gap-4" : "flex max-w-[720px] flex-col gap-4"}>
        {children}
        {error && <HintText isInvalid>{error}</HintText>}
      </div>
    </div>
  );
}
