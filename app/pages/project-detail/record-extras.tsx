"use client";

// Something a page adds above a record's sections, in the record panel and in the full view: a lab's summary of a record that is worked out from the records under it (the BCM lab's Visit scores).
//
// The designer, 6 Dec 2026: the visit's scores "must not be an accordion ... shown in a different way that is easily available". An accordion is one of a record's sections and is closed until opened; this is
// drawn above them, always open, and reads the same in both views. A page gives `ProjectDetailTemplate` a function (`recordExtras`) from a record to what to show above its sections, or nothing; a page that
// gives none sees no change. The function is called inside a component, so what it returns may use hooks.

import { createContext, useContext, type ReactNode } from "react";
import type { SurveyRecord } from "./survey-data";

export type RecordExtras = (record: SurveyRecord) => ReactNode;

const ExtrasContext = createContext<RecordExtras | null>(null);
export const RecordExtrasProvider = ExtrasContext.Provider;

/** Where a record's extras are drawn: above its sections. Nothing when the page gave none, or none for this record. */
export function RecordExtrasSlot({ record }: { record: SurveyRecord }) {
  const extras = useContext(ExtrasContext);
  return extras ? <>{extras(record)}</> : null;
}
