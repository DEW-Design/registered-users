"use client";

import { Inter } from "next/font/google";
import { Screens } from "./screens";

// The wireframe is set in Inter (the designer, 3 Dec 2026: "Change font to inter"). Loaded here, for this lab only: the app's own faces (Barlow for the product, Geist for the docs) are not touched.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

// /proto/lo-fi-screens: LAB, not product (CONTRACTS 5.4). The registered user's project flow in the low fidelity style the business uses in its BRD (the designer, 3 Dec 2026: "get me the entire project flow in the same style as
// this low fidelity ... the intention is to pass on screenshots to the business team to add to the BRD"). Each screen is one frame, 1440 wide, with a number and a name above it: screenshot a frame (its own element, not the page) and the
// caption is not in the picture. The style is the Figma wireframe's (see lofi.tsx); the words are the live flow's (see screens.tsx).

const INDEX: { id: string; title: string }[] = [
  { id: "project-overview", title: "Add Project: Project overview" },
  { id: "project-contacts", title: "Add Project: Project contacts, organisation" },
  { id: "project-contacts-individual", title: "Add Project: Project contacts, unaffiliated individual" },
  { id: "geographic-extent", title: "Add Project: Geographic extent" },
  { id: "methodology", title: "Add Project: Data collection methodology" },
  { id: "distribution-none", title: "Add Project: Data distribution, no sensitivities" },
  { id: "distribution-yes", title: "Add Project: Data distribution, sensitivities" },
  { id: "first-nations-authorised", title: "Add Project: First Nations, Authorised Open Data" },
  { id: "first-nations-restricted", title: "Add Project: First Nations, IIA approved restriction" },
  { id: "review", title: "Add Project: Review and create" },
  { id: "project-created", title: "Add Project: Project created" },
  { id: "upload-files", title: "Upload dataset: Upload files" },
  { id: "upload-acknowledgement", title: "Upload dataset: Acknowledgement, no additional restrictions" },
  { id: "upload-acknowledgement-own", title: "Upload dataset: Acknowledgement, additional sensitivities" },
];

export default function LoFiScreens() {
  return (
    <main className={`min-h-screen bg-gray-100 px-10 py-10 ${inter.className}`}>
      <div className="mx-auto flex w-[1440px] flex-col gap-10">
        <header className="flex flex-col gap-3">
          <p className="m-0 text-xs font-semibold tracking-wide text-gray-600 uppercase">Lab, not product</p>
          <h1 className="m-0 text-2xl font-semibold text-gray-950">Project flow, low fidelity</h1>
          <p className="m-0 max-w-[760px] text-sm text-gray-700">
            The registered user&apos;s flow from Add Project to the first dataset upload, drawn in the low fidelity style, for the BRD. Wording is the live flow&apos;s as of 3 Dec 2026. Fourteen screens; each frame can be screenshotted on its own.
          </p>
          <ol className="m-0 grid list-none grid-cols-2 gap-x-10 gap-y-1 p-0 text-sm">
            {INDEX.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-gray-950 underline underline-offset-2">
                  {String(i + 1).padStart(2, "0")}  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </header>
        <Screens />
      </div>
    </main>
  );
}
