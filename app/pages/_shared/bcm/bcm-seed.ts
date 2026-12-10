// A mock Bushland Condition Monitoring (BCM) project, in the product's own project shape (ProjectSeed), so the real project page shows it.
//
// The job: the BCM application's workflow (Bushland Condition Monitoring Data Entry Manual, 10 Nov 2022) is placed on BioData's levels by the
// concept sheet (BCMConceptsinBiodata.xlsx, read into bcm-concepts.ts), and this builds one project that does exactly that, so the way each
// BCM tab becomes a record, and each BCM field a row, can be looked at and judged.
//
//   BCM project              -> the project, with BCM as its Systematic methodology (Add Project already offers it)
//   BCM site                 -> a Site event (the sheet's "event-site"), with its landform and soil as a Non-biotic observation under it
//   management and disturbance (1:many, with dates) -> a Custom event under the Site
//   BCM monitoring assessment -> a Visit under the Site (the sheet's "visit"); a site is assessed again in later years, each a Visit
//   photopoint (1:many, with an image) -> a Custom event under the Visit, its image an artefact (the sheet's "artefact")
//   red alert weeds, plant diversity -> a Population occurrence per species, each with a Population observation (the sheet's "population occurrence" and "- observation")
//   structural diversity A and B -> a Community observation per cover type or life form
//   tree health              -> an Individual occurrence per tree, each with an Individual observation; the fallen logs are one Community observation
//   ferals                   -> a Population occurrence per animal, each with a Population observation
//   fauna species diversity  -> a Population occurrence per species
//   scores                   -> the twelve visit scores, on the Visit, worked out from the visit's own records (bcm-scores.ts)
//
// What is chosen here and is not the sheet's (so it is for the designer to confirm, CONTRACTS 0.4, and the report names each):
//   1. A photopoint and a management and disturbance event are child Custom events. The sheet puts them at "visit" and "event-site" and says 1:many;
//      a Custom event gives each its own place, dates and attachments. The alternative is a repeating group inside the Visit's existing Photopoint section.
//   2. The BCM "category" (red alert weeds, plant diversity, ...) is the first words of each record's summary and the title of its BCM section.
//      The records themselves follow the sheet's hierarchy and have no event between a visit and its occurrences.
//   3. Tree health sits on the Individual observation, as the sheet says. The product moved its own Tree health section to the Individual occurrence
//      on 25 Nov 2026, so the two now disagree about where it lives.
//
// Sample values. The people are the placeholder cast. The species are real South Australian natives and weeds; each weed's threat rating is read
// from the BCM weed list already in the product (bam-lookups.json). The communities and regions are the product's own BCM lists. The BCM's code
// tables (soil colours, slope ranges, selection methods and the rest) are in neither the sheet nor the manual, so a word used where a table is
// meant is illustrative, as field-options.ts says of its own lists (CONTRACTS 0.3). Measurements are made up for the mock and are not a real site.
//
// Shared (CONTRACTS 5.4): the product page /pages/bcm-site and the lab /proto/bcm-project both read this file; it imports nothing from app/proto.

import { parseDate } from "@internationalized/date";
import type { Artefact } from "@/app/pages/_shared/artefact-lightbox";
import { initialRestrictions } from "@/app/pages/project-registration/types";
import type {
  ProjectContact,
  ProjectManager,
} from "@/app/pages/project-registration/types";
import {
  registrationDataCollection,
  registrationProjectDetails,
} from "@/app/pages/project-detail/project-registration-data";
import type { ProjectSeed } from "@/app/pages/project-detail/project-seed";
import type { SurveyArtefact } from "@/app/pages/project-detail/edit-store";
import {
  eventSections,
  formatDate,
  observationSections,
  occurrenceSections,
  siteSections,
  type MetaSection,
  type SurveyRecord,
} from "@/app/pages/project-detail/survey-data";
import {
  COMMUNITIES,
  weedThreat,
} from "@/app/pages/project-detail/site-scores/vegetation-condition";
import { bcmRows, bcmSection, existing } from "./bcm-rows";
import {
  searchAreaHa,
  visitScores,
  weedCoverRating,
  type CoverEntry,
  type FeralEntry,
  type PlantEntry,
  type TreeEntry,
} from "./bcm-scores";

export const BCM_PROJECT_ID = "bcm-mlr-stringybark";
const NP = "Not provided";
const REGION = "Southern Mount Lofty Ranges";
const COMMUNITY =
  COMMUNITIES.find((c) => c.name.startsWith("SMLR 2 "))?.name ?? NP;

// ── Where the sheet's rows are put, by record type (the trace page reads these) ──
export const HOST = {
  site: "Site event",
  nonBiotic: "Observation: Non-biotic",
  custom: "Custom event",
  visit: "Visit event",
  occPop: "Occurrence: Population",
  obsPop: "Observation: Population",
  occInd: "Occurrence: Individual",
  obsInd: "Observation: Individual",
  obsCom: "Observation: Community",
} as const;

const OBSERVERS_2026 = ["Olivia Wyatt", "Phoenix Baker", "Maya Dewitt"];
const OBSERVERS_2023 = ["Olivia Wyatt", "Lana Steiner"];

// ── The project ──
// The sheet's "project" rows: the ones BioData already holds are placed on the project's own cards; funding, benchmark region and weed threat
// region are "not needed" in the sheet and are not drawn.
existing(
  "project",
  "project name",
  "Project",
  "Project details",
  "Short title and full title",
);
existing(
  "project",
  "organisations",
  "Project",
  "Project details",
  "Data owner organisation",
);
existing(
  "project",
  "contacts",
  "Project",
  "Project officers",
  "Project officers and their role in the project",
);
existing(
  "project",
  "project description",
  "Project",
  "Project details",
  "Abstract",
);

const manager = (
  id: number,
  firstName: string,
  lastName: string,
  role: string,
  primary: boolean,
): ProjectManager => ({
  id,
  firstName,
  lastName,
  email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
  phone: NP,
  organisation: "Department for Environment and Water",
  role,
  roleOther: "",
  isPrimary: primary,
});

const projectContacts: ProjectContact[] = [
  {
    ...manager(1, "Olivia", "Wyatt", "field-survey", true),
    isManager: false,
    orgOwnerId: 1,
  },
  {
    ...manager(2, "Maya", "Dewitt", "project-manager", false),
    isManager: false,
    orgOwnerId: 1,
  },
  {
    ...manager(3, "Phoenix", "Baker", "field-survey", false),
    isManager: false,
    orgOwnerId: 1,
  },
];

const details = {
  ...registrationProjectDetails,
  roleOfWork: "management",
  shortTitle: "Stringybark Woodland Condition Monitoring",
  fullTitle:
    "Mount Lofty Ranges Stringybark Woodland Bushland Condition Monitoring",
  sameAsShortTitle: false,
  abstract:
    "Repeat Bushland Condition Monitoring assessments of stringybark woodland remnants in the Southern Mount Lofty Ranges. Each site is assessed on the same 900 m2 quadrat, so its condition indicators can be compared from one visit to the next and with the benchmarks for its BCM community.",
  startDate: parseDate("2023-09-01"),
  endDate: null,
  dataOwnerOrgName: "Department for Environment and Water",
  dataOwnerContacts: [
    {
      id: 1,
      firstName: "Olivia",
      lastName: "Wyatt",
      email: "olivia.wyatt@example.com",
      phone: NP,
      organisation: "Department for Environment and Water",
    },
  ],
  projectManagers: [
    manager(2, "Maya", "Dewitt", "project-manager", true),
    manager(3, "Phoenix", "Baker", "field-survey", false),
  ],
  projectContacts,
  dataOwners: undefined,
  projectAccess: undefined,
};

const collection = {
  ...registrationDataCollection,
  geographicExtent: {
    method: "map" as const,
    boundary: {
      id: "bcm-mlr-extent",
      kind: "circle" as const,
      center: [-35.0, 138.71] as [number, number],
      radiusKm: 15,
    },
  },
  targetedSpeciesIds: [],
  surveyType: "native-vegetation" as const,
  collectionMethods: ["systematic" as const],
  methodologies: [{ rid: 1, id: "BCM", note: "" }],
  methodDetails: "BCM",
  limitationsAndBiases: "",
};

// ── Builders ──

const withAfter = (
  base: MetaSection[],
  afterId: string,
  ...extra: MetaSection[]
): MetaSection[] => {
  const i = base.findIndex((s) => s.id === afterId);
  return [...base.slice(0, i + 1), ...extra, ...base.slice(i + 1)];
};
const without = (base: MetaSection[], ...ids: string[]) =>
  base.filter((s) => !ids.includes(s.id));

const yn = (b: boolean) => (b ? "Yes" : "No");
const point = (id: string, lat: number, lon: number) => ({
  method: "coordinates" as const,
  boundary: {
    id: `pt-${id}`,
    kind: "circle" as const,
    center: [lat, lon] as [number, number],
    radiusKm: 0.01,
  },
});

interface Place {
  lat: number;
  lon: number;
}

const COMMON = (date: string, observers: string[], place: Place) => ({
  startDate: date,
  endDate: NP,
  duration: NP,
  dateAccuracy: "D",
  observers,
  lat: place.lat,
  lon: place.lon,
  locationComment: NP,
});

function occurrence(o: {
  id: string;
  code: string;
  parentId: string;
  type: "Population" | "Individual";
  scientific: string;
  common: string;
  nsx?: string;
  flora: boolean;
  date: string;
  observers: string[];
  place: Place;
  comment: string;
  summary: string;
  seq: string;
}): SurveyRecord {
  return {
    id: o.id,
    code: o.code,
    kind: "occurrence",
    type: o.type,
    name: o.scientific,
    scientificName: o.scientific,
    parentId: o.parentId,
    date: o.date,
    lat: o.place.lat,
    lon: o.place.lon,
    summary: o.summary,
    location: point(o.id, o.place.lat, o.place.lon),
    // The Tree health section the product keeps on an Individual occurrence is not used: the sheet puts tree health on the observation.
    sections: without(
      occurrenceSections({
        ...COMMON(o.date, o.observers, o.place),
        code: o.code,
        name: o.scientific,
        description: NP,
        comment: o.comment,
        type: o.type,
        legacy: NP,
        seq: o.seq,
        taxonomicType: o.flora ? "Flora" : "Fauna",
        nsx: o.nsx ?? o.scientific,
        status: "Present",
      }),
      "treeHealth",
    ),
  };
}

function observation(o: {
  id: string;
  code: string;
  parentId: string;
  type: "Population" | "Individual" | "Community" | "Non-biotic";
  name: string;
  scientific?: string;
  date: string;
  observers: string[];
  place: Place;
  comment: string;
  summary: string;
  species?: Record<string, string>;
  land?: Record<string, string>;
  details?: Record<string, string>;
  /** BCM sections, put after Observation details. */
  extra: MetaSection[];
  drop?: string[];
}): SurveyRecord {
  const base = observationSections({
    ...COMMON(o.date, o.observers, o.place),
    code: o.code,
    name: o.name,
    description: NP,
    comment: o.comment,
    type: o.type,
    species: o.species,
    land: o.land,
    details: o.details,
  });
  return {
    id: o.id,
    code: o.code,
    kind: "observation",
    type: o.type,
    name: o.name,
    scientificName: o.scientific,
    parentId: o.parentId,
    date: o.date,
    lat: o.place.lat,
    lon: o.place.lon,
    summary: o.summary,
    location: point(o.id, o.place.lat, o.place.lon),
    sections: withAfter(
      without(base, ...(o.drop ?? [])),
      "details",
      ...o.extra,
    ),
  };
}

function customEvent(o: {
  id: string;
  code: string;
  parentId: string;
  name: string;
  date: string;
  endDate?: string;
  observers: string[];
  place: Place;
  comment: string;
  description: string;
  extra: MetaSection[];
  seq?: string;
}): SurveyRecord {
  return {
    id: o.id,
    code: o.code,
    kind: "event",
    type: "Custom event",
    name: o.name,
    parentId: o.parentId,
    date: o.date,
    lat: o.place.lat,
    lon: o.place.lon,
    summary: o.description,
    location: {
      method: "coordinates",
      boundary: {
        id: `ev-${o.id}`,
        kind: "circle",
        center: [o.place.lat, o.place.lon],
        radiusKm: 0.01,
      },
    },
    // The event's own Photopoint section (marker, disc, direction) is a site's and a visit's; a photopoint is not given one.
    sections: withAfter(
      without(
        eventSections({
          type: "Custom event",
          code: o.code,
          name: o.name,
          description: o.description,
          sourceId: NP,
          comment: o.comment,
          eventArray: NP,
          startDate: o.date,
          endDate: o.endDate ?? NP,
          duration: NP,
          dateAccuracy: "D",
          observers: o.observers,
          lat: o.place.lat,
          lon: o.place.lon,
          dimensions: NP,
          locationComment: NP,
          photopoint: { present: "No", disc: NP, direction: NP },
        }),
        "photopoint",
      ),
      "details",
      ...o.extra,
    ),
  };
}

// ── Sites ──

interface SiteInput {
  id: string;
  code: string;
  name: string;
  place: Place;
  description: string;
  property: string;
  locationNotes: string;
  notes: string;
  community: string;
  corner: string;
  contact: string;
  directions: { property: string; bushland: string; site: string };
  representative: string;
}

function site(o: SiteInput): SurveyRecord {
  const h = HOST.site;
  existing(
    "site",
    "location notes",
    h,
    "Location information",
    "Location comment",
  );
  existing("site", "easting", h, "Location information", "Easting");
  existing("site", "northing", h, "Location information", "Northing");
  existing("site", "zone", h, "Location information", "Zone");
  existing("site", "datum", h, "Location information", "Datum");
  existing(
    "site",
    "dimensions x (m)",
    h,
    "Location information",
    "Sample site dimensions",
  );
  existing(
    "site",
    "dimensions y (m)",
    h,
    "Location information",
    "Sample site dimensions",
  );
  existing("site", "photopoint (deg)", h, "Photopoint", "Photopoint direction");
  existing(
    "site",
    "property name",
    h,
    "Site details",
    "Specific property details",
  );
  const base = siteSections({
    code: o.code,
    legacy: NP,
    name: o.name,
    lat: o.place.lat,
    lon: o.place.lon,
    description: o.description,
    grouping: NP,
    property: o.property,
    altitude: NP,
    mudMap: NP,
    paddock: NP,
    comment: NP,
    dimensions: "30 × 30 m",
    locationComment: o.locationNotes,
    observers: ["Olivia Wyatt", "Maya Dewitt"],
    photopoint: { present: "Yes", disc: NP, direction: "45" },
  });
  const community = bcmSection("bcmCommunity", "Community and region", [
    ...bcmRows("site", h, "Community and region", [
      ["community", o.community],
      ["weed threat region", REGION, undefined, "Weed threat region"],
      ["parcelid", NP, undefined, "Parcel ID"],
      ["road name", NP],
      ["notes", o.notes, "textarea"],
    ]),
  ]);
  const quadrat = bcmSection(
    "bcmQuadrat",
    "Quadrat design",
    bcmRows("site", h, "Quadrat design", [
      ["corner stake", o.corner],
      ["orientation", "NSEW"],
      ["side 1 long", NP, undefined, "Side 1 (long)"],
      ["side 2 short", NP, undefined, "Side 2 (short)"],
    ]),
  );
  const photopointRows = bcmRows("site", h, "Photopoint", [
    ["photopoint (m)", "10", "number", "Photopoint (m)"],
  ]);
  const selection = bcmSection(
    "bcmSelection",
    "Site selection method",
    bcmRows("site", h, "Site selection method", [
      ["selection method", NP],
      [
        "stratification 1to4 selected",
        NP,
        undefined,
        "Stratification 1 to 4 selected",
      ],
      ["quadrat representative of", o.representative],
      ["to approximate distance of", NP],
    ]),
  );
  const property = bcmSection(
    "bcmProperty",
    "Property details",
    bcmRows("site", h, "Property details", [
      ["property contacts", o.contact],
      [
        "property locations (directions by road)",
        o.directions.property,
        "textarea",
        "Property location (directions by road)",
      ],
      [
        "bushland location (directions by road)",
        o.directions.bushland,
        "textarea",
        "Bushland location (directions by road)",
      ],
      [
        "site location (directions from car)",
        o.directions.site,
        "textarea",
        "Site location (directions from car)",
      ],
    ]),
  );
  let sections = without(base, "scores");
  sections = sections.map((s) =>
    s.id === "photopoint"
      ? { ...s, rows: [...(s.rows ?? []), ...photopointRows] }
      : s,
  );
  sections = withAfter(sections, "details", community);
  sections = withAfter(sections, "location", quadrat);
  sections = withAfter(sections, "photopoint", selection, property);
  return {
    id: o.id,
    code: o.code,
    kind: "event",
    type: "Site",
    name: o.name,
    parentId: null,
    date: "2023-09-01",
    lat: o.place.lat,
    lon: o.place.lon,
    location: {
      method: "map",
      boundary: {
        id: `site-${o.id}`,
        kind: "circle",
        center: [o.place.lat, o.place.lon],
        radiusKm: 0.03,
      },
    },
    summary: o.description,
    sections,
  };
}

function nonBiotic(o: {
  id: string;
  code: string;
  parentId: string;
  place: Place;
  date: string;
  observers: string[];
}): SurveyRecord {
  const h = HOST.nonBiotic;
  existing("site", "slope", h, "Land and surfaces", "Site slope");
  existing("site", "aspect", h, "Land and surfaces", "Site aspect");
  existing("site", "landform", h, "Land and surfaces", "Land form pattern");
  existing("site", "soil type", h, "Land and surfaces", "Soil texture class");
  existing("site", "outcropping", h, "Land and surfaces", "Outcrop cover");
  existing("site", "strew", h, "Land and surfaces", "Surface strew cover");
  const extra = bcmSection(
    "bcmSoil",
    "Soil and rock",
    bcmRows("site", h, "Soil and rock", [
      [
        "landscape description",
        "Gently sloping woodland on a north-east facing lower slope.",
        "textarea",
      ],
      ["soil colour", "Brown"],
      ["main rock type", "Sandstone"],
    ]),
  );
  return observation({
    id: o.id,
    code: o.code,
    parentId: o.parentId,
    type: "Non-biotic",
    name: "Landform and soil",
    date: o.date,
    observers: o.observers,
    place: o.place,
    comment: NP,
    summary: "Lower slope, sandy loam",
    land: {
      "Site slope": "6",
      "Site aspect": "45",
      "Land form pattern": "Hills",
      "Land form element": "Lower slope",
      "Outcrop cover": "Less than 2%",
      "Surface strew cover": "2 to 10%",
      "Soil texture class": "Sandy loam",
    },
    extra: [extra],
  });
}

function managementEvents(
  siteId: string,
  n: number,
  place: Place,
): SurveyRecord[] {
  const h = HOST.custom;
  existing("site", "date from", h, "Temporal details", "Start date");
  existing("site", "date to", h, "Temporal details", "End date");
  existing("site", "event comment", h, "Event details", "Event comment");
  const make = (
    i: number,
    type: string,
    from: string,
    to: string,
    comment: string,
  ) =>
    customEvent({
      id: `bcm-md${n}-${i}`,
      code: `CU006${n}${i}`,
      parentId: siteId,
      name: type,
      date: from,
      endDate: to,
      observers: ["Maya Dewitt"],
      place,
      description: `${type}, ${formatDate(from)}`,
      comment,
      extra: [
        bcmSection(
          "bcmManagement",
          "Management and disturbance",
          bcmRows("site", h, "Management and disturbance", [
            [
              "management and disturbance event type",
              type,
              undefined,
              "Event type",
            ],
          ]),
        ),
      ],
    });
  return [
    make(
      1,
      "Domestic stock grazing",
      "2012-03-01",
      "2018-06-30",
      "Sheep grazed the western boundary of the remnant.",
    ),
    make(
      2,
      "Fire",
      "2021-04-12",
      "2021-04-12",
      "Prescribed autumn burn of the lower slope.",
    ),
  ];
}

// ── A visit and everything recorded in it ──

interface WeedRow {
  species: string;
  common: string;
  cover: number;
  few?: boolean;
  topFive: boolean;
}
interface NativeRow {
  species: string;
  common: string;
  nsx?: string;
  woody: boolean;
  total: number;
  light: number;
  heavy: number;
  severe: number;
  adults: number;
  juveniles: number;
  seedlings: number;
  heights: number;
  comment?: string;
}
interface TreeRow extends TreeEntry {
  common: string;
  nsx?: string;
  trunks: number;
  distance: string;
  bearing: string;
  comment?: string;
}
interface VisitData {
  n: number;
  id: string;
  code: string;
  date: string;
  seq: string;
  observers: string[];
  summary: string;
  comment: string;
  tallest: string;
  emergent: string;
  redAlert: {
    species: string;
    common: string;
    inSite: boolean;
    inBushland: boolean;
    other: boolean;
    comment?: string;
  }[];
  natives: NativeRow[];
  weeds: WeedRow[];
  groundCover: CoverEntry[];
  lifeForms: (CoverEntry & { species: string[]; few?: boolean })[];
  trees: TreeRow[];
  fallenLogs: number;
  ferals: (FeralEntry & { scientific: string })[];
  fauna: {
    scientific: string;
    common: string;
    nsx?: string;
    comment: string;
  }[];
  photopoints: {
    direction: string;
    description: string;
    back: string;
    mid: string;
    fore: string;
  }[];
}

const SITE_A: Place = { lat: -35.0012, lon: 138.7126 };
const PP_PLACE: Place = { lat: -35.00124, lon: 138.71254 };

function visitRecords(
  site: SurveyRecord,
  v: VisitData,
  artefacts: SurveyArtefact[],
): SurveyRecord[] {
  const out: SurveyRecord[] = [];
  const date = v.date;
  const obs = v.observers;
  const place = SITE_A;
  let seq = 0;
  const next = () => ++seq;
  const idOf = (kind: string) => `bcm-v${v.n}-${kind}${next()}`;
  const codeOf = (prefix: string) =>
    `${prefix}${String(v.n * 100 + seq).padStart(5, "0")}`;
  const region = REGION;
  const dateShort = formatDate(date);

  // Plant entries, for the scores. A weed's threat is read from the BCM weed list in the product, never typed.
  const plants: PlantEntry[] = [
    ...v.natives.map((p) => ({
      species: p.species,
      native: true,
      grazing: { total: p.total, heavy: p.heavy, severe: p.severe },
    })),
    ...v.weeds.map((w) => ({
      species: w.species,
      native: false,
      threat: weedThreat(w.species, region),
      topFive: w.topFive,
      fewerThanTen: w.few,
      coverPct: w.cover,
    })),
  ];
  const searchRadius = 50;
  const scores = visitScores({
    plants,
    groundCover: v.groundCover,
    lifeForms: v.lifeForms,
    trees: v.trees,
    fallenLogs: v.fallenLogs,
    ferals: v.ferals,
    searchRadiusM: searchRadius,
  });

  // The Visit
  const hv = HOST.visit;
  existing(
    "assessment",
    "assessment officer (up to 3)",
    hv,
    "Observers",
    "Recorded by",
  );
  existing("assessment", "date", hv, "Temporal details", "Start date");
  const assessment = bcmSection(
    "bcmAssessment",
    "Monitoring assessment",
    bcmRows("assessment", hv, "Monitoring assessment", [
      [
        "monitoring purposes",
        "Resource Condition",
        undefined,
        "Monitoring purposes",
      ],
      ["management action", NP],
      ["action comments", NP, "textarea"],
    ]),
  );
  const structure = bcmSection(
    "bcmStructure",
    "Vegetation structure",
    bcmRows("assessment", hv, "Vegetation structure", [
      ["vegetation structure", "Open forest"],
      ["life form of tallest stratum", "Trees 10-30 m"],
      ["cover of tallest layer", "50 to 70%"],
      ["tallest species", v.tallest],
      [
        "understorey description comment",
        "Medium native shrubs, mainly Acacia species, with native herbs and grasses and some exotic herbs",
        "textarea",
        "Understorey description",
      ],
      ["emergent species", v.emergent],
    ]),
  );
  const score = bcmSection(
    "bcmScores",
    "Visit scores",
    bcmRows("scores", hv, "Visit scores", [
      ["species diversity", String(scores.speciesDiversity), "derived"],
      [
        "weed abundance and threat",
        String(scores.weedAbundanceAndThreat),
        "derived",
      ],
      [
        "structural diversity A - ground cover",
        String(scores.groundCover),
        "derived",
      ],
      [
        "structural diversity B - plant life forms",
        String(scores.lifeForms),
        "derived",
      ],
      ["tree health - dieback", String(scores.dieback), "derived"],
      ["tree health - leaf damage", String(scores.leafDamage), "derived"],
      ["tree health - mistletoe", String(scores.mistletoe), "derived"],
      ["tree habitat score", String(scores.treeHabitat), "derived"],
      ["tree hollows", String(scores.hollows), "derived"],
      [
        "fallen logs and tress",
        String(scores.fallenLogs),
        "derived",
        "Fallen logs and trees",
      ],
      ["feral animal abundance", String(scores.feralAbundance), "derived"],
      ["total grazing pressure", String(scores.grazing), "derived"],
    ]),
  );
  const visit: SurveyRecord = {
    id: v.id,
    code: v.code,
    kind: "event",
    type: "Visit",
    name: `Assessment ${date.slice(0, 4)}`,
    parentId: site.id,
    date,
    lat: site.lat,
    lon: site.lon,
    summary: v.summary,
    sections: withAfter(
      eventSections({
        type: "Visit",
        code: v.code,
        name: `Assessment ${date.slice(0, 4)}`,
        description: v.summary,
        sourceId: NP,
        comment: v.comment,
        seq: v.seq,
        startDate: date,
        endDate: date,
        duration: NP,
        dateAccuracy: "D",
        observers: obs,
        lat: site.lat,
        lon: site.lon,
        dimensions: NP,
        locationComment: NP,
        photopoint: { present: "Yes", disc: NP, direction: "45" },
      }),
      "details",
      assessment,
      structure,
      score,
    ),
  };
  out.push(visit);

  // Photopoints: a Custom event each, the image an artefact
  const hp = HOST.custom;
  existing("photopoint", "easting", hp, "Location information", "Easting");
  existing("photopoint", "northing", hp, "Location information", "Northing");
  existing("photopoint", "zone", hp, "Location information", "Zone");
  existing("photopoint", "datum", hp, "Location information", "Datum");
  v.photopoints.forEach((p, i) => {
    const id = `bcm-v${v.n}-pp${i + 1}`;
    const ppCode = `CU00${v.n}${String(i + 1).padStart(2, "0")}`;
    const file = `${site.name}_${dateShort}_PP_${p.direction}.jpg`;
    const rows = bcmSection(
      "bcmPhotopoint",
      "Photopoint",
      bcmRows("photopoint", hp, "Photopoint", [
        ["camera location", "North-west corner"],
        ["is stake?", "Yes", "yesno", "Is stake?"],
        ["distance", "10", "number", "Distance (m)"],
        ["height camera post", "1.5", "text", "Height camera post (m)"],
        ["height sighter post", "1.5", "text", "Height sighter post (m)"],
        ["general description", p.description, "textarea"],
        ["back left description", NP, "textarea"],
        ["back centre description", p.back, "textarea"],
        ["back right description", NP, "textarea"],
        ["mid left description", NP, "textarea"],
        ["mid centre description", p.mid, "textarea"],
        ["mid right description", NP, "textarea"],
        ["fore left description", NP, "textarea"],
        ["fore centre description", p.fore, "textarea"],
        ["fore right description", NP, "textarea"],
        ["image", JSON.stringify([file]), "images"],
      ]),
    );
    out.push(
      customEvent({
        id,
        code: ppCode,
        parentId: v.id,
        name: `Photopoint ${p.direction}`,
        date,
        observers: obs,
        place: PP_PLACE,
        comment: NP,
        description: `Photopoint facing ${p.direction}`,
        extra: [rows],
      }),
    );
    artefacts.push({
      id: `bcm-art-${v.n}-${i + 1}`,
      recordId: id,
      title: file,
      type: "image",
      size: "3.8 MB",
      recordLabel: `Custom event ${ppCode}`,
      metaTitle: `${site.name} photopoint facing ${p.direction}, ${dateShort}`,
      created: dateShort,
      creator: obs[0],
      objectId: `BCM:${site.code}:PP${v.n}${i + 1}`,
      description: p.description,
      format: "image/jpeg",
      dcType: "StillImage",
      bioDataId: `BD5201-A${v.n}${i + 1}`,
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      identifierUrl: `https://data.environment.sa.gov.au/bdbsa/BD5201-A${v.n}${i + 1}`,
      publisher: "Department for Environment and Water",
      rightsHolder: "Department for Environment and Water",
    } satisfies Artefact & { recordId: string });
  });

  // Red alert weeds
  v.redAlert.forEach((w) => {
    const oid = idOf("oc");
    const oc = occurrence({
      id: oid,
      code: codeOf("OC"),
      parentId: v.id,
      type: "Population",
      scientific: w.species,
      common: w.common,
      flora: true,
      date,
      observers: obs,
      place,
      comment: NP,
      summary: `Red alert weeds: ${w.common}`,
      seq: String(seq),
    });
    const h = HOST.obsPop;
    existing(
      "red alert weeds",
      "species name",
      HOST.occPop,
      "Occurrence details",
      "NSX code & species",
    );
    existing(
      "red alert weeds",
      "comments",
      h,
      "Observation details",
      "Observation comment",
    );
    const rows = bcmSection(
      "bcmRedAlert",
      "Red alert weeds",
      bcmRows("red alert weeds", h, "Red alert weeds", [
        ["is red alert weed", "Yes", "yesno", "Is Red Alert Weed"],
        ["in site presence", yn(w.inSite), "yesno", "In site"],
        ["in bushland", yn(w.inBushland), "yesno", "In bushland"],
        ["other parts", yn(w.other), "yesno", "Other parts of the property"],
      ]),
    );
    out.push(oc);
    out.push(
      observation({
        id: idOf("ob"),
        code: codeOf("OB"),
        parentId: oid,
        type: "Population",
        name: `${w.species}, red alert weed`,
        scientific: w.species,
        date,
        observers: obs,
        place,
        comment: w.comment ?? NP,
        summary: `Red alert weeds: ${yn(w.inSite) === "Yes" ? "in the quadrat" : "outside the quadrat"}`,
        species: { "Planted/Released": "No" },
        extra: [rows],
      }),
    );
  });

  // Plant diversity: natives, then weeds
  const hOcc = HOST.occPop;
  const hObs = HOST.obsPop;
  existing(
    "plant diversity",
    "species name",
    hOcc,
    "Occurrence details",
    "NSX code & species",
  );
  existing("plant diversity", "planted", hObs, "Species", "Planted/Released");
  existing(
    "plant diversity",
    "total number of individuals",
    hObs,
    "Species",
    "Number observed",
  );
  existing(
    "plant diversity",
    "life stages grazed",
    hObs,
    "Species",
    "Plant life stage",
  );
  existing(
    "plant diversity",
    "comments",
    hObs,
    "Observation details",
    "Observation comment",
  );
  v.natives.forEach((n) => {
    const oid = idOf("oc");
    const pct = (k: number) =>
      n.total > 0 ? `${Math.round((k / n.total) * 1000) / 10}%` : NP;
    const grazed = n.light + n.heavy + n.severe > 0;
    const rows = bcmSection(
      "bcmPlant",
      "Plant diversity",
      bcmRows("plant diversity", hObs, "Plant diversity", [
        ["is weed/native", "Native", undefined, "Weed or native"],
        ["species comment", n.comment ?? NP, "textarea"],
        [
          "number of light grazing",
          String(n.light),
          "number",
          "Number lightly grazed",
        ],
        ["% light grazing", pct(n.light), "derived", "% lightly grazed"],
        [
          "number of heavy grazing",
          String(n.heavy),
          "number",
          "Number heavily grazed",
        ],
        ["% heavy grazing", pct(n.heavy), "derived", "% heavily grazed"],
        [
          "number of severe grazing",
          String(n.severe),
          "number",
          "Number severely grazed",
        ],
        ["% severe grazing", pct(n.severe), "derived", "% severely grazed"],
        ["number of adults", String(n.adults), "number", "Number of adults"],
        [
          "number of juveniles",
          String(n.juveniles),
          "number",
          "Number of juveniles",
        ],
        [
          "number of seedlings",
          String(n.seedlings),
          "number",
          "Number of seedlings",
        ],
        [
          "distinct height classes",
          String(n.heights),
          "number",
          "Distinct height classes",
        ],
      ]),
    );
    out.push(
      occurrence({
        id: oid,
        code: codeOf("OC"),
        parentId: v.id,
        type: "Population",
        scientific: n.species,
        common: n.common,
        nsx: n.nsx,
        flora: true,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: `Plant diversity: native, ${n.total} individuals`,
        seq: String(seq),
      }),
    );
    out.push(
      observation({
        id: idOf("ob"),
        code: codeOf("OB"),
        parentId: oid,
        type: "Population",
        name: `${n.species}, plant diversity`,
        scientific: n.species,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: grazed
          ? `${n.total} individuals, ${n.light + n.heavy + n.severe} grazed`
          : `${n.total} individuals`,
        species: {
          "Number observed": String(n.total),
          "Planted/Released": "No",
        },
        extra: [rows],
      }),
    );
  });
  v.weeds.forEach((w) => {
    const oid = idOf("oc");
    const threat = weedThreat(w.species, region);
    const rows = bcmSection(
      "bcmPlant",
      "Plant diversity",
      bcmRows("plant diversity", hObs, "Plant diversity", [
        ["is weed/native", "Weed", undefined, "Weed or native"],
        ["species comment", NP, "textarea"],
        ["weed cover <10", yn(!!w.few), "yesno", "Fewer than 10 plants"],
        ["weed % cover", `${w.cover}%`, undefined, "Weed cover"],
        [
          "top five abundant weed Y/N",
          yn(w.topFive),
          "yesno",
          "Among the five most abundant weeds",
        ],
        [
          "threat score",
          threat === undefined ? NP : String(threat),
          "derived",
          "Threat score",
        ],
      ]),
    );
    out.push(
      occurrence({
        id: oid,
        code: codeOf("OC"),
        parentId: v.id,
        type: "Population",
        scientific: w.species,
        common: w.common,
        flora: true,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: `Plant diversity: weed, ${w.cover}% cover (rating ${weedCoverRating({ coverPct: w.cover, fewerThanTen: w.few })})`,
        seq: String(seq),
      }),
    );
    out.push(
      observation({
        id: idOf("ob"),
        code: codeOf("OB"),
        parentId: oid,
        type: "Population",
        name: `${w.species}, plant diversity`,
        scientific: w.species,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: `Weed, ${w.cover}% cover`,
        species: { "Planted/Released": "No" },
        extra: [rows],
      }),
    );
  });

  // Structural diversity A and B: a Community observation per cover type or life form
  const hCom = HOST.obsCom;
  existing(
    "struct diversity a",
    "comments",
    hCom,
    "Observation details",
    "Observation comment",
  );
  existing(
    "struct diversity b",
    "comments",
    hCom,
    "Observation details",
    "Observation comment",
  );
  const community = (
    parentId: string,
    name: string,
    summary: string,
    extra: MetaSection,
  ) =>
    observation({
      id: idOf("ob"),
      code: codeOf("OB"),
      parentId,
      type: "Community",
      name,
      date,
      observers: obs,
      place,
      comment: NP,
      summary,
      extra: [extra],
      drop: ["overstorey"],
    });
  v.groundCover.forEach((c) =>
    out.push(
      community(
        v.id,
        `Ground cover, ${c.type.toLowerCase()}`,
        `Structural diversity A: ${c.pct}%`,
        bcmSection(
          "bcmStructA",
          "Structural diversity A",
          bcmRows("struct diversity a", hCom, "Structural diversity A", [
            ["cover types", c.type],
            ["cover", `${c.pct}%`],
          ]),
        ),
      ),
    ),
  );
  v.lifeForms.forEach((c) =>
    out.push(
      community(
        v.id,
        `Plant life form, ${c.type.toLowerCase()}`,
        `Structural diversity B: ${c.pct}%`,
        bcmSection(
          "bcmStructB",
          "Structural diversity B",
          bcmRows("struct diversity b", hCom, "Structural diversity B", [
            ["cover types", c.type],
            ["cover", `${c.pct}%`],
            ["species 1", c.species[0] ?? NP, undefined, "Species 1"],
            ["species 2", c.species[1] ?? NP, undefined, "Species 2"],
            ["species 3", c.species[2] ?? NP, undefined, "Species 3"],
            [
              "few individuals <10",
              yn(!!c.few),
              "yesno",
              "Fewer than 10 individuals",
            ],
          ]),
        ),
      ),
    ),
  );

  // Tree health: an Individual occurrence and observation per tree, and the fallen logs
  const hTree = HOST.obsInd;
  existing(
    "tree health",
    "species",
    HOST.occInd,
    "Occurrence details",
    "NSX code & species",
  );
  existing(
    "tree health",
    "comments",
    hTree,
    "Observation details",
    "Observation comment",
  );
  v.trees.forEach((t, i) => {
    const oid = idOf("oc");
    const rows = bcmSection(
      "bcmTree",
      "Tree health",
      bcmRows("tree health", hTree, "Tree health", [
        [
          "tree type",
          { T: "Tree", M: "Mallee", S: "Shrub", O: "Other" }[t.type],
          undefined,
          "Tree type",
        ],
        ["dead", yn(t.dead), "yesno", "Dead"],
        ["trunks", String(t.trunks), "number", "Trunks"],
        ["distance", t.distance, undefined, "Distance (m)"],
        ["bearing", t.bearing, undefined, "Bearing (degrees)"],
        ["GBH", String(t.gbh), "number", "GBH (cm)"],
        ["dieback %", `${t.diebackPct}%`, undefined, "Dieback"],
        [
          "# mistletoe clumps",
          String(t.mistletoeClumps),
          "number",
          "Mistletoe clumps",
        ],
        ["% canopy", `${t.canopyPct}%`, undefined, "Canopy"],
        ["% leaf damage", `${t.leafDamagePct}%`, undefined, "Leaf damage"],
        ["hollows", yn(t.hollows), "yesno", "Hollows"],
      ]),
    );
    out.push(
      occurrence({
        id: oid,
        code: codeOf("OC"),
        parentId: v.id,
        type: "Individual",
        scientific: t.species,
        common: t.common,
        nsx: t.nsx,
        flora: true,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: `Tree health: tree ${i + 1} of ${v.trees.length}`,
        seq: String(seq),
      }),
    );
    out.push(
      observation({
        id: idOf("ob"),
        code: codeOf("OB"),
        parentId: oid,
        type: "Individual",
        name: `Tree ${i + 1}, ${t.species}`,
        scientific: t.species,
        date,
        observers: obs,
        place,
        comment: t.comment ?? NP,
        summary: `${t.diebackPct}% dieback, ${t.hollows ? "hollows" : "no hollows"}`,
        species: {},
        extra: [rows],
      }),
    );
  });
  out.push(
    observation({
      id: idOf("ob"),
      code: codeOf("OB"),
      parentId: v.id,
      type: "Community",
      name: "Fallen logs",
      date,
      observers: obs,
      place,
      comment: NP,
      summary: `Tree health: ${v.fallenLogs} fallen logs`,
      extra: [
        bcmSection(
          "bcmLogs",
          "Fallen logs",
          bcmRows("tree health", hCom, "Fallen logs", [
            [
              "no fallen logs",
              String(v.fallenLogs),
              "number",
              "Number of fallen logs",
            ],
          ]),
        ),
      ],
      drop: ["overstorey"],
    }),
  );

  // Ferals
  const hFer = HOST.obsPop;
  existing(
    "ferals",
    "species name (common name)",
    hOcc,
    "Occurrence details",
    "NSX code & species",
  );
  existing("ferals", "count", hFer, "Species", "Number observed");
  v.ferals.forEach((f) => {
    const oid = idOf("oc");
    const rows = bcmSection(
      "bcmFeral",
      "Ferals",
      bcmRows("ferals", hFer, "Ferals", [
        ["active sign", f.sign, undefined, "Active sign"],
        [
          "search radius (m)",
          String(searchRadius),
          "number",
          "Search radius (m)",
        ],
        [
          "search area",
          `${searchAreaHa(searchRadius)} ha`,
          "derived",
          "Search area",
        ],
      ]),
    );
    out.push(
      occurrence({
        id: oid,
        code: codeOf("OC"),
        parentId: v.id,
        type: "Population",
        scientific: f.scientific,
        common: f.species,
        flora: false,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: `Ferals: ${f.species}, ${f.sign.toLowerCase()}`,
        seq: String(seq),
      }),
    );
    out.push(
      observation({
        id: idOf("ob"),
        code: codeOf("OB"),
        parentId: oid,
        type: "Population",
        name: `${f.species}, ${f.sign.toLowerCase()}`,
        scientific: f.scientific,
        date,
        observers: obs,
        place,
        comment: NP,
        summary: `${f.count} active signs`,
        species: {
          "Number observed": String(f.count),
          "Planted/Released": "No",
        },
        extra: [rows],
      }),
    );
  });

  // Fauna species diversity
  existing(
    "fauna sp diversity",
    "species name",
    hOcc,
    "Occurrence details",
    "NSX code & species",
  );
  v.fauna.forEach((f) => {
    const comment = bcmRows("fauna sp diversity", hOcc, "Occurrence details", [
      ["comments", f.comment, "textarea", "Occurrence comment"],
    ])[0];
    const o = occurrence({
      id: idOf("oc"),
      code: codeOf("OC"),
      parentId: v.id,
      type: "Population",
      scientific: f.scientific,
      common: f.common,
      nsx: f.nsx,
      flora: false,
      date,
      observers: obs,
      place,
      comment: comment.value,
      summary: `Fauna species diversity: ${f.common}`,
      seq: String(seq),
    });
    out.push(o);
  });
  return out;
}

// ── The two assessments of the first site ──

const NATIVES_2026: NativeRow[] = [
  {
    species: "Eucalyptus obliqua",
    common: "Messmate Stringybark",
    woody: true,
    total: 21,
    light: 1,
    heavy: 0,
    severe: 0,
    adults: 14,
    juveniles: 2,
    seedlings: 5,
    heights: 3,
  },
  {
    species: "Eucalyptus baxteri",
    common: "Brown Stringybark",
    woody: true,
    total: 6,
    light: 0,
    heavy: 0,
    severe: 0,
    adults: 6,
    juveniles: 0,
    seedlings: 0,
    heights: 1,
  },
  {
    species: "Acacia pycnantha",
    common: "Golden Wattle",
    woody: true,
    total: 25,
    light: 3,
    heavy: 4,
    severe: 1,
    adults: 9,
    juveniles: 4,
    seedlings: 12,
    heights: 2,
    comment: "Browsing on the lower branches.",
  },
  {
    species: "Acacia paradoxa",
    common: "Hedge Wattle",
    woody: true,
    total: 12,
    light: 2,
    heavy: 1,
    severe: 0,
    adults: 8,
    juveniles: 3,
    seedlings: 1,
    heights: 2,
  },
  {
    species: "Xanthorrhoea semiplana",
    common: "Yacca",
    nsx: "P04411",
    woody: false,
    total: 32,
    light: 0,
    heavy: 0,
    severe: 0,
    adults: 32,
    juveniles: 0,
    seedlings: 0,
    heights: 1,
  },
  {
    species: "Dianella revoluta",
    common: "Black-anther Flax-lily",
    woody: false,
    total: 40,
    light: 5,
    heavy: 0,
    severe: 0,
    adults: 40,
    juveniles: 0,
    seedlings: 0,
    heights: 1,
  },
];
const WEEDS_2026: WeedRow[] = [
  {
    species: "Ehrharta calycina",
    common: "Perennial Veldt Grass",
    cover: 18,
    topFive: true,
  },
  {
    species: "Genista monspessulana",
    common: "Montpellier Broom",
    cover: 8,
    topFive: true,
  },
  { species: "Avena barbata", common: "Oat", cover: 12, topFive: true },
  {
    species: "Briza maxima",
    common: "Large Quaking-grass",
    cover: 2,
    few: true,
    topFive: true,
  },
  {
    species: "Hypochaeris radicata",
    common: "Rough Cat's Ear",
    cover: 4,
    topFive: true,
  },
];
const TREES_2026: TreeRow[] = [
  {
    species: "Eucalyptus obliqua",
    common: "Messmate Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "4.2",
    bearing: "15",
    gbh: 215,
    diebackPct: 5,
    mistletoeClumps: 0,
    canopyPct: 95,
    leafDamagePct: 8,
    hollows: true,
  },
  {
    species: "Eucalyptus obliqua",
    common: "Messmate Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "6.8",
    bearing: "40",
    gbh: 188,
    diebackPct: 10,
    mistletoeClumps: 1,
    canopyPct: 90,
    leafDamagePct: 12,
    hollows: false,
  },
  {
    species: "Eucalyptus obliqua",
    common: "Messmate Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "7.5",
    bearing: "72",
    gbh: 152,
    diebackPct: 15,
    mistletoeClumps: 0,
    canopyPct: 85,
    leafDamagePct: 6,
    hollows: false,
  },
  {
    species: "Eucalyptus baxteri",
    common: "Brown Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "9.1",
    bearing: "110",
    gbh: 242,
    diebackPct: 20,
    mistletoeClumps: 2,
    canopyPct: 80,
    leafDamagePct: 18,
    hollows: true,
  },
  {
    species: "Eucalyptus baxteri",
    common: "Brown Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "11.4",
    bearing: "135",
    gbh: 96,
    diebackPct: 30,
    mistletoeClumps: 3,
    canopyPct: 70,
    leafDamagePct: 22,
    hollows: false,
  },
  {
    species: "Eucalyptus obliqua",
    common: "Messmate Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "12.0",
    bearing: "160",
    gbh: 131,
    diebackPct: 5,
    mistletoeClumps: 0,
    canopyPct: 95,
    leafDamagePct: 4,
    hollows: false,
  },
  {
    species: "Eucalyptus leucoxylon",
    common: "South Australian Blue Gum",
    nsx: "P01937",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 2,
    distance: "14.6",
    bearing: "205",
    gbh: 176,
    diebackPct: 40,
    mistletoeClumps: 4,
    canopyPct: 60,
    leafDamagePct: 30,
    hollows: true,
  },
  {
    species: "Eucalyptus obliqua",
    common: "Messmate Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "15.3",
    bearing: "240",
    gbh: 207,
    diebackPct: 10,
    mistletoeClumps: 1,
    canopyPct: 90,
    leafDamagePct: 9,
    hollows: true,
  },
  {
    species: "Eucalyptus baxteri",
    common: "Brown Stringybark",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "17.9",
    bearing: "275",
    gbh: 62,
    diebackPct: 55,
    mistletoeClumps: 6,
    canopyPct: 45,
    leafDamagePct: 35,
    hollows: false,
    comment: "Crown thinning on the western side.",
  },
  {
    species: "Eucalyptus leucoxylon",
    common: "South Australian Blue Gum",
    nsx: "P01937",
    type: "T",
    eucalypt: true,
    dead: false,
    trunks: 1,
    distance: "19.2",
    bearing: "320",
    gbh: 124,
    diebackPct: 15,
    mistletoeClumps: 2,
    canopyPct: 85,
    leafDamagePct: 14,
    hollows: false,
  },
];

const VISIT_2026: VisitData = {
  n: 2,
  id: "bcm-vu2",
  code: "VU00602",
  date: "2026-10-14",
  seq: "2/2",
  observers: OBSERVERS_2026,
  summary: "Second assessment of the quadrat",
  comment: "Fine and still, 12 to 21 degrees.",
  tallest: "Eucalyptus obliqua (major component) | Eucalyptus baxteri",
  emergent: "Eucalyptus leucoxylon",
  redAlert: [
    {
      species: "Genista monspessulana",
      common: "Montpellier Broom",
      inSite: true,
      inBushland: true,
      other: true,
      comment: "Seedlings along the western fence line.",
    },
    {
      species: "Erica lusitanica",
      common: "Spanish Heath",
      inSite: false,
      inBushland: true,
      other: false,
    },
  ],
  natives: NATIVES_2026,
  weeds: WEEDS_2026,
  groundCover: [
    { type: "Litter", pct: 40 },
    { type: "Rock", pct: 2 },
    { type: "Native plants", pct: 30 },
    { type: "Exotic plants", pct: 8 },
    { type: "Bare ground", pct: 6 },
  ],
  lifeForms: [
    {
      type: "Trees > 15m",
      pct: 60,
      species: ["Eucalyptus obliqua", "Eucalyptus baxteri"],
    },
    {
      type: "Shrubs 0.5 - 2m",
      pct: 35,
      species: ["Acacia pycnantha", "Acacia paradoxa"],
    },
    { type: "Forbs", pct: 6, species: ["Dianella revoluta"], few: false },
    { type: "Grasses > 0.2m", pct: 20, species: [] },
    { type: "Ferns", pct: 3, species: [], few: true },
  ],
  trees: TREES_2026,
  fallenLogs: 4,
  ferals: [
    {
      species: "European Red Fox",
      scientific: "Vulpes vulpes",
      sign: "Scat",
      count: 3,
    },
    {
      species: "Feral Cat",
      scientific: "Felis catus",
      sign: "Live animal",
      count: 1,
    },
  ],
  fauna: [
    {
      scientific: "Macropus giganteus",
      common: "Eastern Grey Kangaroo",
      comment: "Three seen within 100 m of the quadrat.",
    },
    {
      scientific: "Tachyglossus aculeatus",
      common: "Short-beaked Echidna",
      nsx: "M01002",
      comment: "One foraging within the quadrat.",
    },
  ],
  photopoints: [
    {
      direction: "NE",
      description:
        "North-east view from the corner stake across the quadrat, bearing 45 degrees.",
      back: "Stringybark canopy, mainly Eucalyptus obliqua",
      mid: "Native shrubs, Acacia pycnantha and Xanthorrhoea semiplana",
      fore: "Litter and native tussock grasses",
    },
    {
      direction: "SE",
      description: "South-east view along the southern edge of the quadrat.",
      back: "Brown Stringybark and shrubs",
      mid: "Dianella revoluta over litter",
      fore: "Perennial Veldt Grass patch",
    },
  ],
};

const VISIT_2023: VisitData = {
  ...VISIT_2026,
  n: 1,
  id: "bcm-vu1",
  code: "VU00601",
  date: "2023-10-12",
  seq: "1/2",
  observers: OBSERVERS_2023,
  summary: "First assessment of the quadrat",
  comment: "Overcast, light wind, 10 to 16 degrees.",
  redAlert: [
    {
      species: "Genista monspessulana",
      common: "Montpellier Broom",
      inSite: true,
      inBushland: true,
      other: true,
    },
  ],
  natives: NATIVES_2026.slice(0, 5).map((n, i) => {
    const adults = Math.max(1, n.adults - 2);
    const seedlings = Math.max(0, n.seedlings - 2);
    // The total is the three life stages, as the manual's boxes are (page 35), so the percentages grazed are of the same number.
    return {
      ...n,
      adults,
      seedlings,
      total: adults + n.juveniles + seedlings,
      heavy: i === 2 ? 6 : n.heavy,
      severe: i === 2 ? 2 : n.severe,
    };
  }),
  weeds: [
    {
      species: "Ehrharta calycina",
      common: "Perennial Veldt Grass",
      cover: 30,
      topFive: true,
    },
    {
      species: "Genista monspessulana",
      common: "Montpellier Broom",
      cover: 15,
      topFive: true,
    },
    { species: "Avena barbata", common: "Oat", cover: 18, topFive: true },
    {
      species: "Briza maxima",
      common: "Large Quaking-grass",
      cover: 6,
      topFive: true,
    },
    {
      species: "Hypochaeris radicata",
      common: "Rough Cat's Ear",
      cover: 7,
      topFive: true,
    },
  ],
  groundCover: [
    { type: "Litter", pct: 35 },
    { type: "Rock", pct: 2 },
    { type: "Native plants", pct: 22 },
    { type: "Exotic plants", pct: 20 },
    { type: "Bare ground", pct: 12 },
  ],
  lifeForms: VISIT_2026.lifeForms.map((l) => ({
    ...l,
    pct: Math.max(1, l.pct - 4),
  })),
  trees: TREES_2026.map((t, i) => ({
    ...t,
    diebackPct: Math.max(0, t.diebackPct - 5),
    canopyPct: Math.min(100, t.canopyPct + 5),
    leafDamagePct: Math.max(0, t.leafDamagePct - 4),
    mistletoeClumps: Math.max(0, t.mistletoeClumps - (i % 3 === 0 ? 1 : 0)),
  })),
  fallenLogs: 3,
  ferals: [
    {
      species: "European Red Fox",
      scientific: "Vulpes vulpes",
      sign: "Scat",
      count: 5,
    },
  ],
  fauna: [
    {
      scientific: "Macropus giganteus",
      common: "Eastern Grey Kangaroo",
      comment: "Two seen within 100 m of the quadrat.",
    },
  ],
  photopoints: [VISIT_2026.photopoints[0]],
};

// ── The records ──

const artefacts: SurveyArtefact[] = [];
const siteA = site({
  id: "bcm-su1",
  code: "SU00601",
  name: "MYL-STEI-A-1",
  place: SITE_A,
  description:
    "Stringybark woodland remnant on a lower slope, a 30 x 30 m quadrat marked at its north-west corner.",
  property: "Stringybark remnant, Mylor",
  locationNotes:
    "Quadrat is marked by a star picket at the north-west corner and a steel disc at the photopoint.",
  notes: "Permanent quadrat, set up for the 2023 baseline assessment.",
  community: COMMUNITY,
  corner: "North-west",
  contact: "Lana Steiner (landholder)",
  directions: {
    property:
      "Through the main gate off the sealed road, then follow the farm track to the bushland gate.",
    bushland:
      "From the bushland gate, follow the fence line north for about 200 m.",
    site: "Park at the fence corner. The quadrat's north-west star picket is 40 m east, in the woodland.",
  },
  representative: "Dominant",
});
const siteB = site({
  id: "bcm-su2",
  code: "SU00602",
  name: "MYL-STEI-B-1",
  place: { lat: -35.0064, lon: 138.7191 },
  description:
    "A second stringybark patch on the same property, set up to be assessed in 2026.",
  property: "Stringybark remnant, Mylor",
  locationNotes: NP,
  notes: NP,
  community: COMMUNITY,
  corner: "North-west",
  contact: "Lana Steiner (landholder)",
  directions: { property: NP, bushland: NP, site: NP },
  representative: NP,
});

const nonBioticA = nonBiotic({
  id: "bcm-nb1",
  code: "OB00601",
  parentId: siteA.id,
  place: SITE_A,
  date: "2023-10-12",
  observers: OBSERVERS_2023,
});
const records: SurveyRecord[] = [
  siteA,
  nonBioticA,
  ...managementEvents(siteA.id, 1, SITE_A),
  ...visitRecords(siteA, VISIT_2023, artefacts),
  ...visitRecords(siteA, VISIT_2026, artefacts),
  siteB,
];

export const bcmSeed: ProjectSeed = {
  meta: {
    id: BCM_PROJECT_ID,
    code: "BD-5201",
    publisher: "Department for Environment and Water",
    objectPrefix: "BCM",
    contributor: "Olivia Wyatt",
  },
  project: {
    details,
    collection,
    restrictions: initialRestrictions(),
    status: "Active",
  },
  records,
  artefacts,
};

/** The twelve scores of each assessment, for the lab's own summary. */
export const BCM_VISIT_COUNTS = {
  sites: 2,
  visits: 2,
  records: records.length,
};
