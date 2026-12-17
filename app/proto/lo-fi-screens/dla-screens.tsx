import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { dlaStatusMeta, formatShortDate, keyContactOf, requestorName, seedDlas, type Dla, type DlaStatus } from "@/app/pages/_shared/dla/dla-data";
import { sampleDla } from "@/app/pages/_shared/dla/dla-sample";
import { DLA_SECTION_LABEL } from "@/lib/registered-user-nav";
import { Area, Btn, Field, Footer, Frame, Hero, Link, Notice, PageCard, Pair, Pill, Radio, Row, Table, Tabs } from "./lofi";

// LAB, not product (CONTRACTS 5.4). The Restricted data access request (DLA), every screen, in the low fidelity style (see lofi.tsx), for the BRD: the list (mine, nothing matching, and a reviewer's all), the two-step request form
// (empty, refused, filled, choosing the key contact, Review, and editing a live request), the discard prompt, the record page in each of its nine statuses, the Agreement and Audit Log tabs, the "..." menu with its two confirms, and the reviewer's side.
//
// Where the words come from. The data (ids, organisations, people, purposes, dates, the rejection and on-hold notes, the status moves) is read from the app's own seeds (`seedDlas`, `dla-data.ts`), the status labels from
// `dlaStatusMeta`, the section's name from `DLA_SECTION_LABEL`, and the form's sample answers from `sampleDla` (`dla-sample.ts`, whose contact number is one reserved for fiction). The sentences are written out from
// `app/pages/_shared/dla/dla-form.tsx`, `dla-list.tsx`, `dla-detail.tsx`, `app/pages/dla/new/page.tsx` and `agreement-modals.tsx`; a change to one there is to be made here. Two things are drawn differently on purpose: a status is a
// word in an outlined pill (no colour), and the form's column 2 is the stepper at the left of the card (as in the other frames), without its "n of 2 sections complete" line.
//
// What was seen live and what was drawn from the code. The list, the form's first step and the requester's record pages were checked against the running app. The reviewer's screens (All requests with its banner, Start review,
// Approve and Reject, Put on hold, Resume review) cannot be viewed in this edition, which is fixed to the registered user, so they are drawn from the code and say "(reviewer)" in their title. The people are the build's
// placeholders (CONTRACTS 0.3): the seeds' own addresses are replaced with example.com ones, and a phone number is shown only where it is fiction or the seed has none ("Not provided").

const seed = (id: string): Dla => {
  const d = seedDlas.find((s) => s.id === id);
  if (!d) throw new Error(`No seed ${id}`);
  return d;
};
const label = (s: DlaStatus) => dlaStatusMeta[s].label;
const email = (name: string) => name.toLowerCase().replace(/\s+/g, ".") + "@example.com";
const FICTION_PHONE = sampleDla().draft.requestor.phone;

const D = {
  draft: seed("DLA-2026-00520"),
  submitted: seed("DLA-2026-00515"),
  review: seed("DLA-2026-00502"),
  hold: seed("DLA-2026-00498"),
  approved: seed("DLA-2026-00510"),
  active: seed("DLA-2025-01348"),
  rejected: seed("DLA-2026-00487"),
  cancelled: seed("DLA-2026-00340"),
};
// The seeds hold no Closed request: this one is the Active one after its end date, which is what the app derives (`effectiveStatus`).
const CLOSED: Dla = { ...D.active, id: "DLA-2025-00912", status: "closed", validFrom: "2025-01-26", validTo: "2026-01-25", submittedAt: "2025-01-20", updatedAt: "2026-01-26" };

const notProvided = "Not provided";
const period = (d: Dla) => (d.validFrom && d.validTo ? `${formatShortDate(d.validFrom)} to ${formatShortDate(d.validTo)}` : d.proposedStart ? `From ${formatShortDate(d.proposedStart)} (proposed)` : "Not set");

const Menu = () => <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 bg-primary text-sm font-medium text-gray-950">...</span>;

/** The dimmed layer of a modal, drawn over the page it opens on. */
function Overlay({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-950/40">{children}</div>;
}
function Modal({ title, description, children, buttons }: { title: string; description?: string; children?: ReactNode; buttons: ReactNode }) {
  return (
    <div className="flex w-[440px] flex-col gap-5 rounded-xl border border-gray-300 bg-primary p-6">
      <div className="flex flex-col gap-1">
        <p className="m-0 text-lg font-semibold text-gray-950">{title}</p>
        {description && <p className="m-0 text-sm text-gray-600">{description}</p>}
      </div>
      {children}
      <div className="flex justify-end gap-3">{buttons}</div>
    </div>
  );
}

/** The record's "..." menu, opened, under its button at the right of the card. */
function OpenMenu({ items }: { items: { label: string; danger?: boolean }[] }) {
  return (
    <div className="absolute top-[146px] right-12 z-10 flex w-[200px] flex-col rounded-lg border border-gray-300 bg-primary py-1">
      {items.map((it) => (
        <p key={it.label} className={"m-0 px-4 py-2 text-sm text-gray-950 " + (it.danger ? "border-t border-gray-300" : "")}>
          {it.label}
        </p>
      ))}
    </div>
  );
}

// ---------- The list ----------

function ListPage({ subtitle = "Requests you submitted, across every status.", rows, count, banner, empty }: { subtitle?: string; rows: Dla[]; count: number; banner?: ReactNode; empty?: boolean }) {
  return (
    <div className="flex flex-col gap-5 rounded-xl bg-primary p-6" style={{ minHeight: 640 }}>
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-1">
          <p className="m-0 flex items-center gap-3 text-2xl font-semibold text-gray-950">
            {DLA_SECTION_LABEL}
            <Pill>{count}</Pill>
          </p>
          <p className="m-0 text-sm text-gray-600">{subtitle}</p>
        </div>
        <Btn kind="primary">New request</Btn>
      </div>
      {banner}
      <div className="flex gap-3">
        <div className="w-[384px]">
          <Field placeholder="Search ID, organisation or requestor" icon="search" wide />
        </div>
        <Btn>Filter</Btn>
      </div>
      {empty ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-gray-300 py-16 text-center">
          <p className="m-0 text-base font-semibold text-gray-950">No requests match</p>
          <p className="m-0 text-sm text-gray-600">Try a different search, or remove a filter.</p>
          <Btn>Show all requests</Btn>
        </div>
      ) : (
        <Table
          heads={["Request", "Organisation", "Status", "Proposed start", "Updated"]}
          widths={["20%", "30%", "18%", "16%", "16%"]}
          rows={rows.map((d) => [
            d.id,
            <span key="o" className="flex flex-col">
              <span className="text-gray-950">{d.requestor.organisation || notProvided}</span>
              <span className="text-xs text-gray-600">{requestorName(d.requestor)}</span>
            </span>,
            <Pill key="s">{label(d.status)}</Pill>,
            d.proposedStart ? formatShortDate(d.proposedStart) : notProvided,
            formatShortDate(d.updatedAt),
          ])}
        />
      )}
    </div>
  );
}

// The two requests the live "My requests" list shows for the registered user (Olivia Wyatt): the Approved one reads as Active there because its start date has arrived (`effectiveStatus`), as it does live.
const MINE: Dla[] = [{ ...D.approved, status: "active" }, D.cancelled];
const ALL: Dla[] = [D.review, D.submitted, D.hold, { ...D.approved, status: "active" }, D.active, D.rejected, D.cancelled];

// ---------- The form ----------

const STEPS = [{ group: "Data access request", items: [{ label: "Request details" }, { label: "Review" }] }];
const PURPOSE_PLACEHOLDER = "Describe how this data supports your research or decision-making. E.g. monitoring biodiversity health, assessing threatened species distribution, etc";
const SAMPLE = sampleDla().draft;
// The people the form's key contact field lists for the sample organisation: the people the app already holds there (the requestors and key contacts on its requests), except the person asking.
// The form reads them with `useKeyContactOptions` (a hook, so not callable here); this is the same rule on the same seeds.
const CONTACTS_AT_SAMPLE_ORG = [
  ...new Map(
    seedDlas
      .filter((d) => d.requestor.organisation === SAMPLE.requestor.organisation)
      .map((d) => requestorName(d.requestor) && { name: requestorName(d.requestor), email: d.requestor.email })
      .filter((c): c is { name: string; email: string } => !!c && c.name !== "Olivia Wyatt")
      .map((c) => [c.name, c] as const),
  ).values(),
].sort((a, b) => a.name.localeCompare(b.name));
// The organisation a new request opens with: the one on the signed-in person's own latest request (the form's `ownOrganisation`, dla-form.tsx), the South Australian Museum for Olivia Wyatt.
const OWN_ORGANISATION = seedDlas
  .filter((d) => requestorName(d.requestor) === "Olivia Wyatt" && d.requestor.organisation)
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0].requestor.organisation;
const ACCOUNT = { first: "Olivia", last: "Wyatt", email: email("Olivia Wyatt"), phone: FICTION_PHONE };

function StepOne({ filled = false, errors = false, someone = false, list = false }: { filled?: boolean; errors?: boolean; someone?: boolean; list?: boolean }) {
  const e = (msg: string) => (errors ? msg : undefined);
  return (
    <>
      <p className="m-0 mb-1 text-xs font-semibold tracking-wide text-gray-500 uppercase">New request - step 1 of 2</p>
      <p className="m-0 mb-6 text-sm text-gray-600">Fields marked * are required to submit; a draft only needs your organisation.</p>
      {errors && (
        <div className="mb-6">
          <Notice kind="warning" title="Details missing">
            Say why you need this access, or that it is for legislative compliance. Choose the key contact.
          </Notice>
        </div>
      )}
      <Row label="Purpose of Data Use" required description="The reason for this access, or whether it is for legislative compliance.">
        <Area label="Describe your intended use" placeholder={PURPOSE_PLACEHOLDER} value={filled ? SAMPLE.purpose : undefined} hint={e("Say why you need this access, or that it is for legislative compliance")} rows={4} />
      </Row>
      <Row label="Agreement Period" description="Tell us if there is a date you need access by.">
        <Field label="Proposed start date" placeholder="DD / MM / YYYY" value={filled ? "16 / 01 / 2027" : undefined} icon="calendar" wide hint="Optional. Access is granted for one year from the agreement start date, which the business confirms on approval." />
      </Row>
      <Row label="Your Information" required description="Taken from your account. Confirm it, or change it for this request.">
        <Pair>
          <Field label="First Name" required value={ACCOUNT.first} />
          <Field label="Last Name" required value={ACCOUNT.last} />
        </Pair>
        <Pair>
          <Field label="Email" required value={ACCOUNT.email} />
          <Field label="Contact No." value={ACCOUNT.phone} />
        </Pair>
        <Field label="Organisation" required placeholder="Search, or type a name" value={OWN_ORGANISATION} icon="search" wide />
        <div className="flex flex-col gap-3">
          <p className="m-0 text-sm font-medium text-gray-700">Key contact *</p>
          <p className="m-0 text-sm text-gray-600">The person at your organisation who agrees to the licence.</p>
          <Radio label="I am the key contact" on={!someone && !list && !errors} />
          <Radio label="Someone else at my organisation" on={someone || list || errors} />
          {(someone || list || errors) && (
            <div className="flex flex-col gap-1">
              <Field label="Key contact" placeholder="Search by name or email" value={list || errors ? undefined : SAMPLE.keyContact.name} icon="search" wide hint={errors ? "Choose the key contact" : list ? undefined : SAMPLE.keyContact.email} />
              {list && (
                <div className="flex flex-col rounded-lg border border-gray-300 bg-primary py-1">
                  {CONTACTS_AT_SAMPLE_ORG.map((c) => (
                    <div key={c.email} className="flex items-baseline justify-between gap-4 px-3 py-2 text-sm">
                      <span className="font-medium text-gray-950">{c.name}</span>
                      <span className="text-gray-600">{c.email}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Row>
    </>
  );
}

function ReviewStep({ edit = false, d }: { edit?: boolean; d: { purpose: string; start: string; name: string; phone: string; org: string; keyContact: string } }) {
  return (
    <>
      <p className="m-0 mb-1 text-xs font-semibold tracking-wide text-gray-500 uppercase">{edit ? "Edit request - step 2 of 2" : "New request - step 2 of 2"}</p>
      <p className="m-0 mb-6 text-sm text-gray-600">{edit ? "Check your changes, then save them. Use Edit on a row to change it." : "Check your answers, then submit your request. Use Edit on a row to change it."}</p>
      {edit && (
        <div className="mb-6">
          <Notice title="Proposed start date locked">Set when this request was submitted and can&apos;t be changed here. <Link>Submit a new request</Link></Notice>
        </div>
      )}
      <div className="flex flex-col rounded-lg border border-gray-300 px-5">
        <p className="m-0 border-b border-gray-300 py-3 text-sm font-semibold text-gray-950">Request details</p>
        {[
          ["Purpose of data use", d.purpose],
          ["Proposed start date", d.start],
          ["Name", d.name],
          ["Email", email(d.name)],
          ["Contact no.", d.phone],
          ["Organisation", d.org],
          ["Key contact", d.keyContact],
        ].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[220px_minmax(0,1fr)_auto] gap-6 border-b border-gray-300 py-3 last:border-b-0">
            <p className="m-0 text-sm text-gray-600">{k}</p>
            <p className="m-0 text-sm text-gray-950">{v}</p>
            {edit && k === "Proposed start date" ? <span /> : <Link>Edit</Link>}
          </div>
        ))}
      </div>
    </>
  );
}

function FormFrame({ current, children, footer, overlay }: { current: number; children: ReactNode; footer: ReactNode; overlay?: ReactNode }) {
  return (
    <div className="relative">
      <PageCard title="Request details" steps={STEPS} current={current} footer={footer}>
        {children}
      </PageCard>
      {overlay && <Overlay>{overlay}</Overlay>}
    </div>
  );
}

// ---------- The record page ----------

type Actions = { primary?: string; secondary?: string[]; menu?: boolean };

function Notices({ d, reviewer }: { d: Dla; reviewer: boolean }) {
  if (d.status === "under_review" && !reviewer) return <Notice kind="warning" title="Under review">This request is being assessed. The requester will be notified once a decision is made.</Notice>;
  if (d.status === "on_hold")
    return (
      <Notice kind="warning" title="On hold">
        {reviewer ? "This review is paused pending information from the requester. Resume once you have what you need." : "This request is on hold pending further information. You'll be notified once the review resumes."}
      </Notice>
    );
  if (d.status === "rejected")
    return (
      <Notice kind="warning" title="Rejected">
        {d.rejectionReason || "No reason was provided."}
      </Notice>
    );
  if (d.status === "cancelled") return <Notice title="Cancelled">This request was cancelled and is no longer active.</Notice>;
  if (d.status === "closed")
    return (
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <Notice title="Closed">{`This agreement closed on ${formatShortDate(d.validTo)}. Renew to continue accessing the restricted data.`}</Notice>
        </div>
        <Btn>Renew licence</Btn>
      </div>
    );
  return null;
}

function Pairs({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="grid grid-cols-2 gap-x-10 gap-y-4">
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-1">
          <p className="m-0 text-sm text-gray-600">{k}</p>
          <p className="m-0 text-sm text-gray-950">{v}</p>
        </div>
      ))}
    </div>
  );
}
const Eyebrow = ({ children }: { children: string }) => <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{children}</p>;

function Overview({ d }: { d: Dla }) {
  const kc = keyContactOf(d);
  const phone = d.id === D.review.id ? FICTION_PHONE : notProvided;
  const name = requestorName(d.requestor);
  return (
    <div className="flex flex-col rounded-lg border border-gray-300">
      <div className="flex flex-col gap-2 border-b border-gray-300 p-6">
        <Eyebrow>Purpose of data use</Eyebrow>
        <p className="m-0 text-sm text-gray-950">{d.purpose || notProvided}</p>
      </div>
      <div className="flex items-baseline justify-between border-b border-gray-300 p-6">
        <span className="text-sm text-gray-600">Proposed start date</span>
        <span className="text-sm font-medium text-gray-950">{d.proposedStart ? formatShortDate(d.proposedStart) : notProvided}</span>
      </div>
      <div className="flex flex-col gap-3 border-b border-gray-300 p-6">
        <Eyebrow>Data requestor</Eyebrow>
        <Pairs
          items={[
            ["Name", name || notProvided],
            ["Organisation", d.requestor.organisation || notProvided],
            ["Email", email(name)],
            ["Phone", phone],
          ]}
        />
      </div>
      <div className="flex flex-col gap-3 p-6">
        <Eyebrow>Key contact</Eyebrow>
        <Pairs
          items={[
            ["Name", kc.isRequestor ? `${kc.name} (the requestor)` : kc.name],
            ["Email", email(kc.name)],
          ]}
        />
      </div>
    </div>
  );
}

function AgreementTab({ d }: { d: Dla }) {
  return (
    <div className="flex flex-col rounded-lg border border-gray-300">
      <div className="flex items-baseline justify-between border-b border-gray-300 p-6">
        <span className="text-sm text-gray-600">Agreement period</span>
        <span className="text-sm font-medium text-gray-950">{d.validFrom && d.validTo ? `${formatShortDate(d.validFrom)} to ${formatShortDate(d.validTo)}` : notProvided}</span>
      </div>
      <div className="flex items-baseline justify-between p-6">
        <span className="text-sm text-gray-600">Signed agreement</span>
        <span className="text-sm font-medium text-gray-950">{d.agreementFile?.name ?? notProvided}</span>
      </div>
    </div>
  );
}

/** The request's Audit Log tab: its ID, the milestones, and one line per status move, newest first (`AuditLog`, `AuditFeed`). */
function AuditTab({ d }: { d: Dla }) {
  const events = [...d.history].reverse();
  const first = d.history[0];
  const last = d.history[d.history.length - 1];
  const activated = d.history.find((h) => h.status === "active");
  return (
    <div className="flex flex-col gap-6">
      <p className="m-0 text-sm text-gray-700">
        DLA ID: <span className="font-medium text-gray-950 tabular-nums">{d.id}</span>
      </p>
      <div className="flex flex-col gap-4 rounded-lg border border-gray-300 p-4">
        <Pairs
          items={[
            ["Created on", formatShortDate(first.at)],
            ["Created by", first.by],
          ]}
        />
        {activated && (
          <Pairs
            items={[
              ["Activated on", formatShortDate(activated.at)],
              ["Activated by", activated.by],
            ]}
          />
        )}
        <Pairs
          items={[
            ["Last modified on", formatShortDate(last.at)],
            ["Last modified by", last.by],
          ]}
        />
      </div>
      <div className="flex flex-col rounded-lg border border-gray-300">
        {events.map((e, i) => (
          <div key={e.status + e.at} className="flex flex-col gap-1 border-b border-gray-300 px-4 py-3 last:border-b-0">
            <div className="flex items-center justify-between gap-4">
              <p className="m-0 flex flex-wrap items-center gap-2 text-sm text-gray-700">
                <span className="font-medium text-gray-950">{e.by}</span>
                {e.status === "draft" ? "created this as" : "moved this to"}
                <Pill>{label(e.status)}</Pill>
                {i === 0 && <Pill strong>Current</Pill>}
              </p>
              <span className="text-sm text-gray-600 tabular-nums">{formatShortDate(e.at)}</span>
            </div>
            {e.note && <p className="m-0 text-sm text-gray-600">{e.note}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function RecordPage({ d, tab = "Overview", actions, reviewer = false, overlay, toast }: { d: Dla; tab?: "Overview" | "Agreement" | "Audit Log"; actions: Actions; reviewer?: boolean; overlay?: ReactNode; toast?: ReactNode }) {
  const showAgreement = d.status === "approved" || d.status === "active" || d.status === "closed";
  const kc = keyContactOf(d);
  const hasNotice = ["on_hold", "rejected", "cancelled", "closed"].includes(d.status) || (d.status === "under_review" && !reviewer);
  return (
    <div className={"relative flex flex-col gap-5 rounded-xl bg-primary p-6 " + (toast ? "pb-32" : "")} style={{ minHeight: 680 }}>
      <p className="m-0 text-sm text-gray-600">Back to requests</p>
      <Hero
        eyebrow={DLA_SECTION_LABEL}
        title={d.id}
        facts={[
          { label: "Organisation", value: d.requestor.organisation || notProvided },
          { label: "Key contact", value: kc.name || notProvided },
          { label: "Agreement Period", value: period(d) },
          { label: "Status", value: <Pill strong>{label(d.status)}</Pill> },
        ]}
        actions={
          <>
            {actions.secondary?.map((a) => (
              <Btn key={a}>{a}</Btn>
            ))}
            {actions.primary && <Btn kind="primary">{actions.primary}</Btn>}
            {actions.menu && <Menu />}
          </>
        }
      />
      {hasNotice && <Notices d={d} reviewer={reviewer} />}
      <Tabs items={showAgreement ? ["Overview", "Agreement", "Audit Log"] : ["Overview", "Audit Log"]} active={tab} />
      {tab === "Overview" ? <Overview d={d} /> : tab === "Agreement" ? <AgreementTab d={d} /> : <AuditTab d={d} />}
      {toast}
      {overlay}
    </div>
  );
}

const toast = (title: string, line: string) => (
  <div className="absolute right-6 bottom-6 flex w-[340px] flex-col gap-1 rounded-lg border border-gray-950 bg-primary p-4">
    <p className="m-0 text-sm font-semibold text-gray-950">{title}</p>
    <p className="m-0 text-sm text-gray-700">{line}</p>
  </div>
);

const M = (s: string) => `${s} (reviewer)`;

export function DlaScreens({ start }: { start: number }): ReactNode {
  let n = start;
  const show = (id: string, title: string, note: string, children: ReactNode) => (
    <Frame key={id} id={id} number={n++} title={title} note={note} active={DLA_SECTION_LABEL}>
      {children}
    </Frame>
  );
  const review = D.review;
  const reviewKc = keyContactOf(review);
  const awaiting = ALL.filter((d) => d.status === "submitted" || d.status === "under_review").length;

  return (
    <>
      {/* ---------- The list ---------- */}
      {show("dla-list-my", "DLA list: My requests", "Every request the person submitted, across every status", <ListPage rows={MINE} count={MINE.length} />)}
      {show("dla-list-empty", "DLA list: Nothing matches", "A search or filter that finds no request", <ListPage rows={[]} count={0} empty />)}
      {show(
        "dla-list-all",
        M("DLA list: All requests"),
        "The reviewer sees every request, and a banner for what awaits a decision",
        <ListPage
          subtitle="Every request, across every status."
          rows={ALL}
          count={ALL.length}
          banner={
            <Notice kind="warning" title="Requests awaiting review">
              {`${awaiting} requests awaiting your decision. `}
              <Link>Review requests</Link>
            </Notice>
          }
        />,
      )}

      {/* ---------- The request form ---------- */}
      {show(
        "dla-form-empty",
        "New request: Request details",
        "Step 1 of 2, with the person's own details taken from their account",
        <FormFrame current={1} footer={<Footer back={false} />}>
          <StepOne />
        </FormFrame>,
      )}
      {show(
        "dla-form-errors",
        "New request: Details missing",
        "Continue is refused until the mandatory answers are given; the organisation is already chosen",
        <FormFrame current={1} footer={<Footer back={false} />}>
          <StepOne errors />
        </FormFrame>,
      )}
      {show(
        "dla-form-filled",
        "New request: Someone else is the key contact",
        "Chosen from the people at the organisation; their email shows under the field",
        <FormFrame current={1} footer={<Footer back={false} />}>
          <StepOne filled someone />
        </FormFrame>,
      )}
      {show(
        "dla-form-contact",
        "New request: Choosing the key contact",
        "One field lists the people already registered at the chosen organisation, each with their email",
        <FormFrame current={1} footer={<Footer back={false} />}>
          <StepOne filled list />
        </FormFrame>,
      )}
      {show(
        "dla-form-review",
        "New request: Review",
        "Step 2 of 2, every answer with Edit, and Submit",
        <FormFrame current={2} footer={<Footer primary="Submit" />}>
          <ReviewStep d={{ purpose: SAMPLE.purpose, start: "16 Jan 2027", name: "Olivia Wyatt", phone: ACCOUNT.phone, org: SAMPLE.requestor.organisation, keyContact: `${SAMPLE.keyContact.name} (${SAMPLE.keyContact.email})` }} />
        </FormFrame>,
      )}
      {show(
        "dla-form-edit",
        "Edit request: Review",
        "A live request: the proposed start is locked, there is no Save draft, and the last button is Save changes",
        <FormFrame current={2} footer={<Footer primary="Save changes" draft={false} />}>
          <ReviewStep edit d={{ purpose: review.purpose, start: formatShortDate(review.proposedStart), name: requestorName(review.requestor), phone: FICTION_PHONE, org: review.requestor.organisation, keyContact: `${reviewKc.name} (${email(reviewKc.name)})` }} />
        </FormFrame>,
      )}
      {show(
        "dla-form-discard",
        "New request: Discard your request?",
        "Closing the form with unsaved changes asks first",
        <FormFrame
          current={1}
          footer={<Footer back={false} />}
          overlay={
            <Modal
              title="Discard your request?"
              description="You have unsaved changes to this request. Save a draft to keep them, or discard them."
              buttons={
                <>
                  <Btn>Discard changes</Btn>
                  <Btn>Keep editing</Btn>
                  <Btn kind="primary">Save draft</Btn>
                </>
              }
            />
          }
        >
          <StepOne filled />
        </FormFrame>,
      )}

      {/* ---------- The record, in each status (the requester) ---------- */}
      {show("dla-draft", "DLA record: Draft", "Saved, not yet sent. The requester can edit it, or delete it from the menu", <RecordPage d={D.draft} actions={{ primary: "Edit draft", menu: true }} toast={toast("Draft saved", D.draft.id)} />)}
      {show("dla-submitted", "DLA record: Submitted", "Sent and waiting for the business to start the review", <RecordPage d={D.submitted} actions={{ secondary: ["Edit request"], menu: true }} toast={toast("Request submitted", D.submitted.id)} />)}
      {show("dla-under-review", "DLA record: Under review", "Being assessed; the requester can still edit it", <RecordPage d={D.review} actions={{ secondary: ["Edit request"], menu: true }} />)}
      {show("dla-on-hold", "DLA record: On hold", "Paused for more information; the reviewer's note is on the Audit Log", <RecordPage d={D.hold} actions={{ secondary: ["Edit request"], menu: true }} />)}
      {show(
        "dla-approved",
        "DLA record: Approved",
        "Approved, and active from the agreement's start date",
        <RecordPage d={{ ...D.approved, proposedStart: "2027-01-05", validFrom: "2027-01-05", validTo: "2028-01-04" }} actions={{ secondary: ["Download PDF"], menu: true }} />,
      )}
      {show("dla-active", "DLA record: Active", "The agreement is running", <RecordPage d={D.active} actions={{ secondary: ["Download PDF"], menu: true }} />)}
      {show("dla-agreement", "DLA record: Agreement tab", "The agreement's period and the signed agreement, from Approved on", <RecordPage d={D.active} tab="Agreement" actions={{ secondary: ["Download PDF"], menu: true }} />)}
      {show("dla-rejected", "DLA record: Rejected", "The reason the business gave is shown above the tabs", <RecordPage d={D.rejected} actions={{}} />)}
      {show("dla-closed", "DLA record: Closed", "The agreement has ended. Renew licence starts a new request from it", <RecordPage d={CLOSED} actions={{ secondary: ["Download PDF"] }} />)}
      {show("dla-cancelled", "DLA record: Cancelled", "No longer active, and nothing left to do", <RecordPage d={D.cancelled} actions={{}} />)}
      {show("dla-audit", "DLA record: Audit Log", "Every status move, newest first, with who made it and its note", <RecordPage d={D.hold} tab="Audit Log" actions={{ secondary: ["Edit request"], menu: true }} />)}

      {/* ---------- The "..." menu and its two confirms ---------- */}
      {show(
        "dla-menu",
        "DLA record: The menu",
        "Cancel request is last, below a line, for anything not yet closed, rejected or cancelled",
        <RecordPage d={D.submitted} actions={{ secondary: ["Edit request"], menu: true }} overlay={<OpenMenu items={[{ label: "Cancel request", danger: true }]} />} />,
      )}
      {show(
        "dla-cancel-confirm",
        "DLA record: Cancel request?",
        "The request moves to Cancelled",
        <RecordPage
          d={D.submitted}
          actions={{ secondary: ["Edit request"], menu: true }}
          overlay={
            <Overlay>
              <Modal
                title={`Cancel ${D.submitted.id}?`}
                description="This request or agreement moves to Cancelled and can't be reversed here."
                buttons={
                  <>
                    <Btn>Cancel</Btn>
                    <Btn kind="primary">Cancel request</Btn>
                  </>
                }
              />
            </Overlay>
          }
        />,
      )}
      {show(
        "dla-delete-confirm",
        "DLA record: Delete draft?",
        "A draft is removed, not cancelled",
        <RecordPage
          d={D.draft}
          actions={{ primary: "Edit draft", menu: true }}
          overlay={
            <Overlay>
              <Modal
                title={`Delete draft ${D.draft.id}?`}
                description="The draft is removed and can't be recovered."
                buttons={
                  <>
                    <Btn>Cancel</Btn>
                    <Btn kind="primary">Delete draft</Btn>
                  </>
                }
              />
            </Overlay>
          }
        />,
      )}

      {/* ---------- The reviewer ---------- */}
      {show("dla-r-submitted", M("DLA record: Submitted"), "Start review is the next step; Edit request moves into the menu", <RecordPage d={D.submitted} reviewer actions={{ primary: "Start review", menu: true }} />)}
      {show(
        "dla-r-under-review",
        M("DLA record: Under review"),
        "Approve is the next step, Reject beside it, Put on hold in the menu",
        <RecordPage d={D.review} reviewer actions={{ primary: "Approve", secondary: ["Reject"], menu: true }} overlay={<OpenMenu items={[{ label: "Put on hold" }, { label: "Edit request" }, { label: "Cancel request", danger: true }]} />} />,
      )}
      {show(
        "dla-r-approve",
        M("DLA record: Approve request"),
        "The start date, the signed agreement, and whether it is a custom DLA",
        <RecordPage
          d={D.review}
          reviewer
          actions={{ primary: "Approve", secondary: ["Reject"], menu: true }}
          overlay={
            <Overlay>
              <Modal
                title="Approve request"
                description={`This request moves to Approved and becomes Active on ${formatShortDate(D.review.proposedStart)}.`}
                buttons={
                  <>
                    <Btn>Cancel</Btn>
                    <Btn kind="primary">Upload and Approve</Btn>
                  </>
                }
              >
                <Field label="Agreement start date" value="01 / 10 / 2026" icon="calendar" wide hint="The agreement runs for one year, to 30 Sep 2027." />
                <Field label="Attach signed agreement" placeholder="Browse" wide hint="PDF, PNG, JPG (max. 2mb)" />
                <div className="flex flex-col gap-1">
                  <p className="m-0 text-sm font-medium text-gray-950">Custom DLA</p>
                  <p className="m-0 text-sm text-gray-600">This is a custom DLA…</p>
                </div>
              </Modal>
            </Overlay>
          }
        />,
      )}
      {show(
        "dla-r-reject",
        M("DLA record: Reject request"),
        "A reason is required, and it is shown to the requester",
        <RecordPage
          d={D.review}
          reviewer
          actions={{ primary: "Approve", secondary: ["Reject"], menu: true }}
          overlay={
            <Overlay>
              <Modal
                title="Reject Request"
                description={`Provide a reason for rejecting ${D.review.id}`}
                buttons={
                  <>
                    <Btn>Cancel</Btn>
                    <Btn kind="primary">Confirm Rejection</Btn>
                  </>
                }
              >
                <Area label="Rejection Reason" required placeholder="Enter a description…" hint="A reason is required." rows={3} />
              </Modal>
            </Overlay>
          }
        />,
      )}
      {show("dla-r-on-hold", M("DLA record: On hold"), "Resume review is the next step", <RecordPage d={D.hold} reviewer actions={{ primary: "Resume review", menu: true }} />)}
    </>
  );
}

/** Every frame of this set, in order, for the page's index (read from the frames themselves, so the index cannot drift from them). */
export function dlaFrames(): { group: string; id: string; title: string }[] {
  const root = DlaScreens({ start: 0 }) as ReactElement<{ children: ReactNode }>;
  return Children.toArray(root.props.children)
    .filter(isValidElement)
    .map((el) => {
      const p = (el as ReactElement<{ id: string; title: string }>).props;
      return { group: "Restricted data access request (DLA)", id: p.id, title: p.title };
    });
}
