"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { DropZone, FileTrigger, Text, type DropZoneProps } from "react-aria-components";
import { CheckCircle, File05, Trash01, Upload01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { fileRulesFor, formatFileSize, isAcceptedFile, isSpreadsheet, UNSTRUCTURED_MAX_BYTES, type Accepts } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { readWorkbookColumns, type SheetColumns } from "@/app/pages/_shared/dataset-upload/custom-concepts";
import { cx } from "@/utils/cx";

// The upload area and its file queue, from the wireframe (Figma YMproGZfrFB5jUqPHPxMhk node 67:33213):
// "Click to upload or drag and drop here", then one row per file with its size, "Complete" and a
// progress bar. No DEW file-upload component exists yet, so this is composed on react-aria's real
// `DropZone` and `FileTrigger` (keyboard and drag-and-drop for free) with the DEW `Button`,
// `FeaturedIcon` and `ProgressBarBase`, and lives in app/pages, not components/** (CONTRACTS 1.4).
// It is a candidate for the Untitled UI File upload component when the designer wants it ingested.
// The XLS file glyph in the wireframe is a file-type icon asset that is not in the icon set (the
// "File Type Icon" gap logged earlier), so the queue uses the generic file icon.
//
// Progress is real: each file is read in the browser with `FileReader` and the bar follows its
// `progress` events. Nothing leaves the browser (there is no server here), and the contents are not
// kept, only the name, the size and the headings of each visible sheet (`sheets`, read from the same
// bytes once the file is in: they say which columns are custom concepts, see custom-concepts.ts).
//
// The same component adds structured data (spreadsheets) and unstructured data (PDFs, images, Word, audio, video, 10 MB each), in one queue where
// `accepts` is "everything": `accepts` sets what is taken (`fileRulesFor`), the size limit is for the unstructured files, and a file that is not
// a workbook is not read for headings.

export interface QueuedFile {
  id: string;
  name: string;
  size: number;
  loaded: number;
  status: "uploading" | "complete" | "error";
  /** The headings of each visible sheet, once read. Absent until then, and when the file could not be read as a workbook. */
  sheets?: SheetColumns[];
  /** Which template upload of the form the file was added to (`TemplateUploadCard`), where the form has several. */
  slot?: string;
}

/** The queue's state and the reading of each file. */
export function useFileQueue(accepts: Accepts = "spreadsheets") {
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [rejection, setRejection] = useState<{ type: string[]; size: string[] }>({ type: [], size: [] });
  const counter = useRef(0);

  const patch = useCallback((id: string, change: Partial<QueuedFile>) => setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...change } : f))), []);

  const add = useCallback(
    (incoming: File[], slots?: string[]) => {
      const ofType = incoming.filter((f) => isAcceptedFile(f.name, accepts));
      const accepted = ofType.filter((f) => isSpreadsheet(f.name) || f.size <= UNSTRUCTURED_MAX_BYTES);
      setRejection({ type: incoming.filter((f) => !isAcceptedFile(f.name, accepts)).map((f) => f.name), size: ofType.filter((f) => !accepted.includes(f)).map((f) => f.name) });
      if (accepted.length === 0) return;
      // `slots` names, for each accepted file in order, the template upload it belongs to.
      const entries = accepted.map((file, i) => ({ file, entry: { id: `file-${(counter.current += 1)}`, name: file.name, size: file.size, loaded: 0, status: "uploading" as const, ...(slots?.[i] ? { slot: slots[i] } : {}) } }));
      setFiles((prev) => [...prev, ...entries.map((e) => e.entry)]);
      for (const { file, entry } of entries) {
        const reader = new FileReader();
        reader.onprogress = (e) => e.lengthComputable && patch(entry.id, { loaded: e.loaded });
        reader.onload = () => {
          patch(entry.id, { loaded: file.size, status: "complete" });
          if (!isSpreadsheet(file.name)) return;
          // A file that is not a readable workbook is still uploaded; it just has no headings to check.
          readWorkbookColumns(reader.result as ArrayBuffer)
            .then((sheets) => patch(entry.id, { sheets }))
            .catch(() => undefined);
        };
        reader.onerror = () => patch(entry.id, { status: "error" });
        reader.readAsArrayBuffer(file);
      }
    },
    [patch, accepts],
  );

  const remove = useCallback((id: string) => setFiles((prev) => prev.filter((f) => f.id !== id)), []);
  // Takes out the files with these names: the sample files the Pre-fill sample content switch added (Prototype tools), and nothing the person added.
  const removeByName = useCallback((names: string[]) => setFiles((prev) => prev.filter((f) => !names.includes(f.name))), []);
  const rules = fileRulesFor(accepts);
  // What to tell the person about the files that were not added, in the form's error line. A file of the wrong type and a file that is too big are
  // different things to fix, so each is named with its own reason.
  const rejectedMessage = [
    rejection.type.length ? `We can only take ${rules.only} here. Not added: ${rejection.type.join(", ")}.` : "",
    rejection.size.length ? `Files other than spreadsheets can be up to ${UNSTRUCTURED_MAX_BYTES / (1024 * 1024)} MB each. Too big: ${rejection.size.join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    files,
    rejectedMessage: rejectedMessage || undefined,
    add,
    remove,
    removeByName,
    uploading: files.some((f) => f.status === "uploading"),
  };
}

export function UploadDropzone({
  onAdd,
  isInvalid,
  accepts = "spreadsheets",
  acceptedFileTypes = fileRulesFor(accepts).extensions,
  formats = fileRulesFor(accepts).formats,
  compact = false,
}: {
  /** A shorter drop area, without the icon: for one of several on a form. */
  compact?: boolean;
  onAdd: (files: File[]) => void;
  isInvalid?: boolean;
  /** What is being added: sets what the picker offers and the line under "Click to upload". */
  accepts?: Accepts;
  /** What the file picker offers. Dropped files are not filtered here: the caller checks them. */
  acceptedFileTypes?: string[];
  /** The line under "Click to upload", naming what can be added. */
  formats?: string;
}) {
  const onDrop: NonNullable<DropZoneProps["onDrop"]> = async (e) => {
    const dropped = await Promise.all(e.items.flatMap((item) => (item.kind === "file" ? [item.getFile()] : [])));
    onAdd(dropped);
  };

  return (
    <DropZone
      onDrop={onDrop}
      className={({ isDropTarget, isFocusVisible }) =>
        cx(
          "font-barlow flex flex-col items-center justify-center rounded-xl border border-dashed bg-primary text-center transition duration-100 ease-linear",
          compact ? "gap-1.5 px-4 py-5" : "gap-3 px-6 py-8",
          isInvalid ? "border-error" : "border-primary",
          isDropTarget && "border-brand bg-brand-50",
          isFocusVisible && "outline-2 outline-offset-2 outline-focus-ring",
        )
      }
    >
      {!compact && <FeaturedIcon icon={Upload01} theme="modern" color="gray" size="md" />}
      <Text slot="label" className="flex flex-wrap items-baseline justify-center gap-x-1 text-sm text-tertiary">
        <FileTrigger acceptedFileTypes={acceptedFileTypes} allowsMultiple onSelect={(list) => list && onAdd(Array.from(list))}>
          <Button color="link-color" size="sm">
            Click to upload
          </Button>
        </FileTrigger>
        <span>or drag and drop here</span>
      </Text>
      <p className="text-xs text-balance text-quaternary">{formats}</p>
    </DropZone>
  );
}

/** `renderDetails` draws what belongs to one file under its progress (the upload form: its methodology, permit number and URI or DOI). */
export function FileQueue({ files, onRemove, renderDetails, quietWhenDone = false }: { files: QueuedFile[]; onRemove: (id: string) => void; renderDetails?: (file: QueuedFile) => ReactNode; /** Once a file is in, its progress bar and 100% go: a finished bar says nothing (for a file inside another card). */ quietWhenDone?: boolean }) {
  if (files.length === 0) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label="Files to upload">
      {files.map((file) => {
        const percent = file.size === 0 ? 100 : Math.min(100, Math.round((file.loaded / file.size) * 100));
        return (
          <li key={file.id} className="flex items-start gap-3 rounded-xl border border-secondary bg-primary p-4">
            <FeaturedIcon icon={File05} theme="modern" color="gray" size="md" className="shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <p className="truncate text-sm font-medium text-secondary">{file.name}</p>
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-tertiary">
                  <span>
                    {formatFileSize(file.loaded)} of {formatFileSize(file.size)}
                  </span>
                  {file.status === "complete" && (
                    <span className="flex items-center gap-1 text-success-primary">
                      <CheckCircle className="size-4" />
                      Complete
                    </span>
                  )}
                  {file.status === "error" && <span className="text-error-primary">Couldn&apos;t read this file. Remove it and try again.</span>}
                </p>
              </div>
              {!(quietWhenDone && file.status === "complete") && (
                <div className="flex items-center gap-3">
                  <ProgressBarBase value={percent} className="flex-1" />
                  <span className="w-10 shrink-0 text-right text-sm font-medium text-secondary tabular-nums">{percent}%</span>
                </div>
              )}
              {renderDetails?.(file)}
            </div>
            <Button color="tertiary" size="sm" iconLeading={Trash01} aria-label={`Remove ${file.name}`} onPress={() => onRemove(file.id)} />
          </li>
        );
      })}
    </ul>
  );
}
