"use client";

import { useState, type ReactNode } from "react";
import { Plus, Trash01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Select } from "@/components/base/select/select";
import {
  FileQueue,
  UploadDropzone,
  type QueuedFile,
} from "@/app/pages/_shared/dataset-upload/upload-dropzone";
import { DatasetIdentifiers } from "@/app/pages/_shared/dataset-upload/dataset-identifiers";
import {
  TemplateOptions,
  hasOwnTemplate,
  type MethodologyOption,
} from "@/app/pages/_shared/dataset-upload/methodology-choice";
import { NumberedSteps } from "@/app/pages/_shared/numbered-steps";

// One template upload, as a short conversation (the designer, 30 Nov 2026: "What are you uploading today? Great - RAM? Awesome - here's the template. Come back when it's filled and here's the place to upload
// it. It has to be simple to understand. Users that may not know much about how to begin would struggle uploading files here"). Three plain steps, each said once and revealed as the one before it is answered:
// what are you uploading (the methodology), here is its template to fill in, then the place to upload it filled in. The general templates, Simple, Three-tiered and Custom, are only for a methodology that has
// no template of its own, as a starting point. The permit number and URI / DOI, both optional, are a link until they are wanted (progressive disclosure, 30 Nov 2026). The copy is the designer's tone, written
// by the agent: for the designer to correct.

export interface TemplateUpload {
  key: string;
  methodology?: string;
  permitNumber: string;
  uriDoi: string;
}

// A step's title and its one line sit together (4px apart), and the content a little way off: what belongs together is near, so the line reads as the title's, not the content's.
function Step({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-primary">{title}</p>
        {hint && <p className="max-w-prose text-sm text-tertiary">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function TemplateUploadCard({
  number,
  count,
  upload,
  methodologies,
  file,
  showErrors,
  onChange,
  onAdd,
  onRemoveFile,
  onRemove,
}: {
  number: number;
  count: number;
  upload: TemplateUpload;
  methodologies: MethodologyOption[];
  file: QueuedFile | undefined;
  showErrors: boolean;
  onChange: (change: Partial<TemplateUpload>) => void;
  onAdd: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  onRemove: () => void;
}) {
  const only = methodologies.length === 1 ? methodologies[0].name : undefined;
  const methodology = upload.methodology ?? only;
  const missing =
    showErrors && !!file && methodologies.length > 0 && !methodology;
  // The template and the place to upload wait for the answer to the first question (a project with no methodologies has no question).
  const ready = methodologies.length === 0 || !!methodology;
  const [identifiers, setIdentifiers] = useState(false);
  const showIdentifiers =
    identifiers || !!upload.permitNumber || !!upload.uriDoi;

  // The steps, numbered as they are reached (the designer, 1 Dec 2026: the numbered list belongs in the Dataset files section): what are you uploading, the template, the place to upload it. With one methodology
  // or none there is nothing to ask, and the numbering starts at the template.
  const steps: ReactNode[] = [];
  if (methodologies.length > 1)
    steps.push(
      <Step
        key="what"
        title="What are you uploading today?"
        hint="How you collected this data. It decides which template you need."
      >
        <Select
          aria-label="Methodology"
          isRequired
          placeholder="Choose a methodology"
          items={methodologies.map((m) => ({ id: m.name, label: m.name }))}
          selectedKey={methodology ?? null}
          onSelectionChange={(key) => onChange({ methodology: String(key) })}
          isInvalid={missing}
          hint={
            missing
              ? "Choose a methodology so we know which template to expect"
              : undefined
          }
        >
          {(item) => <Select.Item {...item}>{item.label}</Select.Item>}
        </Select>
      </Step>,
    );
  // The template step stays when a file is in, and looks as it did: the numbers keep their places (1, 2, 3, and not 1, 2 with the upload step renumbered, which read as a jump), and a step does not change its shape or its words
  // when data arrives (the designer, 1 Dec 2026: "does this signal inconsistency?", of a template card that had become a bare button and a step title that had changed). Only the drop area becomes the file.
  if (ready)
    steps.push(
      <Step
        key="template"
        title={
          hasOwnTemplate(methodology)
            ? "Here's your template"
            : "Start from one of these templates"
        }
        hint={
          hasOwnTemplate(methodology)
            ? "Take it into the field, fill it in as you survey, then come back here to upload it."
            : `${methodology ? "We don't have a ready-made template for this methodology yet. " : ""}Pick the one that suits your data, take it into the field, and come back to upload it when it's filled in.`
        }
      >
        <TemplateOptions name={methodology} />
      </Step>,
    );
  // Step 3 is open, with the drop area, as soon as the methodology is chosen: no toggle to find and press (the designer, 1 Dec 2026: "users might not understand that they need to click the accordion toggle to upload.
  // Save as many clicks as possible. That's the first rule"). It was a link, then a closed accordion row; both needed a click before the person could upload what they had come to upload.
  if (ready || file)
    steps.push(
      <Step key="upload" title="All filled in? Upload it here">
        {file ? (
          <FileQueue quietWhenDone files={[file]} onRemove={onRemoveFile} />
        ) : (
          <UploadDropzone compact accepts="spreadsheets" onAdd={onAdd} />
        )}
        {file &&
          (showIdentifiers ? (
            <DatasetIdentifiers
              answers={upload}
              update={(change) => onChange(change)}
            />
          ) : (
            <Button
              color="link-color"
              size="sm"
              iconLeading={Plus}
              className="w-max"
              onClick={() => setIdentifiers(true)}
            >
              Add a permit number or DOI (optional)
            </Button>
          ))}
      </Step>,
    );

  return (
    <div className="flex flex-col gap-6 rounded-xl border border-secondary bg-primary p-5">
      {count > 1 && (
        <div className="flex min-h-8 items-center justify-between gap-3">
          <p className="text-sm font-semibold text-primary">{`Template ${number}`}</p>
          <Button
            color="tertiary"
            size="sm"
            iconLeading={Trash01}
            aria-label={`Remove template upload ${number}`}
            onClick={onRemove}
          />
        </div>
      )}

      <NumberedSteps className="gap-6" steps={steps} />
    </div>
  );
}
