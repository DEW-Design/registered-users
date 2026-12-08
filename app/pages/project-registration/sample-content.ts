// Add Project's sample answers, loaded by the Pre-fill sample content switch on the Prototype tools bar
// (app/_prototype-tools/sample-content.ts) so the form can be walked through with stakeholders. Every section that needs
// an answer has one, so Create project works straight away.
//
// It answers the fullest branch of every question (the designer, 10 Nov 2026): a contact whose role is Other, with the
// access each can have; "Other" among the focus areas; a Systematic project that adds each methodology, one of them Other;
// and "Yes, apply restrictions" with every kind offered ticked (an embargo of every type, two species restricted one way
// each, cultural sensitivities, two locations, all records), so every section the form can add is there to see.
//
// Kept honest (CONTRACTS 0.3): the people are the placeholder set (Olivia Wyatt, Phoenix Baker, Lana Steiner, Maya Dewitt)
// with example.com addresses and no phone numbers; the organisation is Birds SA, a real BDBSA partner (ref-domain.md); the
// park, the methodologies and the species come from the build's own lists. No permit number or DOI is given, because one
// would be invented, and the Indigenous Information Authority is named as a placeholder, not as a real body.

import { getLocalTimeZone, parseDate, today } from "@internationalized/date";
import { SA_NATIONAL_PARKS } from "@/app/pages/_shared/map-search/geo";
import { REGISTRATION_SPECIES } from "./data";
import { emptyProjectContact, initialDataCollection, initialProjectDetails, initialRestrictions, type RestrictionTypeKey } from "./types";
import { OTHER_METHODOLOGY } from "./methodology-fields";
import type { FormState } from "./option-2/sections";

export function sampleProjectForm(): FormState {
  const park = SA_NATIONAL_PARKS.find((p) => p.id === "coorong") ?? SA_NATIONAL_PARKS[0];
  const birds = REGISTRATION_SPECIES.filter((s) => s.group === "Bird")
    .slice(0, 2)
    .map((s) => s.id);

  return {
    details: {
      ...initialProjectDetails(),
      shortTitle: "Coorong Wetlands Bird Monitoring",
      sameAsShortTitle: false,
      fullTitle: "Coorong National Park Waterbird and Shorebird Monitoring Program",
      abstract:
        "Seasonal counts of waterbirds and migratory shorebirds at fixed sites across the Coorong, to follow how their numbers and breeding respond to changes in water level and salinity. Volunteers survey each site in spring and autumn, and the results inform water management for the Coorong, Lower Lakes and Murray Mouth.",
      startDate: parseDate("2026-07-01"),
      endDate: parseDate("2029-06-30"),
      dataOwnerType: "organisation",
      dataOwnerOrgName: "Birds SA",
      projectContacts: [
        { ...emptyProjectContact(1), firstName: "Olivia", lastName: "Wyatt", email: "olivia.wyatt@example.com", role: "project-manager", isPrimary: true },
        { ...emptyProjectContact(2), firstName: "Phoenix", lastName: "Baker", email: "phoenix.baker@example.com", role: "field-survey", access: "records" },
        // A role that is not on the list asks what it is, and the card shows the access this person has.
        { ...emptyProjectContact(3), firstName: "Lana", lastName: "Steiner", email: "lana.steiner@example.com", role: "other", roleOther: "Volunteer survey coordinator", access: "view" },
      ],
    },
    collection: {
      ...initialDataCollection(),
      geographicExtent: {
        // Drawn on the map, the picker's first tab, so the form opens there with the area showing. The circle is the one the picker draws when a
        // park is chosen from the list (geo-extent-picker.tsx).
        method: "map",
        boundary: { id: `park-${park.id}`, kind: "circle", center: [park.lat, park.lon], radiusKm: 15, label: park.name },
      },
      targetedSpeciesIds: birds,
      collectionMethods: ["systematic"],
      methodologies: [
        { rid: 1, id: "Bird survey, 500 metre area search", note: "Counted at high tide only, so birds roosting off site at low tide are missed." },
        { rid: 2, id: "Bird survey, 20 minutes, 2 hectare", note: "" },
        // "Other" asks what the methodology is.
        { rid: 3, id: OTHER_METHODOLOGY, other: "Dusk roost count from the shoreline", note: "Weather and light limit how many birds can be counted." },
      ],
    },
    restrictions: {
      ...initialRestrictions(),
      hasRestrictions: true,
      // Add Project offers an embargo and Other restrictions (the designer, 19 Nov 2026); the details of the kinds it does not offer stay below, as the project page's cards read them.
      enabledTypes: new Set<RestrictionTypeKey>(["embargo", "species", "other"]),
      otherRestrictions: "Roost sites of birds that are not yet listed need protection while their status is assessed.",
      // Every embargo type a registered user can pick (Cultural and Sensitivity review are assigned by an admin, 3 Dec 2026), so each one's meaning and the maximum period show. The end date is inside the longest maximum and the shortest.
      embargo: {
        types: ["publication", "landholder"],
        reason: "The counts are being written up for a report, and the roost positions need a partner agency's review before they are released.",
        endDate: today(getLocalTimeZone()).add({ months: 12 }),
      },
      // Species is answered on Add Project, not nominated (1 Dec 2026): the fullest branch is "No", which is a nomination still to be made, so the project page shows its banner. A project that names species of its own
      // (the project page's Species restriction card) keeps them in `species`; this sample names none.
      species: [],
      // Two species of concern, one already restricted statewide and one not, so both statuses and the nomination callout show.
      speciesOfConcern: [REGISTRATION_SPECIES.find((s) => s.alreadySensitive)?.id ?? "", birds[0]].filter(Boolean),
      speciesCovered: "no",
      // First Nations considerations, down the fullest branch: Restricted, with its fields (below). The contact is hidden, so the sample leaves it empty.
      firstNations: "restricted",
      iiaReference: "",
      cultural: {
        authority: "Sample Indigenous Information Authority (placeholder)",
        contact: "",
        justification: "Some sites in this project are of cultural significance, and their positions are held back until the authority agrees to their release.",
        // No expectation: the form no longer asks it for First Nations considerations (3 Dec 2026).
        expectation: null,
      },
      locations: [
        { id: 1, name: "Coorong shorebird roost", expectation: "1km", justification: "A roost used by migratory shorebirds, easily disturbed.", extent: { method: "map", boundary: { id: `park-${park.id}-roost`, kind: "circle", center: [park.lat, park.lon], radiusKm: 5, label: "Coorong shorebird roost" } } },
        { id: 2, name: "Coorong north lagoon roost", expectation: "10km", justification: "A second roost, on the north lagoon.", extent: { method: "map", boundary: { id: `park-${park.id}-north`, kind: "circle", center: [-35.7, 139.1], radiusKm: 3, label: "Coorong north lagoon roost" } } },
      ],
      allRecords: { justification: "The whole project is restricted while it is under review, and a BioData Admin decides what is released.", expectation: "10km" },
    },
  };
}
