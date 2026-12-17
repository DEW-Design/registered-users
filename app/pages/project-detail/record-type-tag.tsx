"use client";

// A record's type as a tag, wherever the record is listed (the records tree and the path's folded steps): one treatment, so the same record is tagged the same way
// (designer, 17 Dec 2026: "Needs to be consistent with badges"). An event is its type ("Site", "Visit"); an occurrence or an observation also names its kind
// ("Observation-Non-biotic"), because a type like Non-biotic or Individual does not say which it is, and takes the colour of the kind's shape in the tree
// (green circle, blue triangle), so the colour and the words say the same thing.

import { Badge } from "@/components/base/badges/badges";
import { typeLabel } from "@/app/pages/_shared/record-shapes";
import {
  typeDescription,
  type RecordKind,
  type SurveyRecord,
} from "./survey-data";

export function RecordTypeTag({
  record,
  quiet = false,
}: {
  record: { kind: RecordKind; type: string };
  /** In a long list: only an event keeps its pill; an occurrence or observation is its type as quiet text, the shape already says the kind (designer, 17 Dec 2026: "The pills on the right may get very overwhelming"). */ quiet?: boolean;
}) {
  if (quiet && record.kind !== "event") {
    // What the type means, in the business's own words (`typeDescription` reads only kind and type): "Observation-Population: Counts and structure of a group of one species" (designer, 17 Dec 2026: "how would I know what is population / individual").
    const meaning = typeDescription(record as SurveyRecord);
    return (
      <span
        className="text-xs font-medium text-tertiary"
        title={meaning ? `${typeLabel(record)}: ${meaning}` : typeLabel(record)}
      >
        {record.type}
      </span>
    );
  }
  return (
    <Badge
      size="sm"
      color={
        record.kind === "occurrence"
          ? "success"
          : record.kind === "observation"
            ? "blue"
            : "gray"
      }
    >
      {record.kind === "event" ? record.type : typeLabel(record)}
    </Badge>
  );
}
