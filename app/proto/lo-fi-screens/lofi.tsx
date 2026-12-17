import type { ReactNode } from "react";
import { DLA_SECTION_LABEL } from "@/lib/registered-user-nav";

// LAB, not product (CONTRACTS 5.4): the low fidelity drawing the business uses in its BRD (the designer, 3 Dec 2026: "get me the entire project flow in the same style as this low fidelity ... the intention is to pass on
// screenshots to the business team to add to the BRD"). The style is the Figma wireframe's (Biodata Wireframe Presentation, node 55:27498): black and white with greys, a text-only "BioData SA" header, a plain list for the
// nav, a card with the page's title, a stepper with numbered circles, a label on the left and the field on the right, black primary buttons, outlined secondary ones. No brand colour, no icons beyond a chevron and a
// calendar, so a screenshot reads as structure and wording, not as the finished design.
//
// These are Scaffold (CONTRACTS 1.5): they draw the DEW screens in another style for a document, and are never product. They take no state, so a screenshot is the same every time.

/** The frame's width. The Figma frame is 1728 wide; 1440 keeps the same proportions and is what the product is drawn at. */
export const FRAME_WIDTH = 1440;

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Chevron = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" {...stroke}>
    <path d="M4 6l4 4 4-4" />
  </svg>
);
const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" {...stroke}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.5 10.5L14 14" />
  </svg>
);
const CalendarIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" {...stroke}>
    <rect x="2" y="3" width="12" height="11" rx="1.5" />
    <path d="M2 7h12M5 1.5v3M11 1.5v3" />
  </svg>
);
const Tick = () => (
  <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden="true" {...stroke} strokeWidth={2.5}>
    <path d="M3 8.5l3.5 3.5L13 5" />
  </svg>
);

const NAV = ["Home", "Projects", "Explore", DLA_SECTION_LABEL, "Nominate Sensitive Species", "Template Finder", "Reports"];

/** One screen of the flow: a numbered caption above, then the page. `id` is the anchor the index links to. */
export function Frame({ id, number, title, note, active = "Projects", children }: { id: string; number: number; title: string; note?: string; active?: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-3" style={{ width: FRAME_WIDTH }}>
      <div className="flex items-baseline gap-3">
        <span className="text-sm font-semibold text-gray-950">{String(number).padStart(2, "0")}</span>
        <h2 className="m-0 text-sm font-semibold text-gray-950">{title}</h2>
        {note && <span className="text-sm text-gray-600">{note}</span>}
      </div>
      <div data-lofi-frame={id} className="flex flex-col overflow-hidden border border-gray-300 bg-primary">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-300 px-8">
          <span className="text-xl font-semibold text-gray-950">BioData SA</span>
          <span className="flex items-center gap-3">
            <span className="size-10 rounded-full border border-gray-300" />
            <span className="size-10 rounded-full bg-gray-300" />
          </span>
        </header>
        <div className="flex gap-6 bg-gray-50 p-6">
          <nav className="flex h-max w-[220px] shrink-0 flex-col rounded-xl bg-primary p-4">
            <ul className="m-0 flex list-none flex-col p-0">
              {NAV.map((label) => (
                <li key={label} className={"border-b border-gray-200 py-2 text-sm last:border-b-0 " + (label === active ? "-mx-1 rounded-md bg-gray-100 px-2 font-medium text-gray-950" : "text-gray-700")}>
                  {label}
                </li>
              ))}
            </ul>
            <span className="mt-16 rounded-md border border-gray-300 py-2 text-center text-sm text-gray-950">Logout</span>
          </nav>
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** The page's card: its title, then a stepper on the left and the form on the right. */
export function PageCard({ title, steps, current, children, footer }: { title: string; steps: { group?: string; items: { label: string; description?: string }[] }[]; current: number; children: ReactNode; footer?: ReactNode }) {
  // The number of each step, counted across the groups (worked out first, so nothing is reassigned while drawing).
  const firsts = steps.map((_, gi) => steps.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0));
  return (
    <div className="flex flex-col gap-6 rounded-xl bg-primary p-6">
      <h1 className="m-0 text-2xl font-semibold text-gray-950">{title}</h1>
      <div className="flex gap-6">
        <aside className="flex h-max w-[300px] shrink-0 flex-col gap-5 rounded-xl bg-gray-50 p-5">
          {steps.map((g, gi) => (
            <div key={g.group ?? gi} className="flex flex-col gap-4">
              {g.group && <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{g.group}</p>}
              {g.items.map((it, ii) => {
                const n = firsts[gi] + ii + 1;
                const on = n === current;
                return (
                  <div key={it.label} className="flex gap-3">
                    <span className={"flex size-6 shrink-0 items-center justify-center rounded-full border text-xs " + (on ? "border-gray-950 bg-gray-950 font-medium text-white" : "border-gray-300 text-gray-600")}>{n}</span>
                    <div className="flex flex-col gap-0.5">
                      <p className={"m-0 text-sm " + (on ? "font-semibold text-gray-950" : "text-gray-700")}>{it.label}</p>
                      {it.description && <p className="m-0 text-xs text-gray-600">{it.description}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-col">{children}</div>
          {footer && <div className="mt-6 flex items-center justify-between border-t border-gray-300 pt-4">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/** A section's heading (its eyebrow, title and the line under it). */
export function SectionHead({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-1">
      {eyebrow && <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{eyebrow}</p>}
      <h3 className="m-0 text-lg font-semibold text-gray-950">{title}</h3>
      {description && <p className="m-0 text-sm text-gray-600">{description}</p>}
    </div>
  );
}

/** A form row: the label (and what it is for) on the left, the fields on the right, a line between rows. */
export function Row({ label, required, description, children }: { label: string; required?: boolean; description?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-10 border-b border-gray-300 py-6 first:pt-0 last:border-b-0">
      <div className="flex flex-col gap-1">
        <p className="m-0 text-sm font-semibold text-gray-950">
          {label}
          {required && " *"}
        </p>
        {description && <p className="m-0 text-sm text-gray-600">{description}</p>}
      </div>
      <div className="flex max-w-[620px] flex-col gap-4">{children}</div>
    </div>
  );
}

/** A box for fields that belong together (a data owner, an officer, a list of fields under a choice). */
export function Group({ children, tint = false }: { children: ReactNode; tint?: boolean }) {
  return <div className={"flex flex-col gap-4 rounded-lg border border-gray-300 p-4 " + (tint ? "bg-gray-50" : "bg-primary")}>{children}</div>;
}

/** The fields that belong to a choice, under it on a line (CONTRACTS 2.19). */
export function Nested({ children }: { children: ReactNode }) {
  return <div className="ml-2 flex flex-col gap-4 border-l-2 border-gray-300 pl-8">{children}</div>;
}

export function Field({ label, required, hint, placeholder, value, icon, wide = false }: { label?: string; required?: boolean; hint?: string; placeholder?: string; value?: string; icon?: "search" | "calendar" | "chevron"; wide?: boolean }) {
  return (
    <div className={"flex flex-col gap-1.5 " + (wide ? "w-full" : "min-w-0 flex-1")}>
      {label && (
        <p className="m-0 text-sm font-medium text-gray-700">
          {label}
          {required && " *"}
        </p>
      )}
      <div className="flex h-10 items-center justify-between gap-2 rounded-lg border border-gray-300 bg-primary px-3 text-sm">
        <span className={value ? "text-gray-950" : "text-gray-400"}>{value || placeholder}</span>
        {icon && <span className="text-gray-500">{icon === "search" ? <SearchIcon /> : icon === "calendar" ? <CalendarIcon /> : <Chevron />}</span>}
      </div>
      {hint && <p className="m-0 text-sm text-gray-600">{hint}</p>}
    </div>
  );
}

export function Area({ label, required, hint, placeholder, value, rows = 3 }: { label?: string; required?: boolean; hint?: string; placeholder?: string; value?: string; rows?: number }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <p className="m-0 text-sm font-medium text-gray-700">
          {label}
          {required && " *"}
        </p>
      )}
      <div className="rounded-lg border border-gray-300 bg-primary px-3 py-2 text-sm" style={{ minHeight: rows * 24 + 16 }}>
        <span className={value ? "text-gray-950" : "text-gray-400"}>{value || placeholder}</span>
      </div>
      {hint && <p className="m-0 text-sm text-gray-600">{hint}</p>}
    </div>
  );
}

export function Pair({ children }: { children: ReactNode }) {
  return <div className="flex gap-4">{children}</div>;
}

export function Radio({ label, hint, on = false, badge, children }: { label: string; hint?: ReactNode; on?: boolean; badge?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <span className={"mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border " + (on ? "border-gray-950" : "border-gray-400")}>{on && <span className="size-2 rounded-full bg-gray-950" />}</span>
        <div className="flex flex-col gap-1">
          <p className="m-0 flex items-center gap-2 text-sm font-medium text-gray-950">
            {label}
            {badge && <span className="rounded-full border border-gray-400 px-2 py-0.5 text-xs font-medium text-gray-700 uppercase">{badge}</span>}
          </p>
          {hint && <p className="m-0 text-sm text-gray-600">{hint}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function Check({ label, hint, on = false, children }: { label: string; hint?: string; on?: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <span className={"mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none " + (on ? "border-gray-950 bg-gray-950 text-white" : "border-gray-400")}>{on && <Tick />}</span>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-sm font-medium text-gray-950">{label}</p>
          {hint && <p className="m-0 text-sm text-gray-600">{hint}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** A link (underlined). It goes nowhere in a drawing; it is marked so a screenshot says where a link is. */
export function Link({ children }: { children: ReactNode }) {
  return <span className="font-medium text-gray-950 underline underline-offset-2">{children}</span>;
}

export type ButtonKind = "primary" | "secondary" | "text";
export function Btn({ kind = "secondary", children }: { kind?: ButtonKind; children: ReactNode }) {
  const cls =
    kind === "primary" ? "bg-gray-950 text-white border border-gray-950" : kind === "secondary" ? "border border-gray-300 bg-primary text-gray-950" : "text-gray-950 underline underline-offset-2";
  return <span className={"inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium " + cls}>{children}</span>;
}

/** The footer of a form: where the task ends. Back on the left (not on the first section, where there is nothing to go back to), Save draft, then the primary action. */
export function Footer({ back = true, primary = "Continue", draft = true }: { back?: boolean; primary?: string; draft?: boolean }) {
  return (
    <>
      <span>{back && <Btn kind="secondary">Back a step</Btn>}</span>
      <span className="flex gap-3">
        {draft && <Btn kind="secondary">Save draft</Btn>}
        <Btn kind="primary">{primary}</Btn>
      </span>
    </>
  );
}

/** A notice: a title and a line. Information and warning are told apart by a word, not a colour, so it reads in black and white. */
export function Notice({ kind = "info", title, children }: { kind?: "info" | "warning"; title: string; children?: ReactNode }) {
  return (
    <div className={"flex gap-3 rounded-lg border px-4 py-3 " + (kind === "warning" ? "border-gray-950 bg-gray-100" : "border-gray-300 bg-gray-50")}>
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-gray-950 text-xs font-semibold text-gray-950">{kind === "warning" ? "!" : "i"}</span>
      <div className="flex flex-col gap-0.5">
        <p className="m-0 text-sm font-semibold text-gray-950">{title}</p>
        {children && <p className="m-0 text-sm text-gray-700">{children}</p>}
      </div>
    </div>
  );
}

/** A small table in a bordered box (CONTRACTS 4.2h: ten rows or fewer, no pagination). */
export function Table({ heads, rows, widths }: { heads: string[]; rows: ReactNode[][]; widths?: string[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-300">
      <table className="w-full table-fixed border-collapse text-left text-sm">
        <thead>
          <tr className="bg-gray-100">
            {heads.map((h, i) => (
              <th key={h} className="px-4 py-2 text-xs font-semibold text-gray-600" style={widths ? { width: widths[i] } : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-t border-gray-300">
              {r.map((c, ci) => (
                <td key={ci} className={"px-4 py-3 align-top break-words " + (ci === 0 ? "font-medium text-gray-950" : "text-gray-700")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A grey box standing for something drawn elsewhere (the map). */
export function Placeholder({ label, height }: { label: string; height: number }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-dashed border-gray-400 bg-gray-100 text-sm text-gray-600" style={{ height }}>
      {label}
    </div>
  );
}

/** A row of a review card: the question, its answer, and Edit. */
export function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[220px_minmax(0,1fr)_auto] gap-6 border-t border-gray-300 py-3 first:border-t-0">
      <p className="m-0 text-sm text-gray-600">{label}</p>
      <p className="m-0 text-sm text-gray-950">{value}</p>
      <Link>Edit</Link>
    </div>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col rounded-lg border border-gray-300 px-5 py-4">
      <p className="m-0 pb-3 text-sm font-semibold text-gray-950">{title}</p>
      {children}
    </div>
  );
}

/** A small outlined word, for a status or a count (a status is a word and a border, not a colour). */
export function Pill({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return <span className={"inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap uppercase " + (strong ? "border-gray-950 text-gray-950" : "border-gray-400 text-gray-700")}>{children}</span>;
}

/** Underline tabs: the current one has a black line under it. */
export function Tabs({ items, active }: { items: string[]; active: string }) {
  return (
    <div className="flex gap-6 border-b border-gray-300">
      {items.map((t) => (
        <span key={t} className={"-mb-px border-b-2 px-1 py-3 text-sm " + (t === active ? "border-gray-950 font-semibold text-gray-950" : "border-transparent text-gray-600")}>
          {t}
        </span>
      ))}
    </div>
  );
}

/** The identity box of a record page: its eyebrow, its title and a row of labelled facts, with its actions at the right. */
export function Hero({ eyebrow, title, facts, actions }: { eyebrow: string; title: string; facts: { label: string; value: ReactNode }[]; actions?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 rounded-xl border border-gray-300 bg-gray-100 p-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{eyebrow}</p>
          <p className="m-0 text-2xl font-semibold text-gray-950">{title}</p>
        </div>
        <div className="flex gap-8">
          {facts.map((f) => (
            <div key={f.label} className="flex flex-col gap-1">
              <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">{f.label}</p>
              <div className="text-sm text-gray-950">{f.value}</div>
            </div>
          ))}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A progress bar: a black fill on a grey track, and the percentage under it. */
export function Bar({ pct, left }: { pct: number; left?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full rounded-full bg-gray-950" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-xs text-gray-600">
        <span>{left}</span>
        <span>{pct}%</span>
      </div>
    </div>
  );
}

export type StageState = "done" | "now" | "flag" | "todo";
/** One stage of a run: a circle that says where it is (ticked, current, needs attention, not started), its name and what it did. */
export function Stage({ n, state, label, detail }: { n: number; state: StageState; label: string; detail: string }) {
  const ring = state === "done" ? "border-gray-950 bg-gray-950 text-white" : state === "now" ? "border-gray-950 text-gray-950" : state === "flag" ? "border-gray-950 text-gray-950" : "border-gray-300 text-gray-400";
  return (
    <div className="flex gap-3">
      <span className={"flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium " + ring}>{state === "done" ? <Tick /> : state === "flag" ? "!" : n}</span>
      <div className="flex flex-col gap-0.5">
        <p className={"m-0 text-sm " + (state === "todo" ? "text-gray-500" : "font-semibold text-gray-950")}>{label}</p>
        <p className={"m-0 text-sm " + (state === "todo" ? "text-gray-400" : "text-gray-600")}>{detail}</p>
      </div>
    </div>
  );
}

/** A problem a run found: what it is, what to do, and where in the file. */
export function Problem({ title, fix, where }: { title: string; fix: string; where?: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-gray-950 text-xs font-semibold text-gray-950">!</span>
      <div className="flex flex-col gap-1">
        <p className="m-0 text-sm font-semibold text-gray-950">{title}</p>
        <p className="m-0 text-sm text-gray-700">{fix}</p>
        {where && <p className="m-0 text-xs text-gray-500">{where}</p>}
      </div>
    </div>
  );
}
