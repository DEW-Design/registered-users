// A mock BCM project with one Site, drawn the way the BCM application's Monitoring Site Detail form draws it.
//
// The job: the second version of the BCM lab. The first (bcm-project) put every sheet row where the concept sheet says it goes and named the
// sections in the product's words. This one takes the manual's screenshots of the Monitoring Site Detail form (Bushland Condition Monitoring
// Data Entry Manual, pages 23 to 27) as the content and the heading hierarchy, and the concept sheet (BCMConceptsinBiodata.xlsx) as the list of
// fields to draw. Site only: the assessment, its indicator tabs and the scores are not here.
//
// How the manual's hierarchy becomes the product's:
//   The form's header (Site Name, BCM Region, Community, Weed threat region)    -> the Site's first accordion, "Monitoring Site Detail"
//   A tab of the form (Site Details, Site Selection Method, Property Details)   -> an accordion of the Site, titled as the tab
//   A bold group heading inside a tab (Bushland Property, Quadrat Design)       -> an accordion titled as the group, in the screenshot's order
//   Location Notes + Location of Corner Stake                                   -> one "Location Information" accordion, Location Comment last
//   A tab with no group headings (Site Selection Method, Property Details)      -> one accordion, titled as the tab
//   Landform & Soil (the sheet: "non-biotic observations under event-site")      -> a Non-biotic observation under the Site, same rule for its groups
//   Management & Disturbance (1:many, with dates)                               -> an accordion of the Site; each event type is added to it as needed
// The product has no group heading inside an accordion, so a group is an accordion of its own, named as the group. The Landform & Soil groups still
// carry their tab's name ("Landform & Soil: Rock Types"); the designer has so far renamed only the Site's groups (Bushland Property, Quadrat Design).
//
// Fields. Only fields of the sheet are drawn (`sheetOnly` throws on any other), and a field the sheet marks "not needed" or "archive" is refused:
// Data entry officer, Data entry date, NRM region, CAP region, CAP asset and LGA/Council (not needed), and Property type and Access instructions
// (archive). A field marked "?" is drawn (Hundred, Nearest town, Parcel ID, Road name and the others). Names are the manual's own. The manual's
// Location method details box is not a row of the sheet and is not drawn. The form's Site Name and the Site ID are the product's own name and
// identifier for a Site, and Project and Organisation are the project's: they are not sheet rows and are not drawn as BCM fields.
//
// Values. The people are the placeholder cast. A value the manual's screenshots show (the slope band, the soil texture, 10 m at 45 degrees, a 30 x 30 m
// quadrat, Dominant for "Quadrat representative of") is used; the soil colour is left "Not provided" because the manual says the soil colour list is
// awaiting confirmation. The others are illustrative, as in the first version, and the BCM's code tables are in neither the sheet nor the manual.
//
// Visits. The two Visits of the first version sit under the Site, each with its own details, a Monitoring Purposes accordion (up to three, added one at a time), a Within Assessment
// Property accordion (the BCM's structural formation, with a reviewer's choice between the BCM's own form and the proposed one) and the sheet's Photopoint fields in the Photopoint
// accordion; the assessment's other tabs are added one accordion at a time. Each Visit has two plant occurrences, so its Dominant and Emergent species lists have species to choose from.
//
// Shared (CONTRACTS 5.4): the product page /pages/bcm-site and the lab /proto/bcm-project both read this file; it imports nothing from app/proto.

import type { ProjectSeed } from "@/app/pages/project-detail/project-seed";
import {
  eventSections,
  observationSections,
  occurrenceSections,
  type MetaRow,
  type MetaSection,
  type SurveyRecord,
  IS_RED_ALERT_WEED,
} from "@/app/pages/project-detail/survey-data";
import { COMMUNITIES } from "@/app/pages/project-detail/site-scores/vegetation-condition";
import {
  serializeContacts,
  type PropertyContact,
} from "@/app/pages/project-detail/property-contacts";
import {
  serializeEvents,
  type ManagementEvent,
} from "@/app/pages/project-detail/management-events";
import {
  serializePurposes,
  type MonitoringGroup,
} from "@/app/pages/project-detail/monitoring-purposes";
import {
  serializeSpeciesList,
  type ListedSpecies,
} from "@/app/pages/project-detail/species-list";
import { weedThreat } from "@/app/pages/project-detail/site-scores/vegetation-condition";
import { bcmSeed } from "@/app/pages/_shared/bcm/bcm-seed";
import { sheetOnly, type Entry } from "@/app/pages/_shared/bcm/bcm-rows";

export const BCM_SITE_PROJECT_ID = "bcm-site-stringybark";
const NP = "Not provided";
const REGION = "Southern Mount Lofty Ranges";
const COMMUNITY =
  COMMUNITIES.find((c) => c.name.startsWith("SMLR 2 "))?.name ?? NP;
const PLACE = { lat: -35.0012, lon: 138.7126 };

/** The property's contacts: the placeholder cast with example.com addresses (CONTRACTS 0.3). Every other field of the BCM's Property Contact form is empty ("Not provided" in edit mode). */
const person = (id: string, p: Partial<PropertyContact>): PropertyContact => ({
  id,
  firstName: "",
  lastName: "",
  organisation: "",
  position: "",
  street: "",
  poBox: "",
  city: "",
  state: "",
  postcode: "",
  phoneAh: "",
  phoneBh: "",
  mobile: "",
  email1: "",
  email2: "",
  notes: "",
  ...p,
});
const CONTACTS = serializeContacts([
  person("pc-1", {
    firstName: "Lana",
    lastName: "Steiner",
    position: "Landholder",
    city: "Mylor",
    state: "SA",
    email1: "lana.steiner@example.com",
  }),
  person("pc-2", {
    firstName: "Maya",
    lastName: "Dewitt",
    email1: "maya.dewitt@example.com",
  }),
]);
/** The site's Management & Disturbance events, each added as it was needed (the Date From, Date To and comments of the form's tab). */
const event = (
  n: number,
  eventType: string,
  dateFrom: string,
  dateTo: string,
  comments: string,
): ManagementEvent => ({
  id: `me-${n}`,
  eventType,
  dateFrom,
  dateTo,
  comments,
});
const EVENTS = serializeEvents([
  event(
    1,
    "Domestic stock grazing",
    "2012-03-01",
    "2018-06-30",
    "Sheep grazed the western boundary of the remnant.",
  ),
  event(
    2,
    "Fire",
    "2021-04-12",
    "2021-04-12",
    "Prescribed autumn burn of the lower slope.",
  ),
]);
const SITE = "bcm-site-su1";

/** An accordion of the Site: one group of the manual's form, every row a field of the sheet. */
const sectionOf = (
  category: string,
  id: string,
  title: string,
  entries: Entry[],
  withMap = false,
): MetaSection => ({
  id,
  title,
  ...(withMap ? { withMap: true } : {}),
  rows: sheetOnly(category, entries),
});
const section = (
  id: string,
  title: string,
  entries: Entry[],
  withMap = false,
): MetaSection => sectionOf("site", id, title, entries, withMap);

const point = (id: string) => ({
  method: "coordinates" as const,
  boundary: {
    id: `pt-${id}`,
    kind: "circle" as const,
    center: [PLACE.lat, PLACE.lon] as [number, number],
    radiusKm: 0.01,
  },
});

// ── The Site: the form's header and its Site Details, Site Selection Method and Property Details tabs ──

const siteSections: MetaSection[] = [
  {
    // The form's header. The Site ID and Site name are the product's own for a Site; the rest are sheet fields.
    id: "monitoring",
    title: "Monitoring Site Detail",
    rows: [
      { label: "ID", value: "SU00601", type: "system" },
      {
        label: "Site Name",
        term: "locality",
        value: "MYL-STEI-A-1",
        type: "text",
      },
      ...sheetOnly("site", [
        ["BCM region", REGION, undefined, "BCM Region"],
        ["community", COMMUNITY, undefined, "Community"],
        ["weed threat region", REGION, undefined, "Weed Threat Region"],
      ]),
    ],
  },
  // Site Details tab
  section("bushland", "Bushland Property", [
    ["parcelid", NP, undefined, "Parcel ID"],
    ["road name", NP, undefined, "Road Name"],
    ["nearest town", "Mylor", undefined, "Nearest Town"],
    ["hundred", NP, undefined, "Hundred"],
  ]),
  // The manual's Location Notes and Location of Corner Stake groups are one accordion, as the product's Location Information is: the map and
  // coordinates, the datum, and the Location Comment (the sheet's "location notes") as its last row.
  section(
    "location",
    "Location Information",
    [
      ["datum", "GDA2020", "vocab", "Datum"],
      [
        "location notes",
        "Quadrat is marked by a star picket at the north-west corner and a steel disc at the photopoint.",
        "textarea",
        "Location Comment",
      ],
    ],
    true,
  ),
  section("quadrat", "Quadrat Design", [
    ["corner stake", "North-west", undefined, "Corner Stake in"],
    ["dimensions x (m)", "30 \u00d7 30 m", "dimensions", "Dimensions"],
    ["orientation", "NSEW", undefined, "Orientation"],
    ["side 1 long", NP, undefined, "Side 1 (Long)"],
    ["side 2 short", NP, undefined, "Side 2 (Short)"],
    ["photopoint (m)", "10", "number", "Photo Point (m)"],
    ["photopoint (deg)", "45", "number", "Photo Point (deg)"],
  ]),
  // Site Selection Method tab
  section("selection", "Site Selection Method", [
    ["selection method", NP, undefined, "Selection method"],
    ["stratification 1to4 selected", NP, undefined, "Stratified by"],
    [
      "quadrat representative of",
      "Dominant",
      undefined,
      "Quadrat Representative of",
    ],
    ["to approximate distance of", NP, undefined, "to approximate distance of"],
  ]),
  // Property Details tab
  section("property", "Property Details", [
    [
      "property name",
      "Stringybark remnant, Mylor",
      undefined,
      "Specific Property Details",
    ],
    ["property contacts", CONTACTS, "contacts", "Property Contacts"],
    [
      "property locations (directions by road)",
      "Through the main gate off the sealed road, then follow the farm track to the bushland gate.",
      "textarea",
      "Property Location (Directions by Road)",
    ],
    [
      "bushland location (directions by road)",
      "From the bushland gate, follow the fence line north for about 200 m.",
      "textarea",
      "Bushland Location (Directions from Road)",
    ],
    [
      "site location (directions from car)",
      "Park at the fence corner. The quadrat's north-west star picket is 40 m east, in the woodland.",
      "textarea",
      "Site Location (Directions from Car)",
    ],
  ]),
  // Management & Disturbance tab: an accordion of the Site, not a Custom event per event. Each event type is added when needed.
  section("management", "Management & Disturbance", [
    ["management and disturbance event type", EVENTS, "events", "Event Types"],
  ]),
];

const site: SurveyRecord = {
  id: SITE,
  code: "SU00601",
  kind: "event",
  type: "Site",
  name: "MYL-STEI-A-1",
  parentId: null,
  date: "2023-09-01",
  lat: PLACE.lat,
  lon: PLACE.lon,
  location: {
    method: "map",
    boundary: {
      id: `site-${SITE}`,
      kind: "circle",
      center: [PLACE.lat, PLACE.lon],
      radiusKm: 0.03,
    },
  },
  summary: COMMUNITY,
  sections: siteSections,
};

// ── The Landform & Soil tab: the sheet's "non-biotic observations under event-site" ──

const landformAndSoil: SurveyRecord = {
  id: "bcm-site-nb1",
  code: "OB00601",
  kind: "observation",
  type: "Non-biotic",
  name: "Landform & Soil",
  parentId: SITE,
  date: "2023-10-12",
  lat: PLACE.lat,
  lon: PLACE.lon,
  summary: "Moderately Steep 5 - 20 deg, Clay loam",
  location: point("nb1"),
  sections: [
    section("landForm", "Landform & Soil: Land Form", [
      ["slope", "Moderately Steep 5 - 20 deg", undefined, "Slope"],
      ["landform", "Lower slope", undefined, "Main Land Form"],
      ["aspect", "North-east", undefined, "Aspect"],
    ]),
    section("rockTypes", "Landform & Soil: Rock Types", [
      ["outcropping", "0", "number", "Outcropping (%)"],
      ["strew", "0", "number", "Strew (%)"],
      ["main rock type", "Sandstone", undefined, "Main Rock Type"],
    ]),
    section("soils", "Landform & Soil: Soils", [
      ["soil type", "Clay loam", undefined, "Soil type"],
      // The manual's screenshot reads "Awaiting confirmation of Soil Colours": the list is not settled, so no value is made up.
      ["soil colour", NP, undefined, "Soil Colour"],
    ]),
    section("landscape", "Landform & Soil: Landscape Description", [
      [
        "landscape description",
        "Gently sloping woodland on a north-east facing lower slope.",
        "textarea",
        "Landscape Description",
      ],
    ]),
    section("notes", "Landform & Soil: Notes", [
      [
        "notes",
        "Permanent quadrat, set up for the 2023 baseline assessment.",
        "textarea",
        "Notes",
      ],
    ]),
  ],
};

// ── The Visits: the BCM monitoring assessments of the Site, one per year (the first version's two, unchanged) ──
//
// Added accordion by accordion. So far a Visit has its own details (the product's event sections, as in the first version) and Monitoring Purposes. The assessment's other tabs
// (Land Deg Risk, Photo Point, Description, Red Alert Weeds and the rest) are not drawn yet.

const purposes = (...names: string[]): string =>
  serializePurposes(
    names.map((purpose, i): MonitoringGroup => ({
      id: `mp-${i + 1}`,
      purpose,
      action: "",
      details: "",
    })),
  );

/**
 * The Photopoint fields of the sheet ("photopoint" under "visit"), after the product's own three (marker present, disc number, direction). The type of each is the sheet's own
 * "vocab or data type" column: text, y/n, value (a number) and image. The sheet gives no unit for a distance or a height, so none is drawn. Image is the artefact of the sheet,
 * added from the file picker as Voucher images are. The values are illustrative: a field the manual and the sheet do not give a value for is left "Not provided".
 */
const photopointRows = (v: {
  cameraLocation: string;
  isStake: string;
  distance: string;
  heightCamera: string;
  heightSighter: string;
  zone: string;
  datum: string;
  general: string;
  images: string[];
}): MetaRow[] =>
  sheetOnly("photopoint", [
    ["camera location", v.cameraLocation, "text"],
    ["is stake?", v.isStake, "yesno"],
    ["distance", v.distance, "number"],
    ["height camera post", v.heightCamera, "number"],
    ["height sighter post", v.heightSighter, "number"],
    ["easting", NP, "number"],
    ["northing", NP, "number"],
    ["zone", v.zone, "number"],
    ["datum", v.datum, "text"],
    ["general description", v.general, "textarea"],
    ["back left description", NP, "textarea"],
    ["back centre description", NP, "textarea"],
    ["back right description", NP, "textarea"],
    ["mid left description", NP, "textarea"],
    ["mid centre description", NP, "textarea"],
    ["mid right description", NP, "textarea"],
    ["fore left description", NP, "textarea"],
    ["fore centre description", NP, "textarea"],
    ["fore right description", NP, "textarea"],
    [
      "image",
      v.images.length ? JSON.stringify(v.images) : "None recorded",
      "images",
      "Image",
    ],
  ]);

const NO_PHOTOPOINT_DETAIL = {
  cameraLocation: NP,
  isStake: NP,
  distance: NP,
  heightCamera: NP,
  heightSighter: NP,
  zone: NP,
  datum: NP,
  general: NP,
  images: [] as string[],
};

/**
 * The lists of the "Within Assessment Property" accordion, as the designer gave them (screenshots of the BCM's tables, 6 Dec 2026): CLS_Struct_Form's STRUCT_FORM, its
 * CLS_CANOPY_DENSITY (1 to 5) and its LF_HEIGHT (1 to 16). The two codes are all the screenshots give: what a code means is not known, so the dropdowns offer the codes.
 */
const STRUCT_FORMS = [
  "(Tussock) Grassland",
  "Closed (tussock) grassland",
  "Closed fernland",
  "Closed forest",
  "Closed herbland",
  "Closed hummock grassland",
  "Closed low mallee",
  "Closed mallee",
  "Closed mat plants",
  "Closed sedgeland",
  "Closed shrubland",
  "Fernland",
  "Herbland",
  "Hummock grassland",
  "Low closed forest",
  "Low closed shrubland",
  "Low mallee",
  "Low open forest",
  "Low open shrubland",
  "Low open woodland",
  "Low shrubland",
  "Low very open shrubland",
  "Low woodland",
  "Mallee",
  "Mat plants",
  "Not defined",
  "Open (tussock) grassland",
  "Open fernland",
  "Open forest",
  "Open herbland",
  "Open hummock grassland",
  "Open low mallee",
  "Open mallee",
  "Open mat plants",
  "Open sedgeland",
  "Open shrubland",
  "Open woodland",
  "Sedgeland",
  "Shrubland",
  "Tall closed forest",
  "Tall closed shrubland",
  "Tall open forest",
  "Tall open shrubland",
  "Tall open woodland",
  "Tall shrubland",
  "Tall very open shrubland",
  "Tall woodland",
  "Very low closed forest",
  "Very low open forest",
  "Very low open woodland",
  "Very low woodland",
  "Very open (tussock) grassland",
  "Very open fernland",
  "Very open herbland",
  "Very open hummock grassland",
  "Very open low mallee",
  "Very open mallee",
  "Very open mat plants",
  "Very open sedgeland",
  "Very open shrubland",
  "Woodland",
];
const LIFE_FORM_HEIGHTS = Array.from({ length: 16 }, (_, i) => String(i + 1));
const CANOPY_DENSITIES = Array.from({ length: 5 }, (_, i) => String(i + 1));

/** The Visit's plant occurrences: the species its Dominant and Emergent species lists are chosen from (the visit's own Occurrence records, named by their species). */
const plantOccurrence = (
  n: number,
  visit: string,
  date: string,
  observers: string[],
  nsx: string,
  scientific: string,
  commonName?: string,
  summary = "Recorded in the quadrat",
): SurveyRecord => ({
  id: `bcm-site-oc${n}`,
  code: `OC0060${n}`,
  kind: "occurrence",
  type: "Population",
  name: scientific,
  scientificName: scientific,
  group: "Plant",
  ...(commonName ? { commonName } : {}),
  parentId: visit,
  date,
  lat: PLACE.lat,
  lon: PLACE.lon,
  summary,
  location: point(`oc${n}`),
  sections: occurrenceSections({
    code: `OC0060${n}`,
    name: scientific,
    description: NP,
    comment: NP,
    type: "Population",
    legacy: NP,
    seq: String(n),
    taxonomicType: "Flora",
    nsx,
    status: "Present",
    startDate: date,
    endDate: NP,
    duration: NP,
    dateAccuracy: "D",
    observers,
    lat: PLACE.lat,
    lon: PLACE.lon,
    locationComment: NP,
  }),
});

/**
 * A red alert weed of a visit: a Population occurrence of the species with a Population observation under it that has the "Red alert weeds" accordion (the sheet's "population occurrence"
 * and "population occurrence - observation" rows of the category "red alert weeds": In site, In bushland, Other parts of the property, and Comments). The Visit's Red Alert Weeds table is
 * worked out from these (red-alert-weeds.tsx). Mock data: the species are the BCM form's own sample (the designer's screenshot, and the first version of the lab's two).
 */
interface Weed {
  scientific: string;
  common: string;
  inSite: boolean;
  inBushland: boolean;
  other: boolean;
  comments?: string;
}
const yesNo = (v: boolean) => (v ? "Yes" : "No");
const redAlertWeeds = (
  firstN: number,
  visit: string,
  date: string,
  observers: string[],
  weeds: Weed[],
): SurveyRecord[] =>
  weeds.flatMap((w, i) => {
    const n = firstN + i;
    const occurrence = plantOccurrence(
      n,
      visit,
      date,
      observers,
      w.scientific,
      w.scientific,
      w.common,
      "Red alert weed",
    );
    const base = observationSections({
      code: `OB0060${n}`,
      name: w.scientific,
      description: NP,
      comment: NP,
      type: "Population",
      startDate: date,
      endDate: NP,
      duration: NP,
      dateAccuracy: "D",
      observers,
      lat: PLACE.lat,
      lon: PLACE.lon,
      locationComment: NP,
    });
    const answers = sectionOf(
      "red alert weeds",
      "redAlertWeeds",
      "Red alert weeds",
      [
        ["is red alert weed", "Yes", "yesno", IS_RED_ALERT_WEED],
        ["in site presence", yesNo(w.inSite), "yesno", "In site"],
        ["in bushland", yesNo(w.inBushland), "yesno", "In bushland"],
        ["other parts", yesNo(w.other), "yesno", "Other parts of the property"],
        ["comments", w.comments ?? NP, "textarea", "Comments"],
      ],
    );
    const at = base.findIndex((x) => x.id === "details") + 1;
    const observation: SurveyRecord = {
      id: `bcm-site-ob${n}`,
      code: `OB0060${n}`,
      kind: "observation",
      type: "Population",
      name: w.scientific,
      scientificName: w.scientific,
      parentId: occurrence.id,
      date,
      lat: PLACE.lat,
      lon: PLACE.lon,
      summary: `Red alert weeds: ${w.inSite ? "in the quadrat" : "outside the quadrat"}`,
      location: point(`ob${n}`),
      sections: [...base.slice(0, at), answers, ...base.slice(at)],
    };
    return [occurrence, observation];
  });

/**
 * A plant of a visit's Plant Diversity tab (the sheet's category "plant diversity", the manual's pages 33 to 36): a Population occurrence of the species with a Population observation under it that has a
 * "Plant diversity" section of the sheet's rows (Weed or native, Species comment; a weed's Fewer than 10 plants, Weed cover, Among the five most abundant weeds and Threat score; a native's grazing counts and
 * shares, Life stages grazed, numbers of adults, juveniles and seedlings, Distinct height classes), and, in the observation's own Species section, Number observed (the grazing Total) and Planted/Released.
 * A weed's Threat score is read from the product's BCM weed list for the Site's region, never typed; a share is worked out from its count and the total. The Plant Diversity table and the Visit scores are
 * worked out from these. Mock data: the species and the counts are the BCM form's own sample (the designer's screenshot, from another site and date); a figure the sample does not give is left out.
 */
interface NativePlant {
  species: string;
  common?: string;
  /** The NSX code, where the species is in the NSX list. */
  nsx?: string;
  /** Association dominance on the observation: how the species is placed in the vegetation. The Tallest species row pulls the Dominant ones. */
  dominance?: string;
  total?: number;
  light?: number;
  heavy?: number;
  severe?: number;
  stages?: string;
  adults?: number;
  juveniles?: number;
  seedlings?: number;
  heights?: number;
}
interface WeedPlant {
  species: string;
  common?: string;
  cover?: number;
  few?: boolean;
  topFive?: boolean;
}
const share = (count: number, total: number) =>
  total > 0 ? `${Math.round((count / total) * 1000) / 10}%` : NP;
const plantDiversity = (
  firstN: number,
  visit: string,
  date: string,
  observers: string[],
  natives: NativePlant[],
  weeds: WeedPlant[],
): SurveyRecord[] =>
  [
    ...natives.map((p) => ({ weed: false as const, p })),
    ...weeds.map((p) => ({ weed: true as const, p })),
  ].flatMap((entry, i) => {
    const n = firstN + i;
    const species = entry.p.species;
    const occurrence = plantOccurrence(
      n,
      visit,
      date,
      observers,
      (entry.p as NativePlant | (WeedPlant & { nsx?: string })).nsx ?? species,
      species,
      (entry.p as NativePlant).common,
      "Plant diversity",
    );
    const nat = entry.weed ? undefined : (entry.p as NativePlant);
    const wd = entry.weed ? (entry.p as WeedPlant) : undefined;
    const num = (v: number | undefined) =>
      v === undefined ? undefined : String(v);
    const entries: Entry[] = [
      [
        "is weed/native",
        entry.weed ? "Weed" : "Native",
        undefined,
        "Weed or native",
      ],
      ["species comment", NP, "textarea", "Species comment"],
    ];
    if (wd) {
      const threat = weedThreat(species, REGION);
      entries.push(
        ["weed cover <10", yesNo(!!wd.few), "yesno", "Fewer than 10 plants"],
        ["weed % cover", num(wd.cover) ?? NP, "number", "Weed cover"],
        [
          "top five abundant weed Y/N",
          yesNo(!!wd.topFive),
          "yesno",
          "Among the five most abundant weeds",
        ],
        [
          "threat score",
          threat === undefined ? NP : String(threat),
          "system",
          "Threat score",
        ],
      );
    }
    if (nat) {
      const total = nat.total ?? 0;
      const graze = (
        count: number | undefined,
        field: string,
        label: string,
        shareField: string,
        shareLabel: string,
      ) =>
        count === undefined
          ? []
          : ([
              [field, String(count), "number", label],
              [shareField, share(count, total), "system", shareLabel],
            ] as Entry[]);
      entries.push(
        ...graze(
          nat.light,
          "number of light grazing",
          "Number lightly grazed",
          "% light grazing",
          "% lightly grazed",
        ),
        ...graze(
          nat.heavy,
          "number of heavy grazing",
          "Number heavily grazed",
          "% heavy grazing",
          "% heavily grazed",
        ),
        ...graze(
          nat.severe,
          "number of severe grazing",
          "Number severely grazed",
          "% severe grazing",
          "% severely grazed",
        ),
      );
      if (nat.stages)
        entries.push([
          "life stages grazed",
          nat.stages,
          undefined,
          "Life stages grazed",
        ]);
      for (const [field, label, v] of [
        ["number of adults", "Number of adults", nat.adults],
        ["number of juveniles", "Number of juveniles", nat.juveniles],
        ["number of seedlings", "Number of seedlings", nat.seedlings],
        ["distinct height classes", "Distinct height classes", nat.heights],
      ] as [string, string, number | undefined][])
        if (v !== undefined) entries.push([field, String(v), "number", label]);
    }
    const base = observationSections({
      code: `OB0060${n}`,
      name: `${species}, plant diversity`,
      description: NP,
      comment: NP,
      type: "Population",
      species: {
        ...(nat?.total !== undefined
          ? { "Number observed": String(nat.total) }
          : {}),
        // Only a revegetated site flags planting (the manual, page 33): left unrecorded.
        "Planted/Released": NP,
        ...(nat?.dominance ? { "Association dominance": nat.dominance } : {}),
      },
      startDate: date,
      endDate: NP,
      duration: NP,
      dateAccuracy: "D",
      observers,
      lat: PLACE.lat,
      lon: PLACE.lon,
      locationComment: NP,
    });
    const rows = sectionOf(
      "plant diversity",
      "plantDiversity",
      "Plant diversity",
      entries,
    );
    const at = base.findIndex((x) => x.id === "details") + 1;
    const observation: SurveyRecord = {
      id: `bcm-site-ob${n}`,
      code: `OB0060${n}`,
      kind: "observation",
      type: "Population",
      name: `${species}, plant diversity`,
      scientificName: species,
      parentId: occurrence.id,
      date,
      lat: PLACE.lat,
      lon: PLACE.lon,
      summary: entry.weed
        ? `Weed${wd?.cover !== undefined ? `, ${wd.cover}% cover` : ""}`
        : "Native",
      location: point(`ob${n}`),
      sections: [...base.slice(0, at), rows, ...base.slice(at)],
    };
    return [occurrence, observation];
  });

const speciesList = (
  ...entries: { occurrence: string; major?: boolean }[]
): string =>
  serializeSpeciesList(
    entries.map((e, i): ListedSpecies => ({
      id: `sl-${i + 1}`,
      occurrenceId: e.occurrence,
      major: !!e.major,
    })),
  );

/**
 * "Within Assessment Property": the sheet's vegetation structure group of the assessment (vegetation structure, life form of tallest stratum, cover of tallest layer, tallest species,
 * understorey description comment, emergent species), with the reviewer's choice at the top (the designer, 6 Dec 2026). BCM Current is the BCM's own form: the structural formation
 * (CLS_Struct_Form), and the life form and cover of the tallest layer (the table's two codes) as three dropdowns. BCM Proposed replaces those three with the one SA structural formation, since the
 * table gives each formation its life form code and its cover code, so the two need not be asked again (the sheet marks both "use sa structural formation instead?"). The dominant species (the sheet's
 * "tallest species"), the understorey description and the emergent species are in both. SA structural formation is the product's own concept, not a row of the sheet; it offers the same list as the
 * BCM's formations, since that is the only list given. The choice is Scaffold and is never saved (app/_prototype-tools/reviewer-choice.tsx).
 */
const withinAssessment = (v: {
  structure: string;
  lifeForm: string;
  cover: string;
  understorey: string;
  dominant: string;
  emergent: string;
}): MetaSection => {
  const [vegetationStructure, lifeForm, cover] = sheetOnly("assessment", [
    ["vegetation structure", v.structure, "select"],
    ["life form of tallest stratum", v.lifeForm, "select"],
    ["cover of tallest layer", v.cover, "select"],
  ]);
  const [understorey, dominant, emergent] = sheetOnly("assessment", [
    [
      "understorey description comment",
      v.understorey,
      "textarea",
      "Understorey description",
    ],
    ["tallest species", v.dominant, "speciesList", "Dominant species"],
    ["emergent species", v.emergent, "speciesList", "Emergent species"],
  ]);
  const current = (r: MetaRow, options: string[]): MetaRow => ({
    ...r,
    options,
    variant: "current",
  });
  return {
    id: "withinAssessment",
    title: "Within Assessment Property",
    reviewerChoice: {
      id: "bcm-vegetation-structure",
      options: [
        { id: "current", label: "BCM Current" },
        { id: "proposed", label: "BCM Proposed" },
      ],
      initial: "current",
    },
    rows: [
      current(vegetationStructure, STRUCT_FORMS),
      current(lifeForm, LIFE_FORM_HEIGHTS),
      current(cover, CANOPY_DENSITIES),
      {
        label: "SA structural formation",
        value: v.structure,
        type: "select",
        options: STRUCT_FORMS,
        variant: "proposed",
      },
      // BCM Proposed only (the designer, 6 Dec 2026): pulled from the Association dominance of the visit's observations, not picked (species-list.tsx `PulledSpecies`). The value is the dominance it pulls.
      {
        label: "Tallest species",
        value: "Dominant",
        type: "pulledSpecies",
        variant: "proposed",
      },
      dominant,
      emergent,
      // Last (the designer, 6 Dec 2026), after the sheet's own order, which has it before the emergent species.
      understorey,
    ],
  };
};

const visit = (
  n: number,
  date: string,
  observers: string[],
  summary: string,
  comment: string,
  monitoringPurposes: string,
  photopoint: Parameters<typeof photopointRows>[0] = NO_PHOTOPOINT_DETAIL,
  within: Parameters<typeof withinAssessment>[0],
): SurveyRecord => {
  const name = `Assessment ${date.slice(0, 4)}`;
  const code = `VU0060${n}`;
  const details = eventSections({
    type: "Visit",
    code,
    name,
    description: summary,
    sourceId: NP,
    comment,
    seq: `${n}/2`,
    startDate: date,
    endDate: date,
    duration: NP,
    dateAccuracy: "D",
    observers,
    lat: PLACE.lat,
    lon: PLACE.lon,
    dimensions: NP,
    locationComment: NP,
    photopoint: { present: "Yes", disc: NP, direction: "45" },
  });
  // The Photopoint accordion keeps the product's three rows and takes the sheet's after them.
  const withPhotopoint = details.map((s) =>
    s.id === "photopoint"
      ? { ...s, rows: [...(s.rows ?? []), ...photopointRows(photopoint)] }
      : s,
  );
  // Monitoring Purposes follows the visit's own details; Red Alert Weeds follows the Photopoint, as the form's tabs do.
  const at = withPhotopoint.findIndex((s) => s.id === "details") + 1;
  const photopointAt = withPhotopoint.findIndex((s) => s.id === "photopoint");
  // Worked out from the visit's occurrences and their observations, never typed (red-alert-weeds.tsx).
  const redAlertWeedsSection: MetaSection = {
    id: "redAlertWeedsTable",
    title: "Red Alert Weeds",
    rows: [
      // The form's "Data collected?" box (the designer, 6 Dec 2026): not a row of the sheet, asked for by the designer.
      { label: "Data collected?", value: "Yes", type: "yesno" },
      { label: "Red alert weeds", value: "Worked out", type: "redAlertWeeds" },
    ],
  };
  // The Plant Diversity tab follows Red Alert Weeds. Its table is worked out from the visit's plant occurrences and their observations, never typed (plant-diversity.tsx).
  const plantDiversitySection: MetaSection = {
    id: "plantDiversityTable",
    title: "Plant Diversity",
    rows: [
      { label: "Data collected?", value: "Yes", type: "yesno" },
      { label: "Plant diversity", value: "Worked out", type: "plantDiversity" },
    ],
  };
  // The other tabs of the assessment follow Plant Diversity, in the form's order. Each table is worked out from the visit's records (visit-tables.tsx); "Data collected?" is the form's check box for the tab
  // (the manual, pages 37 to 42), not a row of the sheet. The Tree Health tab also asks for the number of fallen logs. The manual gives the Fauna tab no such box.
  const tab = (
    id: string,
    title: string,
    table: string,
    label: string,
    extra: MetaRow[] = [],
    collected = true,
  ): MetaSection => ({
    id,
    title,
    rows: [
      ...(collected
        ? [{ label: "Data collected?", value: "Yes", type: "yesno" as const }]
        : []),
      ...extra,
      { label, value: table, type: "visitTable" },
    ],
  });
  const otherTabs: MetaSection[] = [
    tab(
      "structDiversityA",
      "Structural Diversity A",
      "structA",
      "Ground cover",
    ),
    tab(
      "structDiversityB",
      "Structural Diversity B",
      "structB",
      "Plant life forms",
    ),
    tab("treeHealth", "Tree Health and Habitat", "trees", "Trees", [
      { label: "Fallen logs", value: "fallenLogs", type: "visitFigure" },
    ]),
    tab("ferals", "Ferals", "ferals", "Feral animals"),
    tab(
      "faunaDiversity",
      "Fauna Species Diversity",
      "fauna",
      "Native animals",
      [],
      false,
    ),
  ];
  const monitoring = sectionOf(
    "assessment",
    "monitoringPurposes",
    "Monitoring Purposes",
    [
      [
        "monitoring purposes",
        monitoringPurposes,
        "purposes",
        "Monitoring Purposes",
      ],
    ],
  );
  return {
    id: `bcm-site-vu${n}`,
    code,
    kind: "event",
    type: "Visit",
    name,
    parentId: SITE,
    date,
    lat: PLACE.lat,
    lon: PLACE.lon,
    summary,
    sections: [
      ...withPhotopoint.slice(0, at),
      monitoring,
      withinAssessment(within),
      ...withPhotopoint.slice(at, photopointAt + 1),
      redAlertWeedsSection,
      plantDiversitySection,
      ...otherTabs,
      ...withPhotopoint.slice(photopointAt + 1),
    ],
  };
};

/**
 * The records of the assessment's other tabs, taken from the first lab (bcm-project), where each was built from the sheet's rows of its category and checked against them: Structural diversity A and B
 * (a Community observation per cover type or life form, under the Visit), Tree health (an Individual occurrence and observation per tree, and a Community observation for the fallen logs), Ferals and
 * Fauna species diversity (a Population occurrence each; a feral's observation has the active sign, the count and the search radius and area). They are the first lab's records with their ids and parents
 * moved to this lab's Visits. A worked-out row ("derived" there) is a locked "system" row here, so its edit card shows its value. Red alert weeds and Plant diversity are not taken: this lab builds its own.
 */
const FIRST_LAB_SECTIONS = [
  "bcmStructA",
  "bcmStructB",
  "bcmLogs",
  "bcmTree",
  "bcmFeral",
];
function fromFirstLab(n: number): SurveyRecord[] {
  const own = bcmSeed.records.filter((r) => r.id.startsWith(`bcm-v${n}-`));
  const has = (r: SurveyRecord) =>
    r.kind === "observation" &&
    r.sections.some((x) => FIRST_LAB_SECTIONS.includes(x.id));
  const observations = own.filter(has);
  const parents = new Set(observations.map((r) => r.parentId));
  const picked = [
    ...own.filter(
      (r) =>
        parents.has(r.id) ||
        (r.kind === "occurrence" &&
          r.summary.startsWith("Fauna species diversity")),
    ),
    ...observations,
  ];
  const id = (v: string | null) =>
    v === null
      ? null
      : v === `bcm-vu${n}`
        ? `bcm-site-vu${n}`
        : v.replace(`bcm-v${n}-`, `bcm-site-v${n}-`);
  // A feral's or a fauna species' common name is in the first lab's summary ("Ferals: Red fox, scats", "Fauna species diversity: Echidna"); the occurrence carries it as its own.
  const commonOf = (r: SurveyRecord) => {
    const m = r.summary.match(/^(?:Ferals|Fauna species diversity): ([^,]+)/);
    return r.kind === "occurrence" && m ? { commonName: m[1] } : {};
  };
  return picked.map((r) => ({
    ...r,
    ...commonOf(r),
    id: id(r.id)!,
    parentId: id(r.parentId),
    sections: r.sections.map((s) => ({
      ...s,
      rows: s.rows?.map((row) =>
        row.type === "derived" ? { ...row, type: "system" as const } : row,
      ),
    })),
  }));
}

const records: SurveyRecord[] = [
  site,
  landformAndSoil,
  visit(
    1,
    "2023-10-12",
    ["Olivia Wyatt", "Lana Steiner"],
    "First assessment of the quadrat",
    "Overcast, light wind, 10 to 16 degrees.",
    purposes("Purpose option 1"),
    {
      cameraLocation: "North-west corner stake",
      isStake: "Yes",
      distance: "10",
      heightCamera: "1.5",
      heightSighter: "1.5",
      zone: "54",
      datum: "GDA2020",
      general: "Looking south-east across the quadrat from the corner stake.",
      images: ["photopoint-2023-10-12.jpg"],
    },
    // Woodland: life form 2 and cover 3 in the table's own row.
    {
      structure: "Woodland",
      lifeForm: "2",
      cover: "3",
      understorey: "Sparse native shrubs and herbs under the canopy.",
      dominant: speciesList(
        { occurrence: "bcm-site-oc31", major: true },
        { occurrence: "bcm-site-oc32" },
      ),
      emergent: speciesList({ occurrence: "bcm-site-oc33" }),
    },
  ),
  visit(
    2,
    "2026-10-14",
    ["Olivia Wyatt", "Phoenix Baker", "Maya Dewitt"],
    "Second assessment of the quadrat",
    "Fine and still, 12 to 21 degrees.",
    purposes("Purpose option 1"),
    NO_PHOTOPOINT_DETAIL,
    // Closed forest: life form 2 and cover 1 in the table's own row.
    {
      structure: "Closed forest",
      lifeForm: "2",
      cover: "1",
      understorey: NP,
      dominant: speciesList(
        { occurrence: "bcm-site-oc51", major: true },
        { occurrence: "bcm-site-oc52" },
      ),
      emergent: speciesList({ occurrence: "bcm-site-oc53" }),
    },
  ),
  // The visits' red alert weeds: an occurrence and an observation each.
  ...redAlertWeeds(
    11,
    "bcm-site-vu1",
    "2023-10-12",
    ["Olivia Wyatt", "Lana Steiner"],
    [
      {
        scientific: "Genista monspessulana",
        common: "Montpellier Broom",
        inSite: true,
        inBushland: true,
        other: true,
        comments: "Seedlings along the western fence line.",
      },
      {
        scientific: "Erica lusitanica",
        common: "Spanish Heath",
        inSite: false,
        inBushland: true,
        other: false,
      },
    ],
  ),
  ...redAlertWeeds(
    21,
    "bcm-site-vu2",
    "2026-10-14",
    ["Olivia Wyatt", "Phoenix Baker", "Maya Dewitt"],
    [
      {
        scientific: "Asparagus asparagoides f.",
        common: "Bridal Creeper",
        inSite: true,
        inBushland: true,
        other: false,
      },
      {
        scientific: "Chrysanthemoides monilifera ssp. monilifera",
        common: "Boneseed",
        inSite: true,
        inBushland: true,
        other: false,
      },
      {
        scientific: "Disa bracteata",
        common: "South African Weed Orchid",
        inSite: false,
        inBushland: true,
        other: false,
      },
      {
        scientific: "Olea europaea ssp.",
        common: "Olive",
        inSite: true,
        inBushland: true,
        other: false,
        comments: "Several young plants.",
      },
      {
        scientific: "Oxalis pes-caprae",
        common: "Soursob",
        inSite: true,
        inBushland: true,
        other: false,
      },
      {
        scientific: "Pittosporum undulatum",
        common: "Sweet Pittosporum",
        inSite: false,
        inBushland: false,
        other: true,
      },
    ],
  ),
  // The visits' plant diversity: an occurrence and an observation each. The visit's species lists (Dominant, Emergent) are chosen from these, and the Tallest species row pulls the ones whose
  // observation says Dominant, as the sheet says ("dominance in species list").
  ...plantDiversity(
    31,
    "bcm-site-vu1",
    "2023-10-12",
    ["Olivia Wyatt", "Lana Steiner"],
    [
      {
        species: "Eucalyptus obliqua",
        common: "Messmate Stringybark",
        dominance: "Dominant",
        total: 21,
        light: 1,
        heavy: 0,
        severe: 0,
        stages: "A",
        adults: 14,
        juveniles: 2,
        seedlings: 5,
        heights: 3,
      },
      {
        species: "Eucalyptus baxteri",
        common: "Brown Stringybark",
        dominance: "Dominant",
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
        species: "Eucalyptus leucoxylon",
        nsx: "P01937",
        dominance: "Emergent",
        adults: 3,
        heights: 1,
      },
      {
        species: "Acacia paradoxa",
        common: "Hedge Wattle",
        total: 12,
        light: 2,
        heavy: 1,
        severe: 0,
        stages: "A",
        adults: 6,
        juveniles: 2,
        seedlings: 1,
        heights: 3,
      },
      {
        species: "Acacia pycnantha",
        common: "Golden Wattle",
        adults: 0,
        juveniles: 4,
        seedlings: 1,
        heights: 2,
      },
      {
        species: "Allocasuarina verticillata",
        common: "Drooping Sheoak",
        adults: 1,
        juveniles: 8,
        heights: 2,
      },
    ],
    [
      { species: "Arctotheca calendula", common: "Cape Weed" },
      {
        species: "Asparagus asparagoides f.",
        common: "Bridal Creeper",
        cover: 2,
        topFive: true,
      },
      { species: "Avena barbata", common: "Oat", cover: 4, topFive: true },
    ],
  ),
  ...plantDiversity(
    51,
    "bcm-site-vu2",
    "2026-10-14",
    ["Olivia Wyatt", "Phoenix Baker", "Maya Dewitt"],
    [
      {
        species: "Eucalyptus obliqua",
        common: "Messmate Stringybark",
        dominance: "Dominant",
        total: 21,
        light: 1,
        heavy: 0,
        severe: 0,
        stages: "A",
        adults: 14,
        juveniles: 2,
        seedlings: 5,
        heights: 3,
      },
      {
        species: "Eucalyptus baxteri",
        common: "Brown Stringybark",
        dominance: "Dominant",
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
        species: "Eucalyptus leucoxylon",
        nsx: "P01937",
        dominance: "Emergent",
        adults: 3,
        heights: 1,
      },
      {
        species: "Acacia paradoxa",
        common: "Hedge Wattle",
        total: 10,
        light: 1,
        heavy: 2,
        severe: 1,
        stages: "A, J",
        adults: 5,
        juveniles: 3,
        seedlings: 2,
        heights: 3,
      },
      {
        species: "Acacia pycnantha",
        common: "Golden Wattle",
        adults: 1,
        juveniles: 3,
        seedlings: 1,
        heights: 2,
      },
      {
        species: "Dianella revoluta var. revoluta",
        adults: 1,
        seedlings: 3,
        heights: 2,
      },
    ],
    [
      { species: "Brachypodium distachyon", common: "False Brome" },
      {
        species: "Briza maxima",
        common: "Large Quaking-grass",
        cover: 3,
        topFive: true,
      },
      { species: "Briza minor", common: "Lesser Quaking-grass" },
      {
        species: "Chrysanthemoides monilifera ssp. monilifera",
        common: "Boneseed",
        cover: 0.01,
        few: true,
        topFive: true,
      },
    ],
  ),
  // The remaining tabs of the assessment, as the first lab built them from the sheet (Structural diversity A and B, Tree health and the fallen logs, Ferals, Fauna species diversity).
  ...fromFirstLab(1),
  ...fromFirstLab(2),
];

export const bcmSiteSeed: ProjectSeed = {
  meta: { ...bcmSeed.meta, id: BCM_SITE_PROJECT_ID },
  project: bcmSeed.project,
  records,
  artefacts: [],
};
