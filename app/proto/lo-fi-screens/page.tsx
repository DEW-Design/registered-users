"use client";

import { Inter } from "next/font/google";
import { Screens } from "./screens";
import { recordFrames } from "./record-screens";
import { dlaFrames } from "./dla-screens";

// The wireframe is set in Inter (the designer, 3 Dec 2026: "Change font to inter"). Loaded here, for this lab only: the app's own faces (Barlow for the product, Geist for the docs) are not touched.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

// /proto/lo-fi-screens: LAB, not product (CONTRACTS 5.4). The registered user's project flow in the low fidelity style the business uses in its BRD (the designer, 3 Dec 2026: "get me the entire project flow in the same style as
// this low fidelity ... the intention is to pass on screenshots to the business team to add to the BRD"). Each screen is one frame, 1440 wide, with a number and a name above it: screenshot a frame (its own element, not the page) and the
// caption is not in the picture. The style is the Figma wireframe's (see lofi.tsx); the words are the live flow's (see screens.tsx).

const GROUPED: { group: string; id: string; title: string }[] = [
  { group: "Add Project", id: "project-overview", title: "Add Project: Project overview" },
  { group: "Add Project", id: "project-contacts", title: "Add Project: Project contacts, organisation" },
  { group: "Add Project", id: "project-contacts-individual", title: "Add Project: Project contacts, unaffiliated individual" },
  { group: "Add Project", id: "geographic-extent", title: "Add Project: Geographic extent" },
  { group: "Add Project", id: "methodology", title: "Add Project: Data collection methodology" },
  { group: "Add Project", id: "distribution-none", title: "Add Project: Data distribution, no sensitivities" },
  { group: "Add Project", id: "distribution-yes", title: "Add Project: Data distribution, sensitivities" },
  { group: "Add Project", id: "first-nations-authorised", title: "Add Project: First Nations, Authorised Open Data" },
  { group: "Add Project", id: "first-nations-restricted", title: "Add Project: First Nations, IIA approved restriction" },
  { group: "Add Project", id: "review", title: "Add Project: Review and create" },
  { group: "Add Project", id: "project-created", title: "Add Project: Project created" },
  { group: "Upload dataset", id: "choose-project", title: "Upload dataset: Choose the project" },
  { group: "Upload dataset", id: "upload-choose", title: "Upload dataset: Upload files, choose what you are uploading" },
  { group: "Upload dataset", id: "upload-files", title: "Upload dataset: Upload files, template ready" },
  { group: "Upload dataset", id: "upload-file-added", title: "Upload dataset: Upload files, file added" },
  { group: "Upload dataset", id: "upload-acknowledgement", title: "Upload dataset: Acknowledgement, no additional restrictions" },
  { group: "Upload dataset", id: "upload-acknowledgement-own", title: "Upload dataset: Acknowledgement, additional sensitivities" },
  { group: "Upload dataset", id: "upload-accepted", title: "Upload dataset: Upload accepted" },
  { group: "Upload validation", id: "validation-running", title: "Upload validation: Running" },
  { group: "Upload validation", id: "validation-success", title: "Upload validation: Successful" },
  { group: "Upload validation", id: "validation-partial", title: "Upload validation: Partly successful" },
  { group: "Upload validation", id: "validation-failure", title: "Upload validation: Failed" },
  { group: "Upload validation", id: "datasets-tab", title: "Upload validation: Datasets tab" },
];
const AUDIT = [
  { group: "Project audit log", id: "audit-new", title: "Project audit log: Just registered" },
  { group: "Project audit log", id: "audit-edited", title: "Project audit log: After an edit" },
  { group: "Project audit log", id: "audit-edited-open", title: "Project audit log: A change opened" },
  { group: "Project audit log", id: "audit-life", title: "Project audit log: A project with a history" },
];
const INDEX = [...GROUPED, ...recordFrames(), ...AUDIT, ...dlaFrames()];

export default function LoFiScreens() {
  return (
    <main className={`min-h-screen bg-gray-100 px-10 py-10 ${inter.className}`}>
      <div className="mx-auto flex w-[1440px] flex-col gap-10">
        <header className="flex flex-col gap-3">
          <p className="m-0 text-xs font-semibold tracking-wide text-gray-600 uppercase">Lab, not product</p>
          <h1 className="m-0 text-2xl font-semibold text-gray-950">Project flow, low fidelity</h1>
          <p className="m-0 max-w-[760px] text-sm text-gray-700">
            The registered user&apos;s flow from Add Project, through the dataset upload, to the validation of the file (running, successful, partly successful, failed), drawn in the low fidelity style, for the BRD. Wording is the live flow&apos;s as of 3 Dec 2026. One hundred and four screens: Add Project, the dataset upload and its validation in four states, every kind and type of record (ten events, two occurrences, four observations) viewed, edited and with Manage concepts open, the project&apos;s Audit Log, and the Restricted data access request (DLA) from its list and two-step form to the record in each status and the reviewer&apos;s decisions; each frame can be screenshotted on its own.
          </p>
          <div className="grid grid-cols-3 gap-x-10 gap-y-6">
            {[...new Set(INDEX.map((s) => s.group))].map((g) => (
              <div key={g} className="flex flex-col gap-1">
                <p className="m-0 text-xs font-semibold tracking-wide text-gray-600 uppercase">{g}</p>
                <ol className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                  {INDEX.map((s, i) =>
                    s.group === g ? (
                      <li key={s.id}>
                        <a href={`#${s.id}`} className="text-gray-950 underline underline-offset-2">
                          {String(i + 1).padStart(2, "0")}  {s.title}
                        </a>
                      </li>
                    ) : null,
                  )}
                </ol>
              </div>
            ))}
          </div>
        </header>
        <Screens />
      </div>
    </main>
  );
}
