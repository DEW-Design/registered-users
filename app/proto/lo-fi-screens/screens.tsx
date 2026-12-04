import type { ReactNode } from "react";
import { COLLECTION_METHOD_OPTIONS_V2, EMBARGO_TYPE_OPTIONS, formatEmbargoDuration } from "@/app/pages/project-registration/data";
import { sectionMeta, STEP_TITLES, type SectionId } from "@/app/pages/project-registration/option-2/sections";
import { firstNationsOptions } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { Area, Btn, Card, Check, Field, Footer, Frame, Group, Link, Nested, Notice, PageCard, Pair, Placeholder, Radio, Row, SectionHead, Summary, Table } from "./lofi";

// LAB, not product (CONTRACTS 5.4). The registered user's project flow, drawn in the low fidelity style (see lofi.tsx): Add Project from its first section to the project being created, then the first dataset upload.
// The words are the live flow's, as of 3 Dec 2026: the section titles, the method list, the embargo types and the First Nations options are read from the app's own data, so they cannot drift; the labels and lines
// of each field are written out here from the form (project-registration/option-2/form-sections.tsx, dataset-upload/*). When a line in the app changes, change it here, or the BRD will carry the old one.
// Sample values are the build's placeholders (Olivia Wyatt, Birds SA, a species the build holds), never a real person or permit (CONTRACTS 0.3).

const STEP_IDS: SectionId[][] = [["basics", "owner"], ["extent", "method"], ["restrictions", "review"]];
const addProjectSteps = () => STEP_IDS.map((ids, i) => ({ group: STEP_TITLES[(i + 1) as 1 | 2 | 3], items: ids.map((id) => ({ label: sectionMeta(id, 2).title, description: sectionMeta(id, 2).description })) }));
const eyebrow = (id: SectionId) => STEP_TITLES[sectionMeta(id, 2).step as 1 | 2 | 3];

function AddProject({ current, id, children, primary = "Continue", back = true, footer = true }: { current: number; id: SectionId; children: ReactNode; primary?: string; back?: boolean; footer?: boolean }) {
  const meta = sectionMeta(id, 2);
  return (
    <PageCard title="Add Project" steps={addProjectSteps()} current={current} footer={footer ? <Footer back={back} primary={primary} /> : undefined}>
      <SectionHead eyebrow={eyebrow(id)} title={meta.title} description={meta.description} />
      {children}
    </PageCard>
  );
}

const species = (
  <>
    Everything is released in accordance with the Department&apos;s <Link>Data Sharing Framework</Link>, which includes restrictions for this <Link>list of Environmentally Sensitive Species</Link>
  </>
);

/** Data distribution sensitivities, and First Nations considerations under it, with the two answers each screen needs. */
function Sensitivities({ yes }: { yes: boolean }) {
  return (
    <Row label="Data distribution sensitivities" required description="Whether some or all of this project's data needs protecting.">
      <Radio on={!yes} label="No sensitivities / restrictions" badge="Recommended" hint={species} />
      <Radio on={yes} label="Yes, there are project specific sensitivities" hint="Do you need to add an embargo or describe any other restrictions" />
    </Row>
  );
}

function FirstNations({ choice, children }: { choice: "none" | "authorised" | "restricted"; children?: ReactNode }) {
  return (
    <Row label="First Nations considerations" required description="Let us know if First Nations considerations apply to this project's data. Select one.">
      {firstNationsOptions.map((o) => (
        <Radio key={o.id} on={choice === o.id} label={o.label}>
          {choice === o.id && children && <Nested>{children}</Nested>}
        </Radio>
      ))}
    </Row>
  );
}

// An embargo type a registered user can pick; Cultural and Sensitivity review are assigned by an admin (3 Dec 2026).
const EMBARGO_PICKABLE = EMBARGO_TYPE_OPTIONS.filter((o) => !o.adminAssigned);

export function Screens() {
  return (
    <>
      {/* ---------- Add Project ---------- */}
      <Frame id="project-overview" number={1} title="Add Project: Project overview">
        <AddProject current={1} id="basics" back={false}>
          <Row label="Project name" required description="A short title, shown on project cards, lists and search. Up to 60 characters.">
            <Field placeholder="Coorong Wetlands Bird Monitoring" hint="0/60 characters" wide />
            <Check label="The full official title is different" />
          </Row>
          <Row label="Abstract" required description="Include background, aims and objectives.">
            <Area placeholder="Please include background, aims and objectives." rows={5} />
          </Row>
          <Row label="Project dates" required description="Leave the end date blank while the project is ongoing.">
            <Pair>
              <Field label="Start date" required value="03 / 12 / 2026" icon="calendar" />
              <Field label="End date" placeholder="DD / MM / YYYY" icon="calendar" />
            </Pair>
          </Row>
        </AddProject>
      </Frame>

      <Frame id="project-contacts" number={2} title="Add Project: Project contacts" note="Data owner is an organisation">
        <AddProject current={2} id="owner">
          <Row label="Data owner" required description="A data owner can be an organisation or an individual. Enter the details that match your circumstances.">
            <Group>
              <p className="m-0 text-sm font-semibold text-gray-950">Is the data owner for this project an organisation or individual?</p>
              <div className="flex gap-8">
                <Radio on label="Organisation / Institution" />
                <Radio label="Unaffiliated individual" />
              </div>
              <Pair>
                <Field label="Organisation / Institution name" required value="Birds SA" icon="search" />
                <Field label="Branch" placeholder="None listed" icon="chevron" />
              </Pair>
              <Link>+ Add another data owner</Link>
            </Group>
          </Row>
          <Row label="Project officers" required description="Who should we talk to about this project's data? We'll only get in touch if we need to know more.">
            <Notice title="Your details stay between us.">Only you, your project officers and BioDataSA admin can see them</Notice>
            <Group>
              <div className="flex items-center justify-between">
                <p className="m-0 text-sm text-gray-700">Project officer</p>
                <Check on label="Primary contact" />
              </div>
              <Pair>
                <Field label="First name" required value="Olivia" />
                <Field label="Last name" required value="Wyatt" />
              </Pair>
              <Pair>
                <Field label="Email" required value="olivia.wyatt@example.com" />
                <Field label="Phone number" value="08 5550 0123" />
              </Pair>
              <Pair>
                <Field label="Role in project" required placeholder="Select a role" icon="chevron" />
                <Field label="Organisation / Institution" required value="Birds SA" icon="chevron" />
              </Pair>
              <Link>+ Add project officer</Link>
            </Group>
          </Row>
        </AddProject>
      </Frame>

      <Frame id="project-contacts-individual" number={3} title="Add Project: Project contacts" note="Data owner is an unaffiliated individual">
        <AddProject current={2} id="owner">
          <Row label="Data owner" required description="A data owner can be an organisation or an individual. Enter the details that match your circumstances.">
            <Group>
              <p className="m-0 text-sm font-semibold text-gray-950">Is the data owner for this project an organisation or individual?</p>
              <div className="flex gap-8">
                <Radio label="Organisation / Institution" />
                <Radio on label="Unaffiliated individual" />
              </div>
              <p className="m-0 text-sm text-gray-600">You will need to provide the contact details for this individual as the primary contact under the Project Officers section below</p>
              <Link>+ Add another data owner</Link>
            </Group>
          </Row>
          <Row label="Project officers" required description="Who should we talk to about this project's data? We'll only get in touch if we need to know more.">
            <Notice title="Your details stay between us.">Only you, your project officers and BioDataSA admin can see them</Notice>
            <Group>
              <div className="flex items-center justify-between">
                <p className="m-0 text-sm text-gray-700">Project officer</p>
                <Check on label="Primary contact" />
              </div>
              <Pair>
                <Field label="First name" required value="Phoenix" />
                <Field label="Last name" required value="Baker" />
              </Pair>
              <Pair>
                <Field label="Email" required value="phoenix.baker@example.com" />
                <Field label="Phone number" placeholder="Phone number" />
              </Pair>
              <Pair>
                <Field label="Role in project" required placeholder="Select a role" icon="chevron" />
                <Field label="Organisation / Institution" required value="Unaffiliated individual" icon="chevron" />
              </Pair>
              <Link>+ Add project officer</Link>
            </Group>
          </Row>
        </AddProject>
      </Frame>

      <Frame id="geographic-extent" number={4} title="Add Project: Geographic extent">
        <AddProject current={3} id="extent">
          <Row label="Geographic extent" required description="The area this project's data collection covers.">
            <Group>
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">Step 1: Choose</p>
                  <p className="m-0 text-sm font-medium text-gray-950">Choose a shape, then draw it on the map.</p>
                  <p className="m-0 text-sm text-gray-600">Area: None yet</p>
                </div>
                <div className="flex gap-2">
                  <Btn>Add a polygon</Btn>
                  <Btn>Add a circle</Btn>
                </div>
              </div>
              <Placeholder label="Map of South Australia" height={300} />
              <p className="m-0 text-sm text-gray-600">Move over the map for coordinates</p>
            </Group>
          </Row>
        </AddProject>
      </Frame>

      <Frame id="methodology" number={5} title="Add Project: Data collection methodology" note="Systematic, with its methodology, and Other">
        <AddProject current={4} id="method">
          <Row label="Targeted taxon" description="Only add this if it applies to this project.">
            <Notice title="Selecting key species for your project at this stage will allow better metadata discovery." />
            <Field placeholder="Search and select species" icon="chevron" wide />
          </Row>
          <Row label="Methodology" required description="Select any methodologies that are relevant to your current dataset or expected for future loads in this project.">
            {COLLECTION_METHOD_OPTIONS_V2.map((o) => (
              <Check key={o.id} on={o.id === "systematic" || o.id === "other"} label={o.label} hint={o.description}>
                {o.id === "systematic" && (
                  <Nested>
                    <Field label="Other methodology" required placeholder="Name the methodology" wide />
                    <Area label="Variations, limitations and biases" placeholder="Optional: describe any variation, limitation or bias in how you used it" rows={2} />
                    <Link>+ Add another methodology</Link>
                  </Nested>
                )}
                {o.id === "other" && (
                  <Nested>
                    <Area label="Describe the methodology" required placeholder="How the data was or will be collected" rows={3} />
                  </Nested>
                )}
              </Check>
            ))}
          </Row>
        </AddProject>
      </Frame>

      <Frame id="distribution-none" number={6} title="Add Project: Data distribution" note="No sensitivities">
        <AddProject current={5} id="restrictions">
          <Sensitivities yes={false} />
          <FirstNations choice="none" />
        </AddProject>
      </Frame>

      <Frame id="distribution-yes" number={7} title="Add Project: Data distribution" note="Yes, there are project specific sensitivities">
        <AddProject current={5} id="restrictions">
          <Sensitivities yes />
          <Row label="Kinds of restriction" required description="Tick each kind that applies.">
            <Notice kind="warning" title="Your project stays restricted until its sensitivities are set">
              We will get back to you within two weeks. You will be notified when the restrictions have been assessed.
            </Notice>
            <Check on label="Embargo" hint="Temporarily hide this project from public distribution until a specified date">
              <Nested>
                <div className="flex flex-col gap-2">
                  <Field label="Type of embargo" required placeholder="Select embargo type(s)" icon="chevron" wide />
                  <div className="flex flex-col rounded-lg border border-gray-300">
                    {EMBARGO_PICKABLE.map((o, i) => (
                      <div key={o.id} className={"flex items-center justify-between px-4 py-2 text-sm " + (i > 0 ? "border-t border-gray-300" : "")}>
                        <Check label={o.label} />
                        <span className="rounded-full border border-gray-400 px-2 py-0.5 text-xs font-medium text-gray-700 uppercase">{o.maxMonths === null ? o.openLabel : `Max ${formatEmbargoDuration(o.maxMonths)}`}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Area label="Justification" required placeholder="Enter a justification..." hint="Provide any further clarification or reasons for this restriction" rows={3} />
                <Field label="Embargo end date" required placeholder="DD / MM / YYYY" icon="calendar" />
              </Nested>
            </Check>
            <Check on label="Species" hint="Some of the species recorded in this project are sensitive.">
              <Nested>
                <Field label="Which species are you concerned about?" required placeholder="Search and select species" icon="chevron" wide />
                <Link>See the species already being restricted under state policy</Link>
              </Nested>
            </Check>
            <Check on label="Other restrictions">
              <Nested>
                <Area
                  label="Tell us any other data sensitivities that relate to your project and what are the risks of releasing the data"
                  required
                  placeholder="Tell us the risk(s) of releasing your data or any privacy concerns you might have"
                  rows={4}
                />
              </Nested>
            </Check>
          </Row>
          <FirstNations choice="none" />
        </AddProject>
      </Frame>

      <Frame id="first-nations-authorised" number={8} title="Add Project: Data distribution" note="First Nations: Authorised Open Data">
        <AddProject current={5} id="restrictions">
          <Sensitivities yes={false} />
          <FirstNations choice="authorised">
            <Field label="Indigenous Information Authority (IIA) name" required placeholder="The authority that cleared this data" wide />
          </FirstNations>
        </AddProject>
      </Frame>

      <Frame id="first-nations-restricted" number={9} title="Add Project: Data distribution" note="First Nations: IIA approved restriction">
        <AddProject current={5} id="restrictions">
          <Sensitivities yes={false} />
          <FirstNations choice="restricted">
            <Field label="Indigenous Information Authority" required placeholder="The community, organisation or person who speaks for this information" wide />
            <Area label="IIA contact details" required placeholder="Name, email and phone number" rows={2} />
            <Area label="Justification" required placeholder="Enter a justification..." hint="Provide any further clarification or reasons for this restriction" rows={3} />
          </FirstNations>
        </AddProject>
      </Frame>

      <Frame id="review" number={10} title="Add Project: Review and create">
        <AddProject current={6} id="review" primary="Create project">
          <div className="flex flex-col gap-4">
            <Card title={STEP_TITLES[1]}>
              <Summary label="Project name" value="Coorong Wetlands Bird Monitoring" />
              <Summary label="Abstract" value="Monitoring of wetland birds across the Coorong." />
              <Summary label="Dates" value="3 Dec 2026 to ongoing" />
              <Summary label="Data owner" value="Birds SA" />
              <Summary label="Project officers" value="Olivia Wyatt, Project Manager, Birds SA (primary contact)" />
            </Card>
            <Card title={STEP_TITLES[2]}>
              <Summary label="Geographic extent" value="Circle, radius 126.8 km, 50,511 km²" />
              <Summary label="Targeted taxon" value="Not provided" />
              <Summary label="Methodology" value="Systematic: Other methodology" />
            </Card>
            <Card title={STEP_TITLES[3]}>
              <Summary label="Data distribution sensitivities" value="Yes, there are project specific sensitivities" />
              <Summary label="Embargo" value="Pending publication - until 03/12/2027" />
              <Summary label="First Nations considerations" value="No First Nations considerations identified" />
            </Card>
          </div>
        </AddProject>
      </Frame>

      <Frame id="project-created" number={11} title="Add Project: Project created">
        <PageCard title="Add Project" steps={addProjectSteps()} current={7}>
          <div className="mx-auto flex w-full max-w-[520px] flex-col items-center gap-8 py-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-12 items-center justify-center rounded-full border border-gray-950 text-lg text-gray-950">ok</span>
              <h3 className="m-0 text-lg font-semibold text-gray-950">Your project is ready</h3>
              <p className="m-0 text-sm text-gray-600">&lsquo;Coorong Wetlands Bird Monitoring&rsquo; is set up and waiting for its first data.</p>
            </div>
            <div className="flex gap-3">
              <Btn kind="primary">Go to project</Btn>
              <Btn>Upload dataset</Btn>
            </div>
            <div className="flex w-full flex-col gap-4 border-t border-gray-300 pt-6">
              <p className="m-0 text-sm font-semibold text-gray-950">What can you do next?</p>
              {[
                ["Browse templates", "A spreadsheet set up for your kind of survey. Fill it in, then bring it back here to upload."],
                ["Upload your data", "Add your filled-in template to the project, and choose how it is shared as you go."],
                ["Manage your data", "See your datasets, observations and monitoring activities in one place, and keep them up to date."],
                ["Run reports", "Turn the project's data into a report to analyse, share or send to stakeholders."],
              ].map(([title, text]) => (
                <div key={title} className="flex gap-3">
                  <span className="mt-0.5 size-10 shrink-0 rounded-lg border border-gray-300" />
                  <div className="flex flex-col gap-0.5">
                    <p className="m-0 text-sm font-medium text-gray-950">{title === "Browse templates" ? <Link>{title}</Link> : title}</p>
                    <p className="m-0 text-sm text-gray-600">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </PageCard>
      </Frame>

      {/* ---------- Upload a dataset ---------- */}
      <Frame id="upload-files" number={12} title="Upload dataset: Upload files" note="Bush Assessment Method (BAM) chosen">
        <PageCard
          title="Upload dataset"
          steps={[{ items: [{ label: "Upload files" }, { label: "Data upload acknowledgement" }] }]}
          current={1}
          footer={<Footer back={false} draft={false} primary="Continue" />}
        >
          <SectionHead eyebrow="Coorong Wetlands Bird Monitoring - Step 1 of 2" title="Upload files" description="Download your template, fill it in out in the field, then come back and upload it here." />
          <Row label="Dataset files" required description="One filled-in template for each methodology you collected data with.">
            <Notice title="Methodologies this project accepts">Your data needs to be in one of our templates so we can read it. Choose your methodology below and we&apos;ll give you the right one to take into the field.</Notice>
            <Group>
              <p className="m-0 text-sm font-semibold text-gray-950">1  What are you uploading today?</p>
              <p className="m-0 text-sm text-gray-600">How you collected this data. It decides which template you need.</p>
              <Field value="Bush Assessment Method (BAM)" icon="chevron" wide />
              <p className="m-0 text-sm font-semibold text-gray-950">2  Here&apos;s your template</p>
              <p className="m-0 text-sm text-gray-600">Download it, fill in your survey data, then come back here to upload it.</p>
              <div className="flex items-center justify-between rounded-lg border border-gray-300 px-4 py-3">
                <div className="flex flex-col gap-0.5">
                  <p className="m-0 text-sm font-semibold text-gray-950">Bushland Assessment Method (BAM) Template</p>
                  <p className="m-0 text-sm text-gray-600">A structured approach to assess bushland condition, including vegetation.</p>
                </div>
                <Btn>Download</Btn>
              </div>
              <p className="m-0 text-sm font-semibold text-gray-950">3  All filled in? Upload it here</p>
              <div className="flex h-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-gray-400 text-sm text-gray-600">
                <span>
                  <Link>Click to upload</Link> or drag and drop here
                </span>
                <span className="text-xs">Excel files only (.xls or .xlsx)</span>
              </div>
            </Group>
            <Link>+ Upload another template</Link>
          </Row>
        </PageCard>
      </Frame>

      <Frame id="upload-acknowledgement" number={13} title="Upload dataset: Data upload acknowledgement" note="The project has restrictions; the dataset adds none">
        <AcknowledgementCard own={false} />
      </Frame>

      <Frame id="upload-acknowledgement-own" number={14} title="Upload dataset: Data upload acknowledgement" note="The dataset has additional sensitivities">
        <AcknowledgementCard own />
      </Frame>
    </>
  );
}

function AcknowledgementCard({ own }: { own: boolean }) {
  return (
    <PageCard
      title="Upload dataset"
      steps={[{ items: [{ label: "Upload files" }, { label: "Data upload acknowledgement" }] }]}
      current={2}
      footer={<Footer back draft={false} primary="Confirm and upload" />}
    >
      <SectionHead eyebrow="Coorong Wetlands Bird Monitoring - Step 2 of 2" title="Data upload acknowledgement" description="Before uploading, you must confirm the classification and clearance details of this dataset." />
      <div className="mb-6">
        <Notice kind="warning" title="This project has restrictions">
          This project already has the restrictions listed below that will apply to your dataset. Tell us if you have any other dataset-specific sensitivities.
        </Notice>
      </div>
      <Row label="Data licence" required description="The default for BioData SA data.">
        <Notice title="Data will be delivered under the department's CC-BY licence." />
        <Check on label="CC-BY (Attribution Required)" />
      </Row>
      <Row label="Privacy and restriction" required description="Check the restrictions this dataset will be under.">
        <Radio on={!own} label="This dataset has no additional restrictions">
          <Nested>
            <div className="flex flex-col gap-2">
              <p className="m-0 text-sm font-semibold text-gray-950">Project restrictions</p>
              <Table
                heads={["Restriction", "Details", "Expected treatment"]}
                widths={["26%", "38%", "36%"]}
                rows={[
                  ["Embargo", "Pending publication - until 03/12/2027", "Hidden from public distribution"],
                  ["Species", "Southern Brown Bandicoot (Location (coordinates))", "Decided by a BioData Admin after review"],
                ]}
              />
            </div>
          </Nested>
        </Radio>
        <Radio on={own} label="This dataset has additional sensitivities" hint="Tell us which additional sensitivities apply to this dataset.">
          {own && (
            <Nested>
              <p className="m-0 text-sm font-medium text-gray-700">Kinds of restriction</p>
              <Check label="Embargo" hint="Temporarily hide this dataset from public distribution until a specified date" />
              <Check label="Species" hint="Some of the species recorded in this dataset are sensitive." />
              <Check label="Other restrictions" />
              <p className="m-0 text-sm font-medium text-gray-700 underline underline-offset-2">First Nations considerations</p>
              {firstNationsOptions.map((o) => (
                <Radio key={o.id} on={o.id === "none"} label={o.label} />
              ))}
            </Nested>
          )}
        </Radio>
        <div className="mt-2 border-t border-gray-300 pt-6">
          <Check label="I confirm that I have reviewed the data licence, sensitivities and restrictions for this dataset and have read the BioData SA terms and conditions." />
        </div>
      </Row>
    </PageCard>
  );
}
