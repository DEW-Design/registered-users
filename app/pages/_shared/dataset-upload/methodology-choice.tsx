"use client";

import { Download01 } from "@untitledui/icons";
import { AlertFullWidth } from "@/components/application/alerts/alerts";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import {
  GENERAL_TEMPLATES,
  templateOfMethodology,
} from "@/app/pages/_shared/dataset-upload/dataset-data";
import { datasetTemplates } from "@/app/pages/_shared/template-finder/template-data";
import type { AcceptedMethodology } from "@/app/pages/_shared/dataset-upload/accepted-methodologies";

// The methodologies a project accepts, and the template for each, for the template upload card (`template-upload.tsx`). A methodology with a template of its own has that one to download; one without, and a
// project with no methodologies, are offered Simple, Three-tiered and Custom to start from (the designer, 30 Nov 2026: "in case the user has no templates to start with"). Adding a new methodology to the project from here is
// not built (the designer: "we're not doing this now"). A Download button goes nowhere yet: there are no template files in the preview.

export interface MethodologyOption {
  name: string;
}

/** The accepted methodologies as one list, in the order Add Project holds them: each methodology, and a method that has none listed under it as itself. */
export function methodologyOptions(
  accepted: AcceptedMethodology[],
): MethodologyOption[] {
  return accepted.flatMap((a) =>
    a.accepted.length > 0
      ? a.accepted.map((name) => ({ name }))
      : [{ name: a.method }],
  );
}

const titleOf = (templateId: string) =>
  datasetTemplates.find((t) => t.id === templateId)?.title ?? templateId;

/** One template as a unit: its name, what it is, and the one Download for it, together in a card (the name sat in the button before, with the description cut off below it: the action and what it was for were two things).
 *  The button goes nowhere yet: there are no template files in the preview. `row` lays one card out across (the title and description beside the button); three sit in a row of columns, the button at the foot of each. */
function TemplateCard({
  title,
  description,
  label,
  row = false,
}: {
  title: string;
  description: string;
  label: string;
  row?: boolean;
}) {
  return (
    <div
      className={
        row
          ? "flex flex-col gap-3 rounded-xl border border-secondary bg-primary p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          : "flex flex-col gap-3 rounded-xl border border-secondary bg-primary p-4"
      }
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-semibold text-primary">{title}</p>
        <p className="max-w-prose text-sm text-tertiary">{description}</p>
      </div>
      <Button
        color="secondary"
        size="sm"
        iconLeading={Download01}
        className={row ? "w-max shrink-0" : "mt-auto w-max"}
        aria-label={`Download ${label}`}
      >
        Download
      </Button>
    </div>
  );
}

/** The template to start from, for the methodology chosen: its own, one card with the Template Finder's description; or, where it has none (or the project has no methodologies), the three general ones, Simple,
 *  Three-tiered and Custom, side by side so they can be compared, each with a line on what it holds and when it suits. */
export function TemplateOptions({ name }: { name?: string }) {
  const own = name ? templateOfMethodology(name) : undefined;
  if (own)
    return (
      <TemplateCard
        row
        title={own.title}
        description={own.description}
        label={own.title}
      />
    );
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {GENERAL_TEMPLATES.map((t) => (
        <TemplateCard
          key={t.label}
          title={t.label}
          description={t.help}
          label={`the ${t.label} (${titleOf(t.templateId)})`}
        />
      ))}
    </div>
  );
}

/** Whether a methodology has a template of its own: what the step after the choice says depends on it. */
export const hasOwnTemplate = (name?: string) =>
  !!name && !!templateOfMethodology(name);

/** The one alert at the top of Dataset files: which methodologies the project accepts (the designer, 1 Dec 2026: "we'll also need to retain 'these are all the methodologies your project accepts' at the top"), and the
 *  line that the data has to be in one of our templates. **Every methodology is shown, none behind a click** ("why should I click to see data that's critical to my decision making?"): they are the design system's
 *  `Badge`, wrapping onto as many lines as they need (about 130px for seven, where a numbered list took 400px). Nothing here is built for it: an `AlertFullWidth`, `Badge`s and text. A project with none says only the
 *  template line. */
export function AcceptedMethodologiesAlert({
  options,
}: {
  options: MethodologyOption[];
}) {
  return (
    <AlertFullWidth
      contained
      wrap
      color="gray"
      title={
        options.length > 0
          ? "Methodologies this project accepts"
          : "Your data needs to be in one of our templates"
      }
      // The description sits in a paragraph, so what is inside it is spans.
      description={
        <span className="mt-1 flex flex-col gap-3">
          {options.length > 0 && (
            <span className="flex flex-wrap items-center gap-1.5">
              {options.map((o) => (
                <Badge key={o.name} size="sm" color="gray">
                  {o.name}
                </Badge>
              ))}
            </span>
          )}
          <span>
            {options.length > 0
              ? "Your data needs to be in one of our templates so we can read it. Choose your methodology below and we'll give you the right one to take into the field."
              : "That's how we read it. Pick one of the templates below, fill it in, and come back to upload it."}
          </span>
        </span>
      }
      confirmLabel=""
    />
  );
}
