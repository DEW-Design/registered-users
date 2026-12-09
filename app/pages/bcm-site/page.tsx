"use client";

import { ProjectDetailTemplate } from "@/app/pages/project-detail/project-detail-template";
import { BCM_SITE_PROJECT_ID, bcmSiteSeed } from "./bcm-site-seed";
import { VisitScores } from "./visit-scores";

// The BCM Site, drawn as the BCM application's Monitoring Site Detail form draws it (version 2 of the BCM project lab, folded into the product on 7 Dec 2026).
//
// The job: someone who knows the BCM application's Monitoring Site Detail form opens the one Site of a mock BCM project and finds each tab and
// each group of the form under the manual's own heading, with only the fields the concept sheet (BCMConceptsinBiodata.xlsx) asks for. It is the
// real project page (ProjectDetailTemplate) fed a seed (bcm-site-seed.ts), so the records tree, the record panel and the accordions are the product's.
//
// Principles first (0.10): 4 Tell the truth (the manual's words, the sheet's fields, no value made up where the manual says a list is not settled),
// 3 One system (the form's tabs and groups are accordions of the product's record, not a screen of their own), 6 Reveal in steps (a tab's groups are
// accordions, the first in view and the rest a click away). Where they pull apart: the manual's group heading inside a tab has no home in the
// product (an accordion holds rows and nothing else), so a group is an accordion named "Tab: Group". Whether the product should have a group heading
// inside an accordion is for the designer.
//
// A product page (CONTRACTS 5.4): it reads the BCM data in app/pages/_shared/bcm and imports nothing from app/proto.
export default function BcmSitePage() {
  return (
    <ProjectDetailTemplate
      projectId={BCM_SITE_PROJECT_ID}
      basePath="/pages/bcm-site"
      seed={bcmSiteSeed}
      // The Visit's scores sit above its accordions, not in one (the designer, 6 Dec 2026).
      recordExtras={(record) =>
        record.kind === "event" && record.type === "Visit" ? (
          <VisitScores visit={record} />
        ) : null
      }
    />
  );
}
