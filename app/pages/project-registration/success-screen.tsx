"use client";

import { ArrowNarrowRight, BarChart01, CheckCircle, Database01, Download01, Upload01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";

// What can be done next, in any order: each is marked with what it is, not a number, so it does not read as a sequence (the
// designer, 25 Oct 2026). Reports take the Reports icon, as in the rail (nav-icons.ts).
// The confirmation after Create project. Laid out as the shared empty state is (`ListEmptyState`: a featured icon, a heading, one line, the action)
// at the flow's own type sizes (it was 20px and 16px, with a full-width button, until 11 Nov 2026), then what can be done next as a plain list.
// Sentence case throughout.
const NEXT_STEPS = [
    { icon: Download01, title: "Browse templates", description: "A spreadsheet set up for your kind of survey. Fill it in, then bring it back here to upload." },
    { icon: Upload01, title: "Upload your data", description: "Add your filled-in template to the project, and choose how it is shared as you go." },
    { icon: Database01, title: "Manage your data", description: "See your datasets, observations and monitoring activities in one place, and keep them up to date." },
    { icon: BarChart01, title: "Run reports", description: "Turn the project's data into a report to analyse, share or send to stakeholders." },
];

// Two ways on, side by side (the designer, 1 Dec 2026: "project created, open project and view templates? ... i might want to start uploading data. for that i might need access to templates"): the project, and the templates a first upload starts from.
export function SuccessScreen({ projectName, onGoToProject, onUploadDataset, onViewTemplates }: { projectName: string; onGoToProject: () => void; onUploadDataset: () => void; onViewTemplates: () => void }) {
    return (
        <div className="flex w-full flex-col items-center gap-8 py-6">
            <div className="flex flex-col items-center gap-6 text-center">
                <div className="flex max-w-md flex-col items-center gap-4">
                    <FeaturedIcon icon={CheckCircle} color="success" theme="light" size="lg" />
                    <div className="flex flex-col gap-2">
                        <h1 className="m-0 text-lg font-semibold text-primary">Your project is ready</h1>
                        <p className="m-0 text-sm text-balance text-tertiary">
                            &lsquo;<span className="font-semibold text-secondary">{projectName}</span>&rsquo; is set up and waiting for its first data.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button iconTrailing={ArrowNarrowRight} color="primary" size="md" onClick={onGoToProject}>
                        Go to project
                    </Button>
                    {/* "Upload dataset" (the business, 3 Dec 2026: two ways into templates was confusing): it starts an upload. Browsing the templates is the first item below. */}
                    <Button iconLeading={Upload01} color="secondary" size="md" onClick={onUploadDataset}>
                        Upload dataset
                    </Button>
                </div>
            </div>

            <div className="flex w-full max-w-lg flex-col gap-4 border-t border-secondary pt-6">
                <h2 className="m-0 text-sm font-semibold text-primary">What can you do next?</h2>
                <ul className="m-0 flex list-none flex-col gap-4 p-0">
                    {NEXT_STEPS.map((step) => (
                        <li key={step.title} className="flex items-start gap-3">
                            <FeaturedIcon icon={step.icon} theme="modern" color="gray" size="md" className="shrink-0" />
                            <div className="flex flex-col gap-0.5">
                                {/* Browse templates is a way on, so its title is the link to the templates (it had been the secondary button above). */}
                                {step.title === "Browse templates" ? (
                                    <Button color="link-color" size="sm" className="w-max" onClick={onViewTemplates}>
                                        {step.title}
                                    </Button>
                                ) : (
                                    <p className="m-0 text-sm font-medium text-primary">{step.title}</p>
                                )}
                                <p className="m-0 text-sm text-balance text-tertiary">{step.description}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
