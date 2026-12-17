import { localIsoDate } from "@/app/pages/_shared/agreement-status";
import { emptyDlaDraft, oneYearFrom, todayIso, type DlaDraft } from "@/app/pages/_shared/dla/dla-data";

// The request form's sample answers, for the Pre-fill sample content switch on the Prototype tools bar (CONTRACTS 3.14). It answers the fullest branch of the form:
// every field of the requestor, the optional contact number and the critical start date too, and the key contact as someone else, so their name and email are asked
// and answered. Honest (0.3): the organisation is a real BDBSA partner (ref-domain.md), both people are placeholders (the key contact is Phoenix Baker at the same organisation, with the address the app already holds for them at that organisation, so the key contact field lists them and shows them chosen), and the contact
// number is one the Australian Communications and Media Authority reserves for fiction.

export interface DlaSample {
  draft: DlaDraft;
}

/** A date a month from today, as an ISO date: a start someone could need access by. */
function inAMonth(): string {
  const now = new Date();
  return localIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()));
}

export function sampleDla(): DlaSample {
  return {
    draft: {
      ...emptyDlaDraft(),
      purpose: "Monitoring biodiversity health and assessing threatened species distribution across the Flinders Ranges, to inform a collaborative regional ecology study.",
      proposedStart: inAMonth(),
      requestor: { firstName: "Olivia", lastName: "Wyatt", organisation: "South Australian Museum", email: "olivia.wyatt@example.com", phone: "0491 570 006" },
      keyContact: { isRequestor: false, name: "Phoenix Baker", email: "phoenix.baker@example.org" },
    },
  };
}

/** The Approve request modal's sample answers: the start the request asked for (today where it asked for none), and a Custom DLA with its note. The signed agreement
 *  is a sample file, added through the modal's own file path. */
export function sampleApproval(proposedStart: string) {
  const validFrom = proposedStart || todayIso();
  return {
    validFrom,
    validTo: oneYearFrom(validFrom),
    isCustom: true,
    customNote: "Access is limited to the Flinders Ranges, and the data is not to be passed on to a third party.",
  };
}
