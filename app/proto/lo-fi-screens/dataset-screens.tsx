import type { ReactNode } from "react";
import { datasetStatusMeta, type DatasetStatus } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { STAGES, reasonsFor, unmappedRowsFor } from "@/app/pages/_shared/dataset-upload/ingestion";
import { firstNationsOptions } from "@/app/pages/_shared/dataset-upload/dataset-data";
import { Bar, Btn, Check, Field, Footer, Frame, Group, Hero, Link, Nested, Notice, PageCard, Pill, Problem, Radio, Row, SectionHead, Stage, Table, Tabs, type StageState } from "./lofi";

// LAB, not product (CONTRACTS 5.4). The dataset upload, and what comes of it, in the low fidelity style (see lofi.tsx): choosing the project, the two steps of the form, the project page as it is the moment the upload is
// accepted, then the validation of the file in the four states it can be in (running, added, partly added, not added) and the project's Datasets tab where the results sit together.
//
// The validation words are the app's own: the stage names, the reasons a run gives, the count of rows it cannot place and the status labels are read from `ingestion.ts` and `dataset-data.ts`, so they follow a change
// there. The wording of the stages' lines ("1306 of 1536 rows placed") is written out here from `ingestion-views.tsx` (`stageDetail`). The file, its row count and the dataset ids are placeholders for the drawing
// (CONTRACTS 0.3), not a real file; the reasons ("Zone, Easting and Northing aren't in the file") are the build's illustrative ones, which the real checks will replace (ingestion.ts).

const PROJECT = { name: "Coorong Wetlands Bird Monitoring", code: "BD-5138" };
const FILE = "coorong_birds_2026.xlsx";
const FILE_PARTIAL = "coorong_shorebirds_2026.xlsx";
const FILE_FAILED = "coorong_roosts_2026.xlsx";
const ROWS = 1536;
const UPLOADER = "Olivia Wyatt";
const UPLOADED = "4 Dec 2026";
const subject = (fileName: string) => ({ fileName, rows: ROWS, projectCode: PROJECT.code });
const unmapped = unmappedRowsFor(ROWS);
const placed = ROWS - unmapped;
const label = (s: DatasetStatus) => datasetStatusMeta[s].label;

const UPLOAD_STEPS = [{ items: [{ label: "Upload files" }, { label: "Data upload acknowledgement" }] }];

function Methodologies() {
  return (
    <Notice title="Methodologies this project accepts">
      <span className="mb-2 flex gap-2">
        <Pill>Incidental observations</Pill>
        <Pill>Bush assessment method (BAM)</Pill>
      </span>
      Your data needs to be in one of our templates so we can read it. Choose your methodology below and we&apos;ll give you the right one to take into the field.
    </Notice>
  );
}

/** The first step of the form, in the three places it passes through: nothing chosen, a template ready, and a file added. */
function UploadFilesCard({ stage }: { stage: "choose" | "template" | "file" }) {
  return (
    <PageCard title="Upload dataset" steps={UPLOAD_STEPS} current={1} footer={<Footer back={false} draft={false} primary="Continue" />}>
      <SectionHead eyebrow={`${PROJECT.name} - Step 1 of 2`} title="Upload files" description="Download your template, fill it in out in the field, then come back and upload it here." />
      <Row label="Dataset files" required description="One filled-in template for each methodology you collected data with.">
        <Methodologies />
        <Group>
          <p className="m-0 text-sm font-semibold text-gray-950">1  What are you uploading today?</p>
          <p className="m-0 text-sm text-gray-600">How you collected this data. It decides which template you need.</p>
          {stage === "choose" ? <Field placeholder="Choose a methodology" icon="chevron" wide /> : <Field value="Bush Assessment Method (BAM)" icon="chevron" wide />}
          {stage !== "choose" && (
            <>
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
              {stage === "template" ? (
                <div className="flex h-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-gray-400 text-sm text-gray-600">
                  <span>
                    <Link>Click to upload</Link> or drag and drop here
                  </span>
                  <span className="text-xs">Excel files only (.xls or .xlsx)</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-lg border border-gray-300 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="size-9 rounded-lg border border-gray-300" />
                      <div className="flex flex-col gap-0.5">
                        <p className="m-0 text-sm font-medium text-gray-950">{FILE}</p>
                        <p className="m-0 text-xs text-gray-600">412 KB of 412 KB, Complete</p>
                      </div>
                    </div>
                    <Btn kind="text">Remove</Btn>
                  </div>
                  <Link>+ Add a permit number or DOI (optional)</Link>
                </>
              )}
            </>
          )}
        </Group>
        <Link>+ Upload another template</Link>
      </Row>
    </PageCard>
  );
}

function AcknowledgementCard({ own }: { own: boolean }) {
  return (
    <PageCard title="Upload dataset" steps={UPLOAD_STEPS} current={2} footer={<Footer back draft={false} primary="Confirm and upload" />}>
      <SectionHead eyebrow={`${PROJECT.name} - Step 2 of 2`} title="Data upload acknowledgement" description="Before uploading, you must confirm the classification and clearance details of this dataset." />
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

const PROJECT_TABS = ["Overview", "Project records", "Datasets", "Attachments", "Audit Log"];

/** The project page's identity box, with the upload button and, while a file is being added, the progress chip. */
function ProjectHero({ chip }: { chip?: string }) {
  return (
    <Hero
      eyebrow="Project"
      title={PROJECT.name}
      facts={[
        { label: "Project ID", value: PROJECT.code },
        { label: "Start date", value: "3 Dec 2026" },
        { label: "End date", value: "Ongoing" },
        { label: "Status", value: <Pill strong>Active</Pill> },
        { label: "Published by", value: "Birds SA" },
      ]}
      actions={
        <>
          {chip && (
            <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-primary px-3 text-sm font-medium text-gray-950">
              <span className="size-4 rounded-full border-2 border-gray-950 border-t-transparent" />
              {chip}
            </span>
          )}
          <Btn>Upload</Btn>
        </>
      }
    />
  );
}

/** The page a person is on when the upload is accepted: the project, a chip saying the file is being added, and a message that says so. */
export function ProjectPage({ chip, tab, children, toast }: { chip?: string; tab: string; children: ReactNode; toast?: ReactNode }) {
  return (
    <div className="relative flex flex-col gap-5 rounded-xl bg-primary p-6" style={{ minHeight: 640 }}>
      <p className="m-0 text-sm text-gray-600">Back to projects</p>
      <ProjectHero chip={chip} />
      <Tabs items={PROJECT_TABS} active={tab} />
      {children}
      {toast}
    </div>
  );
}

function DatasetPage({ id, status, file = FILE, corrected = false, children }: { id: string; status: DatasetStatus; file?: string; corrected?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 rounded-xl bg-primary p-6" style={{ minHeight: 640 }}>
      <p className="m-0 text-sm text-gray-600">
        Home / Projects / {PROJECT.name} / Datasets / {id}
      </p>
      <p className="m-0 text-sm text-gray-600">Back to datasets</p>
      <Hero
        eyebrow="Dataset"
        title={id}
        facts={[
          { label: "File", value: file },
          { label: "Project", value: PROJECT.code },
          { label: "Uploaded by", value: UPLOADER },
          { label: "Uploaded", value: UPLOADED },
          { label: "Status", value: <Pill strong>{label(status)}</Pill> },
        ]}
        actions={corrected ? <Btn>Upload a corrected file</Btn> : undefined}
      />
      <Tabs items={["Overview", "Validation", "Audit Log"]} active="Validation" />
      {children}
    </div>
  );
}

const STAGE_LABELS = STAGES.map((s) => s.label);

/** "Pre-flight validation and ingestion": the three stages on the left and, where there is something to fix, what it is on the right. */
function ValidationPanel({ pct, left, stages, problems }: { pct: number; left?: string; stages: { state: StageState; detail: string }[]; problems?: ReactNode }) {
  return (
    <div className="flex gap-8 rounded-lg border border-gray-300 p-6">
      <div className="flex w-[420px] shrink-0 flex-col gap-5">
        <p className="m-0 text-sm font-semibold text-gray-950">Pre-flight validation and ingestion</p>
        <Bar pct={pct} left={left} />
        {stages.map((st, i) => (
          <Stage key={STAGE_LABELS[i]} n={i + 1} state={st.state} label={STAGE_LABELS[i]} detail={st.detail} />
        ))}
      </div>
      {problems && <div className="flex flex-1 flex-col gap-5 border-l border-gray-300 pl-8">{problems}</div>}
    </div>
  );
}

const rowsIn = `${ROWS} rows in 1 file`;

export function UploadScreens() {
  const partial = reasonsFor("partial", subject(FILE_PARTIAL));
  const failure = reasonsFor("fail-model", subject(FILE_FAILED));
  return (
    <>
      <Frame id="choose-project" number={12} title="Upload dataset: Choose the project" note="From the Add menu, Dataset">
        <div className="flex items-center justify-center rounded-xl bg-gray-200 py-16">
          <div className="flex w-[480px] flex-col gap-5 rounded-xl border border-gray-300 bg-primary p-6">
            <span className="flex size-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700">
              <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 11V3M5 6l3-3 3 3M2.5 11v2h11v-2" />
              </svg>
            </span>
            <div className="flex flex-col gap-1">
              <p className="m-0 text-base font-semibold text-gray-950">Which project is this dataset for?</p>
              <p className="m-0 text-sm text-gray-600">A dataset always belongs to one project.</p>
            </div>
            <Field label="Project" required placeholder="Search projects" icon="search" wide />
            <div className="flex gap-3">
              <span className="flex-1">
                <Btn>Cancel</Btn>
              </span>
              <span className="flex-1 text-right">
                <Btn kind="primary">Continue</Btn>
              </span>
            </div>
          </div>
        </div>
      </Frame>

      <Frame id="upload-choose" number={13} title="Upload dataset: Upload files" note="Choose what you are uploading">
        <UploadFilesCard stage="choose" />
      </Frame>

      <Frame id="upload-files" number={14} title="Upload dataset: Upload files" note="Bush Assessment Method (BAM) chosen, template ready">
        <UploadFilesCard stage="template" />
      </Frame>

      <Frame id="upload-file-added" number={15} title="Upload dataset: Upload files" note="File added">
        <UploadFilesCard stage="file" />
      </Frame>

      <Frame id="upload-acknowledgement" number={16} title="Upload dataset: Data upload acknowledgement" note="The project has restrictions; the dataset adds none">
        <AcknowledgementCard own={false} />
      </Frame>

      <Frame id="upload-acknowledgement-own" number={17} title="Upload dataset: Data upload acknowledgement" note="The dataset has additional sensitivities">
        <AcknowledgementCard own />
      </Frame>

      <Frame id="upload-accepted" number={18} title="Upload dataset: Upload accepted" note="The project page, with the file being added">
        <ProjectPage
          chip="Uploading files, 8%"
          tab="Overview"
          toast={
            <div className="absolute right-6 bottom-6 flex w-[340px] flex-col gap-1 rounded-lg border border-gray-950 bg-primary p-4">
              <p className="m-0 text-sm font-semibold text-gray-950">Your files are uploaded</p>
              <p className="m-0 text-sm text-gray-700">DS-2026-00004 is being added to the project. Follow it on the project page.</p>
              <Link>View report</Link>
            </div>
          }
        >
          <div className="flex flex-col gap-3 rounded-lg border border-gray-300 p-5">
            <p className="m-0 text-lg font-semibold text-gray-950">Overview</p>
            <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">Full title</p>
            <p className="m-0 text-sm text-gray-950">{PROJECT.name}</p>
            <p className="m-0 text-xs font-semibold tracking-wide text-gray-500 uppercase">Abstract</p>
            <p className="m-0 text-sm text-gray-950">Monitoring of wetland birds across the Coorong.</p>
          </div>
        </ProjectPage>
      </Frame>

      <Frame id="validation-running" number={19} title="Upload validation: Running" note="The file is being checked, 43% done">
        <DatasetPage id="DS-2026-00004" status="validation_in_progress">
          <ValidationPanel
            pct={43}
            left="About 15 seconds left"
            stages={[
              { state: "done", detail: rowsIn },
              { state: "now", detail: `612 of ${ROWS} rows placed` },
              { state: "todo", detail: "New sites, visits and records" },
            ]}
          />
        </DatasetPage>
      </Frame>

      <Frame id="validation-success" number={20} title="Upload validation: Successful" note="Every row was added">
        <DatasetPage id="DS-2026-00004" status="under_review">
          <ValidationPanel
            pct={100}
            stages={[
              { state: "done", detail: rowsIn },
              { state: "done", detail: `All ${ROWS} rows placed` },
              { state: "done", detail: `${ROWS} records added` },
            ]}
          />
        </DatasetPage>
      </Frame>

      <Frame id="validation-partial" number={21} title="Upload validation: Partly successful" note="Some rows were added; the rest need attention">
        <DatasetPage id="DS-2026-00005" status="under_review" file={FILE_PARTIAL} corrected>
          <ValidationPanel
            pct={100}
            stages={[
              { state: "done", detail: rowsIn },
              { state: "flag", detail: `${placed} of ${ROWS} rows placed` },
              { state: "done", detail: `${placed} records added` },
            ]}
            problems={partial.map((r) => (
              <Problem key={r.id} title={r.title} fix={r.fix} where={r.where} />
            ))}
          />
        </DatasetPage>
      </Frame>

      <Frame id="validation-failure" number={22} title="Upload validation: Failed" note="Nothing was added; the file needs correcting">
        <DatasetPage id="DS-2026-00006" status="validation_failed" file={FILE_FAILED} corrected>
          <ValidationPanel
            pct={20}
            stages={[
              { state: "flag", detail: "Stopped here" },
              { state: "todo", detail: "Not started" },
              { state: "todo", detail: "Not started" },
            ]}
            problems={failure.map((r) => (
              <Problem key={r.id} title={r.title} fix={r.fix} where={r.where} />
            ))}
          />
        </DatasetPage>
      </Frame>

      <Frame id="datasets-tab" number={23} title="Upload validation: Datasets tab" note="The three results together">
        <ProjectPage tab="Datasets">
          <div className="flex flex-col gap-4">
            <Field placeholder="Search ID, file or uploader" icon="search" />
            <Table
              heads={["Dataset", "File", "Uploaded by", "Uploaded", "Records added", "Status", "Restrictions"]}
              widths={["15%", "22%", "12%", "11%", "10%", "18%", "12%"]}
              rows={[
                [<span key="id" className="whitespace-nowrap">DS-2026-00006</span>, FILE_FAILED, UPLOADER, UPLOADED, "None", <Pill key="f" strong>{label("validation_failed")}</Pill>, "Embargo, Species"],
                [<span key="id" className="whitespace-nowrap">DS-2026-00005</span>, FILE_PARTIAL, UPLOADER, UPLOADED, String(placed), <Pill key="p" strong>{label("under_review")}</Pill>, "Embargo, Species"],
                [<span key="id" className="whitespace-nowrap">DS-2026-00004</span>, FILE, UPLOADER, UPLOADED, String(ROWS), <Pill key="s" strong>{label("under_review")}</Pill>, "Embargo, Species"],
              ]}
            />
            <p className="m-0 text-sm text-gray-600">Rows per page 50. 1 - 3 of 3.</p>
          </div>
        </ProjectPage>
      </Frame>
    </>
  );
}
