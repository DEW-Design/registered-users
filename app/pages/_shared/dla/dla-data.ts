import type { Boundary } from "@/app/pages/_shared/map-search/geo";

// Data Licencing Agreement (DLA) model + seed data for /pages/dla. Shaped from the Master Flows
// wireframe (Figma YMproGZfrFB5jUqPHPxMhk, node 33:43259: No DLAs Yet / Request-Renew / View /
// Approve-Reject), re-fitted to the shell the same way DSA was - see context/decisions/2026-09-23-03-data-licencing-agreement-dla-workflow-built-at-pages.md, "Data Licencing
// Agreement (DLA)" for the full mapping and every deliberate departure from the wireframe.
//
// Status now follows the shared DSA/DLA workflow model (see agreement-status.ts) - Draft, Submitted,
// Under Review, On Hold, Approved, Rejected, Active, Closed, Cancelled - replacing the wireframe's
// own narrower Active/Under Review/Rejected/Expired/Withdrawn set (see context/decisions/2026-09-24-04-unified-dsa-dla-status-model-rolled-straight-into.md, "Unified
// DSA/DLA status model" for the source and every decision behind it). Two real, new capabilities
// this brought to DLA specifically: a request can now be saved as a Draft before submitting (the
// wireframe's own form had no draft step at all), and Submitted/Under Review are now distinct
// stages, not one and the same.
export type { AgreementStatus as DlaStatus, AgreementEvent as DlaEvent } from "@/app/pages/_shared/agreement-status";
export { agreementStatusOrder as dlaStatusOrder, agreementStatusMeta as dlaStatusMeta } from "@/app/pages/_shared/agreement-status";
import type { AgreementStatus as DlaStatus, AgreementEvent as DlaEvent } from "@/app/pages/_shared/agreement-status";
import { localIsoDate } from "@/app/pages/_shared/agreement-status";
import { REVIEWING_ADMIN_NAME } from "@/app/pages/_shared/agreement-scope";

// A location's access level, as a request saved before 7 Dec 2026 recorded it (see `LegacyDla`). A request no longer has locations or an access level.
export type DlaAccessLevel = "level2" | "level3";

// How a location was captured - drives the badge shown next to it on the review/detail screens.
// "map" covers both of the wireframe's "Defined on Map" (a drawn circle) and "Defined Polygon" (a
// drawn polygon) labels, disambiguated by the resulting boundary's own `kind` - see
// `dlaLocationMethodLabel` below. "list" (choosing a real national park) has no example row in the
// wireframe's own review screen, so its label ("Selected from List") is this build's own honest
// addition, not copied from anywhere.
export type DlaLocationMethod = "shapefile" | "map" | "list" | "coordinates";

export interface DlaLocation {
  id: string;
  name: string;
  method: DlaLocationMethod;
  boundary: Boundary;
  level: DlaAccessLevel;
  /** Only meaningful when `level` is "level3" - which real projects this location's enhanced access is requested for. */
  projectIds: string[];
}

export function dlaLocationMethodLabel(location: DlaLocation): string {
  if (location.method === "shapefile") return "Uploaded Shapefile";
  if (location.method === "list") return "Selected from List";
  if (location.method === "coordinates") return "Defined Coordinates";
  return location.boundary.kind === "polygon" ? "Defined Polygon" : "Defined on Map";
}

export interface DlaRequestor {
  firstName: string;
  lastName: string;
  organisation: string;
  email: string;
  phone: string;
}

/** A request as it was saved before 7 Dec 2026: with locations and an access level, and the requester's own asked-for window (start and end).
 *  Kept so a request already in a browser is carried into the current shape (`dlaFromLegacy`, the store's `migrate`, CONTRACTS 5.7), and so the seed below
 *  is that same data read through the same door. Nothing else reads it. */
export interface LegacyDla {
  /** The display ID (DLA-2026-00502) - also the unique key. */
  id: string;
  status: DlaStatus;
  locations: DlaLocation[];
  purpose: string;
  /** The requester's own asked-for window (step 2, "Agreement Period") - distinct from the grant
   *  period an admin actually sets on approval below. */
  requestPeriodFrom: string;
  requestPeriodTo: string;
  /** The admin-set grant period ("Approve Request" modal) - "" until the request is approved. */
  validFrom: string;
  validTo: string;
  requestor: DlaRequestor;
  /** The signed agreement an admin attaches on approval - distinct from a requester's own upload, which this workflow doesn't have (a request has no file of its own to submit, only what an admin issues back). Real bytes (a base64 data URL), not just a filename - see CONTEXT.md, "Phase 1: admin uploads, requester downloads" - so "Download PDF" on the deep dive is a genuine download, not a toast. */
  agreementFile: DlaAgreementFile | null;
  /** "Custom DLA" checkbox on the Approve Request modal. */
  isCustom: boolean;
  customNote: string;
  rejectionReason: string;
  submittedAt: string;
  updatedAt: string;
  /** The Audit Log tab's own dated trail of every status this request has moved through. */
  history: DlaEvent[];
}

/** The Approve Request modal's own real upload - a name, its byte size (enforced against
 *  `MAX_AGREEMENT_FILE_BYTES` at the point of picking it), and the file's own content as a real,
 *  downloadable `data:` URL (`FileReader.readAsDataURL`, read in `dla-detail.tsx` - a DOM API, kept
 *  out of this otherwise-server-safe data module). A base64 data URL is a plain string, so it
 *  round-trips through `JSON.stringify`/localStorage exactly like everything else this store
 *  persists - no new serialisation plumbing needed, unlike a raw `Blob` (which `JSON.stringify`
 *  reduces to `"{}"`). */
export interface DlaAgreementFile {
  name: string;
  size: number;
  dataUrl: string;
}

/** The "PDF, PNG, JPG (max. 2mb)" hint on the Approve Request modal's `InputFile`, enforced for
 *  real - a real per-record file base64-encoded into a zustand-persisted, localStorage-backed
 *  store is a genuine quota risk (a browser's whole-origin localStorage budget is typically
 *  5-10MB) if left unbounded; 2MB keeps a single record's worst case well inside that. */
export const MAX_AGREEMENT_FILE_BYTES = 2 * 1024 * 1024;

/** What the "Approve Request" modal collects - the fields it sets on approval. */
export interface DlaApproveInput {
  validFrom: string;
  validTo: string;
  agreementFile: DlaAgreementFile | null;
  isCustom: boolean;
  customNote: string;
}

// ── Formatting (hand-rolled, not Intl, so server and client render the same string) ──

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d, weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}

/** "12 Jul 2025" */
export function formatShortDate(iso: string): string {
  if (!iso) return "";
  const { y, m, d } = parseIso(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "Friday 30 Jan 2026" - the list's date-group headings. */
export function formatLongDate(iso: string): string {
  if (!iso) return "";
  const { y, m, d, weekday } = parseIso(iso);
  return `${DAYS[weekday]} ${d} ${MONTHS[m - 1]} ${y}`;
}

export function todayIso(): string {
  return localIsoDate();
}

export function requestorName(r: DlaRequestor): string {
  return `${r.firstName} ${r.lastName}`.trim();
}

/** A minimal, real, valid one-page PDF (plain text objects, the built-in Helvetica font, a real
 *  computed xref table) - not a fabricated byte blob. Used only for seed data: the 3 already-
 *  "approved" seed requests below need something real to download too, and there is no actual
 *  signed document behind them to recover, so this stands in as an honest placeholder ("this is a
 *  placeholder", not real agreement text) rather than the record silently having no downloadable
 *  file at all. Every agreement approved through the real Approve Request modal from here on
 *  attaches the requester's own real uploaded bytes instead (`readAgreementFile`, dla-detail.tsx). */
function placeholderAgreementFile(id: string): DlaAgreementFile {
  const lines = [
    "Data Licencing Agreement",
    id,
    "This is a placeholder document. This preview does not store a real signed agreement for it.",
  ];
  const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const stream = lines.map((line, i) => `BT /F1 ${i === 0 ? 16 : 11} Tf 72 ${700 - i * 26} Td (${escape(line)}) Tj ET`).join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return { name: `${id}.pdf`, size: pdf.length, dataUrl: `data:application/pdf;base64,${btoa(pdf)}` };
}

/** Draft through On Hold the request is still being decided, so the form stays open. Approved is already a decision (the business's own sheet has it "remain as
 *  Approved... until the date... becomes active"), so it cannot be edited in place; changing it takes a new request, the same "Renew creates a new record" precedent
 *  this workflow applies to a Closed agreement.
 *
 *  The single source of truth for whether a request can be edited at all - both the deep dive's own Edit action (dla-detail.tsx) and the edit route itself
 *  (app/pages/dla/[id]/edit) must check this, since a status guard only on the button doesn't stop a direct URL visit. */
export function isDlaEditable(status: DlaStatus): boolean {
  return status === "draft" || status === "submitted" || status === "under_review" || status === "on_hold";
}

/** Next display ID: DLA-<this year>-<one past the highest sequence number in use>. */
export function nextDlaId(existing: Dla[]): string {
  const highest = existing.reduce((max, dla) => Math.max(max, Number(dla.id.split("-")[2]) || 0), 0);
  return `DLA-${new Date().getFullYear()}-${String(highest + 1).padStart(5, "0")}`;
}

let locationCounter = 0;
export function newLocationId(): string {
  locationCounter += 1;
  return `loc-${Date.now().toString(36)}-${locationCounter}`;
}

const emptyRequestor = (): DlaRequestor => ({ firstName: "", lastName: "", organisation: "", email: "", phone: "" });

/** Where the request screens live. */
export const DLA_ROOT = "/pages/dla";

// ── The request, as the business now asks it (the designer, 7 Dec 2026) ──
//
// Only the details step stays, and it is reduced:
//   - Purpose of Data Use is mandatory, and asks for the reason for the access or whether it is legislative compliance.
//   - Agreement Period is a proposed start date, optional: "do they have any critical start dates". There is no end date to ask; the agreement is granted for one
//     year from its start date, which the business sets on approval.
//   - Your Information is filled in from the signed-in person's account, to confirm or edit. The organisation is required, and so is a key contact at it:
//     a request can only be made for an organisation with a key contact to agree to the licence.
// The reviewer reads the request, attaches the physical (signed) agreement and approves. The statuses, the audit trail and the approval flow are unchanged.

/** The person at the organisation who agrees to the licence: the requestor, or someone else. */
export interface DlaKeyContact {
  isRequestor: boolean;
  /** Only read when `isRequestor` is false. */
  name: string;
  email: string;
}

export interface Dla {
  /** The display ID (DLA-2026-00502) - also the unique key. */
  id: string;
  status: DlaStatus;
  /** Why the access is needed, or the legislative compliance it is for. */
  purpose: string;
  /** A date the access is needed by. "" when none is critical: the business then sets the start when it approves. */
  proposedStart: string;
  requestor: DlaRequestor;
  keyContact: DlaKeyContact;
  /** The agreement's period, set by the reviewer on approval: its start, and one year on. "" until approved. */
  validFrom: string;
  validTo: string;
  /** The physical (signed) agreement the reviewer attaches on approval. Real bytes (a base64 data URL), so "Download PDF" is a genuine download. */
  agreementFile: DlaAgreementFile | null;
  /** "Custom DLA" checkbox on the Approve request modal. */
  isCustom: boolean;
  customNote: string;
  rejectionReason: string;
  submittedAt: string;
  updatedAt: string;
  /** The Audit Log tab's own dated trail of every status this request has moved through. */
  history: DlaEvent[];
}

/** What the request form edits - a `Dla` minus what the workflow itself assigns. */
export type DlaDraft = Omit<Dla, "id" | "status" | "submittedAt" | "updatedAt" | "history">;

/** The key contact as a name and an address, whoever it is. */
export function keyContactOf(r: Pick<Dla, "requestor" | "keyContact">): { name: string; email: string; isRequestor: boolean } {
  return r.keyContact.isRequestor
    ? { name: requestorName(r.requestor), email: r.requestor.email, isRequestor: true }
    : { name: r.keyContact.name, email: r.keyContact.email, isRequestor: false };
}

/** The agreement runs for one year: the day before the same date next year (a start on 1 Dec 2026 ends 30 Nov 2027). */
export function oneYearFrom(startIso: string): string {
  if (!startIso) return "";
  const [y, m, d] = startIso.split("-").map(Number);
  return localIsoDate(new Date(y + 1, m - 1, d - 1));
}

/** A blank request. The person's own details are put in by the form, so a draft starts as theirs. The start date is empty on purpose: a date here would say a
 *  start is critical when nobody said so (the one start-type date that does not open as today, CONTRACTS 2.11, see the decision file). */
export function emptyDlaDraft(): DlaDraft {
  return {
    purpose: "",
    proposedStart: "",
    requestor: emptyRequestor(),
    keyContact: { isRequestor: true, name: "", email: "" },
    validFrom: "",
    validTo: "",
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "",
  };
}

// ── Validation ──

export type DlaErrors = Record<string, string>;
export type DlaGroup = "purpose" | "period" | "you";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Field errors by path. A draft only needs the organisation (what identifies it); a submitted request needs the rest. */
export function validateDla(draft: DlaDraft, mode: "draft" | "submit" = "submit"): DlaErrors {
  const errors: DlaErrors = {};
  if (mode === "draft") {
    if (!draft.requestor.organisation.trim()) errors["requestor.organisation"] = "Enter your organisation";
    return errors;
  }

  // In the order the form asks them, so the first error is the first thing on the page that needs an answer.
  if (!draft.purpose.trim()) errors.purpose = "Say why you need this access, or that it is for legislative compliance";
  if (!draft.requestor.firstName.trim()) errors["requestor.firstName"] = "Enter a first name";
  if (!draft.requestor.lastName.trim()) errors["requestor.lastName"] = "Enter a last name";
  if (!draft.requestor.email.trim()) errors["requestor.email"] = "Enter an email address";
  else if (!EMAIL.test(draft.requestor.email.trim())) errors["requestor.email"] = "Enter a valid email address";
  if (!draft.requestor.organisation.trim()) errors["requestor.organisation"] = "Enter your organisation";

  if (!draft.keyContact.isRequestor) {
    // One field: a person is chosen, which sets both their name and their email (the form's key contact combo box), so one message covers both. An address already saved that is not valid is still refused.
    if (!draft.keyContact.name.trim() || !draft.keyContact.email.trim()) errors["keyContact.name"] = "Choose the key contact";
    else if (!EMAIL.test(draft.keyContact.email.trim())) errors["keyContact.email"] = "Enter a valid email address";
  }
  return errors;
}

export function errorGroup(path: string): DlaGroup {
  return path === "purpose" ? "purpose" : "you";
}

// ── Saved requests from before 7 Dec 2026 ──

/** A request saved before the request was simplified, read into the current shape (CONTRACTS 5.7). The locations, the access level and the requested end date go; the
 *  requested start becomes the proposed start; the agreement's end is one year from its start (a request approved for two years is brought in line with the one-year rule);
 *  the key contact is the requestor, as nobody named another. Safe to run on a request already in the current shape. */
export function dlaFromLegacy(d: LegacyDla | Dla): Dla {
  if (!("locations" in d) && "proposedStart" in d && "keyContact" in d) return d as Dla;
  const old = d as LegacyDla;
  return {
    id: old.id,
    status: old.status,
    purpose: old.purpose,
    proposedStart: old.requestPeriodFrom,
    requestor: old.requestor,
    keyContact: { isRequestor: true, name: "", email: "" },
    validFrom: old.validFrom,
    validTo: old.validFrom ? oneYearFrom(old.validFrom) : "",
    agreementFile: old.agreementFile,
    isCustom: old.isCustom,
    customNote: old.customNote,
    rejectionReason: old.rejectionReason,
    submittedAt: old.submittedAt,
    updatedAt: old.updatedAt,
    history: old.history,
  };
}

// ── Seed data ──
// Real South Australian national parks (app/pages/_shared/map-search/geo.ts) stand in for the
// wireframe's fictional "Cleland National Park - Zone N" rows, same "reuse real data" precedent
// this build already applies to Explore's own search results.

const boundary = (id: string, center: [number, number], radiusKm: number): Boundary => ({ id, kind: "circle", center, radiusKm });

const legacySeedDlas: LegacyDla[] = [
  {
    id: "DLA-2025-01348",
    status: "active",
    locations: [
      {
        id: "loc-1",
        name: "Flinders Ranges National Park",
        method: "map",
        boundary: boundary("b-1", [-31.49, 138.6], 40),
        level: "level3",
        projectIds: ["adelaide-hills", "flinders"],
      },
      {
        id: "loc-2",
        name: "Belair National Park",
        method: "shapefile",
        boundary: boundary("b-2", [-35.02, 138.65], 8),
        level: "level2",
        projectIds: [],
      },
    ],
    purpose: "Monitoring biodiversity health, assessing threatened species distribution, and conducting collaborative regional ecology research.",
    requestPeriodFrom: "2026-01-26",
    requestPeriodTo: "2027-01-25",
    validFrom: "2026-01-26",
    validTo: "2027-01-25",
    requestor: { firstName: "Phoenix", lastName: "Baker", organisation: "South Australian Museum", email: "phoenix.baker@example.org", phone: "" },
    agreementFile: placeholderAgreementFile("DLA-2025-01348"),
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-01-20",
    updatedAt: "2026-01-26",
    history: [
      { status: "draft", at: "2026-01-20", by: "Phoenix Baker" },
      { status: "submitted", at: "2026-01-21", by: "Phoenix Baker" },
      { status: "under_review", at: "2026-01-23", by: REVIEWING_ADMIN_NAME },
      { status: "active", at: "2026-01-26", by: REVIEWING_ADMIN_NAME },
    ],
  },
  {
    id: "DLA-2026-00502",
    status: "under_review",
    locations: [
      {
        id: "loc-3",
        name: "Coorong National Park",
        method: "list",
        boundary: boundary("b-3", [-35.79, 139.29], 15),
        level: "level3",
        projectIds: ["coorong"],
      },
    ],
    purpose: "Seasonal waterbird survey work requiring access to threatened shorebird occurrence records.",
    requestPeriodFrom: "2026-10-01",
    requestPeriodTo: "2027-09-30",
    validFrom: "",
    validTo: "",
    requestor: { firstName: "Maya", lastName: "Dewitt", organisation: "Birds SA", email: "maya.dewitt@example.org", phone: "0400 555 210" },
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-09-18",
    updatedAt: "2026-09-18",
    history: [
      { status: "draft", at: "2026-09-18", by: "Maya Dewitt" },
      { status: "submitted", at: "2026-09-18", by: "Maya Dewitt" },
      { status: "under_review", at: "2026-09-18", by: REVIEWING_ADMIN_NAME },
    ],
  },
  {
    id: "DLA-2026-00487",
    status: "rejected",
    locations: [
      {
        id: "loc-4",
        name: "Nullarbor National Park",
        method: "coordinates",
        boundary: boundary("b-4", [-31.43, 130.9], 25),
        level: "level3",
        projectIds: ["flinders"],
      },
    ],
    purpose: "Independent contractor request for sensitive species locations ahead of a proposed development.",
    requestPeriodFrom: "2026-08-01",
    requestPeriodTo: "2027-07-31",
    validFrom: "",
    validTo: "",
    requestor: { firstName: "Phoenix", lastName: "Baker", organisation: "South Australian Museum", email: "phoenix.baker@example.org", phone: "" },
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "Insufficient evidence of institutional affiliation for enhanced-access sensitive species data. Please reapply with a supporting letter from a recognised research body.",
    submittedAt: "2026-08-05",
    updatedAt: "2026-08-12",
    history: [
      { status: "draft", at: "2026-08-05", by: "Phoenix Baker" },
      { status: "submitted", at: "2026-08-05", by: "Phoenix Baker" },
      { status: "under_review", at: "2026-08-08", by: REVIEWING_ADMIN_NAME },
      {
        status: "rejected",
        at: "2026-08-12",
        by: REVIEWING_ADMIN_NAME,
        note: "Insufficient evidence of institutional affiliation for enhanced-access sensitive species data. Please reapply with a supporting letter from a recognised research body.",
      },
    ],
  },
  {
    id: "DLA-2024-00219",
    status: "closed",
    locations: [
      {
        id: "loc-5",
        name: "Kangaroo Island (Flinders Chase National Park)",
        method: "map",
        boundary: boundary("b-5", [-35.95, 136.71], 30),
        level: "level2",
        projectIds: [],
      },
    ],
    purpose: "Post-bushfire recovery tracking, standard-access monitoring data only.",
    requestPeriodFrom: "2025-01-15",
    requestPeriodTo: "2026-01-14",
    validFrom: "2025-01-15",
    validTo: "2026-01-14",
    requestor: { firstName: "Lana", lastName: "Steiner", organisation: "Natural Resources KI", email: "lana.steiner@example.org", phone: "" },
    agreementFile: placeholderAgreementFile("DLA-2024-00219"),
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2025-01-10",
    updatedAt: "2025-01-15",
    history: [
      { status: "draft", at: "2025-01-10", by: "Lana Steiner" },
      { status: "submitted", at: "2025-01-11", by: "Lana Steiner" },
      { status: "under_review", at: "2025-01-13", by: REVIEWING_ADMIN_NAME },
      { status: "active", at: "2025-01-15", by: REVIEWING_ADMIN_NAME },
      { status: "closed", at: "2026-01-14", by: "System", note: "Closed automatically - the agreement's end date passed." },
    ],
  },
  {
    id: "DLA-2026-00340",
    status: "cancelled",
    locations: [
      {
        id: "loc-6",
        name: "Mount Remarkable National Park",
        method: "map",
        boundary: boundary("b-6", [-32.8, 138.14], 20),
        level: "level2",
        projectIds: [],
      },
    ],
    purpose: "Scoping request for a habitat restoration proposal that didn't proceed.",
    requestPeriodFrom: "2026-05-01",
    requestPeriodTo: "2027-04-30",
    validFrom: "",
    validTo: "",
    requestor: { firstName: "Olivia", lastName: "Wyatt", organisation: "South Australian Museum", email: "olivia.wyatt@sa.gov.au", phone: "" },
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-05-02",
    updatedAt: "2026-05-14",
    history: [
      { status: "draft", at: "2026-05-02", by: "Olivia Wyatt" },
      { status: "submitted", at: "2026-05-02", by: "Olivia Wyatt" },
      { status: "under_review", at: "2026-05-06", by: REVIEWING_ADMIN_NAME },
      { status: "cancelled", at: "2026-05-14", by: "Olivia Wyatt" },
    ],
  },
  // Draft through Approved: real examples of every stage in the shared DSA/DLA workflow (see
  // agreement-status.ts) that DLA didn't have seed coverage for before - Draft and Submitted (as
  // its own distinct stage from Under Review) are both genuinely new capabilities for DLA.
  {
    id: "DLA-2026-00520",
    status: "draft",
    locations: [],
    purpose: "",
    requestPeriodFrom: "",
    requestPeriodTo: "",
    validFrom: "",
    validTo: "",
    requestor: { firstName: "Phoenix", lastName: "Baker", organisation: "South Australian Museum", email: "phoenix.baker@example.org", phone: "" },
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-09-19",
    updatedAt: "2026-09-19",
    history: [{ status: "draft", at: "2026-09-19", by: "Phoenix Baker" }],
  },
  {
    id: "DLA-2026-00515",
    status: "submitted",
    locations: [
      {
        id: "loc-7",
        name: "Belair National Park",
        method: "list",
        boundary: boundary("b-7", [-35.02, 138.65], 8),
        level: "level2",
        projectIds: [],
      },
    ],
    purpose: "Standard-access monitoring data to support a joint revegetation survey.",
    requestPeriodFrom: "2026-11-01",
    requestPeriodTo: "2027-10-31",
    validFrom: "",
    validTo: "",
    requestor: { firstName: "Maya", lastName: "Dewitt", organisation: "BirdLife Australia", email: "maya.dewitt@example.org", phone: "03 9347 0757" },
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-09-21",
    updatedAt: "2026-09-21",
    history: [
      { status: "draft", at: "2026-09-21", by: "Maya Dewitt" },
      { status: "submitted", at: "2026-09-21", by: "Maya Dewitt" },
    ],
  },
  {
    id: "DLA-2026-00498",
    status: "on_hold",
    locations: [
      {
        id: "loc-8",
        name: "Flinders Ranges National Park",
        method: "map",
        boundary: boundary("b-8", [-31.49, 138.6], 40),
        level: "level3",
        projectIds: ["flinders"],
      },
    ],
    purpose: "Enhanced-access sensitive species data for a proposed grazing management plan.",
    requestPeriodFrom: "2026-10-15",
    requestPeriodTo: "2027-10-14",
    validFrom: "",
    validTo: "",
    requestor: { firstName: "Lana", lastName: "Steiner", organisation: "Natural Resources KI", email: "lana.steiner@example.org", phone: "08 8553 4444" },
    agreementFile: null,
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-09-11",
    updatedAt: "2026-09-19",
    history: [
      { status: "draft", at: "2026-09-11", by: "Lana Steiner" },
      { status: "submitted", at: "2026-09-11", by: "Lana Steiner" },
      { status: "under_review", at: "2026-09-15", by: REVIEWING_ADMIN_NAME },
      {
        status: "on_hold",
        at: "2026-09-19",
        by: REVIEWING_ADMIN_NAME,
        note: "Waiting on confirmation of the grazing management plan's own project boundaries before the review can continue.",
      },
    ],
  },
  {
    id: "DLA-2026-00510",
    status: "approved",
    locations: [
      {
        id: "loc-9",
        name: "Naracoorte Caves National Park",
        method: "coordinates",
        boundary: boundary("b-9", [-36.98, 140.8], 12),
        level: "level2",
        projectIds: [],
      },
    ],
    purpose: "Standard-access cave fauna monitoring data ahead of the next survey season.",
    requestPeriodFrom: "2026-12-01",
    requestPeriodTo: "2028-11-30",
    validFrom: "2026-12-01",
    validTo: "2028-11-30",
    requestor: { firstName: "Olivia", lastName: "Wyatt", organisation: "South Australian Museum", email: "olivia.wyatt@sa.gov.au", phone: "" },
    agreementFile: placeholderAgreementFile("DLA-2026-00510"),
    isCustom: false,
    customNote: "",
    rejectionReason: "",
    submittedAt: "2026-09-05",
    updatedAt: "2026-09-23",
    history: [
      { status: "draft", at: "2026-09-05", by: "Olivia Wyatt" },
      { status: "submitted", at: "2026-09-05", by: "Olivia Wyatt" },
      { status: "under_review", at: "2026-09-10", by: REVIEWING_ADMIN_NAME },
      { status: "approved", at: "2026-09-23", by: REVIEWING_ADMIN_NAME },
    ],
  },
];

// The seed above is the requests as they were saved before 7 Dec 2026, read into the current shape by the same function the store's migration uses. Two requests were made
// on someone else's behalf, so they name a key contact (placeholder people, example.org addresses); two had no critical start date.
const seedChanges: Record<string, Partial<Dla>> = {
  "DLA-2026-00515": { proposedStart: "" },
  "DLA-2026-00487": { proposedStart: "" },
  "DLA-2026-00502": { keyContact: { isRequestor: false, name: "Lana Steiner", email: "lana.steiner@example.org" } },
  "DLA-2026-00498": { keyContact: { isRequestor: false, name: "Olivia Wyatt", email: "olivia.wyatt@example.org" } },
};

export const seedDlas: Dla[] = legacySeedDlas.map((d) => ({ ...dlaFromLegacy(d), ...seedChanges[d.id] }));

/** Every id /pages/dla/[id] is pre-rendered for in the static GitHub Pages build: the seeds, plus
 *  the next `count` ids `nextDlaId` would hand out this year and next. New DLAs live in memory only
 *  (a reload resets to the seeds), so a session never gets far past the seed numbers - without
 *  these, opening a just-created DLA would 404 on a static host. */
export function staticDlaIds(count = 50): string[] {
  const highest = seedDlas.reduce((max, item) => Math.max(max, Number(item.id.split("-")[2]) || 0), 0);
  const year = new Date().getFullYear();
  const upcoming = [year, year + 1].flatMap((y) =>
    Array.from({ length: count }, (_, i) => `DLA-${y}-${String(highest + 1 + i).padStart(5, "0")}`),
  );
  return [...new Set([...seedDlas.map((item) => item.id), ...upcoming])];
}
