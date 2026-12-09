"use client";

import type { ReactNode } from "react";
import { FeedItem, type FeedItemType } from "@/components/application/activity-feed/activity-feed";

// LAB, not product (CONTRACTS 5.4). Every state of the Activity feed (`components/application/activity-feed`, OVR-032), on one screen, so it can be checked live (ref-ingest QA, item 7). This edition has no docs
// site, so the component's Playground, Variants, API and Usage page is the parent's to build; this lab stands in for the Variants only and is not that page.
// The people are the design system's placeholders (CONTRACTS 0.3), with no photos, so each avatar shows its placeholder. `date` is one string used as the time's text and its `dateTime`, so it is an ISO date here.

const OLIVIA = { name: "Olivia Wyatt", href: "#" };
const PHOENIX = { name: "Phoenix Baker", href: "#" };
const LANA = { name: "Lana Steiner", href: "#" };
const MAYA = { name: "Maya Dewitt", href: "#" };

/** A feed: every entry but the last is joined to the next by the dotted connector. */
function Feed({ items, size }: { items: FeedItemType[]; size?: "sm" | "md" }) {
  return (
    <div className="flex flex-col">
      {items.map((item, i) => (
        <FeedItem key={item.id} {...item} size={size} connector={i < items.length - 1} />
      ))}
    </div>
  );
}

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="m-0 text-sm font-semibold text-primary">{title}</h2>
        {note && <p className="m-0 text-xs text-tertiary">{note}</p>}
      </div>
      <div className="rounded-xl border border-secondary bg-primary p-5">{children}</div>
    </section>
  );
}

const MIXED: FeedItemType[] = [
  { id: 1, user: { ...OLIVIA, status: "online" }, date: "2026-12-07", unseen: true, action: { content: "added the dataset", target: "coorong_birds_2026.xlsx", href: "#" }, labels: [{ name: "Upload", color: "brand" }, { name: "Added", color: "success" }] },
  { id: 2, user: { ...PHOENIX, status: "offline" }, date: "2026-12-06", action: { content: "commented on", target: "Coorong Wetlands Bird Monitoring", href: "#" }, comment: "The roost counts in the second sheet look low for the north lagoon; can we check them against the field notes?" },
  { id: 3, user: LANA, date: "2026-12-05", action: { content: "attached a file to", target: "Cleland Stringybark Woodland", href: "#" }, attachment: { name: "Autumn 2024 burn extent.pdf", size: "1.1 MB", type: "pdf" } },
  { id: 4, user: MAYA, date: "2026-12-04", action: { content: "asked for a decision on", target: "a data licence request", href: "#" }, message: "Naracoorte Caves National Park is waiting for approval before the end of the month." },
];

export default function ActivityFeedLab() {
  return (
    <main className="min-h-screen bg-secondary px-6 py-10 font-barlow">
      <div className="mx-auto flex max-w-[760px] flex-col gap-8">
        <header className="flex flex-col gap-1">
          <p className="m-0 text-xs font-semibold tracking-wide text-brand-tertiary uppercase">Lab, not product</p>
          <h1 className="m-0 text-xl font-semibold text-primary">Activity feed</h1>
          <p className="m-0 text-sm text-tertiary">Every state of FeedItem, as ingested from Untitled UI and fixed for this repo (OVR-032).</p>
        </header>

        <Block title="A feed" note="Four entries, joined by the dotted connector: unread, a comment, an attachment and a message. The first has an online status, the second offline.">
          <Feed items={MIXED} />
        </Block>

        <Block title="Small avatars" note="size=sm">
          <Feed size="sm" items={MIXED.slice(0, 2)} />
        </Block>

        <Block title="Without a connector" note="One entry on its own.">
          <FeedItem {...MIXED[0]} />
        </Block>

        <Block title="Attachment types" note="jpg, txt, pdf and mp4.">
          <Feed
            items={(["jpg", "txt", "pdf", "mp4"] as const).map((type, i) => ({ id: i, user: i % 2 ? PHOENIX : OLIVIA, date: "2026-12-07", attachment: { name: `survey_notes.${type}`, size: `${i + 1}.${i} MB`, type } }))}
          />
        </Block>

        <Block title="Labels, every colour that is drawn" note="Badge colours as the design system has them.">
          <FeedItem
            id="labels"
            user={LANA}
            date="2026-12-07"
            action={{ content: "tagged", target: "BD-5039", href: "#" }}
            labels={[
              { name: "Brand", color: "brand" },
              { name: "Gray", color: "gray" },
              { name: "Success", color: "success" },
              { name: "Warning", color: "warning" },
              { name: "Error", color: "error" },
            ]}
          />
        </Block>

        <Block title="An action target with no address" note="Plain text, not a button that does nothing.">
          <FeedItem id="no-href" user={MAYA} date="2026-12-07" action={{ content: "removed", target: "an old draft" }} />
        </Block>

        <Block title="Long copy in a narrow column" note="260px wide: the sentence, the comment, the message and the file name wrap and balance.">
          <div className="w-[260px]">
            <FeedItem
              id="long"
              user={{ ...OLIVIA, username: "@olivia.wyatt" }}
              date="2026-12-07"
              action={{ content: "uploaded a very long file name to the project and asked everyone on the team to check it", target: "Adelaide Hills Bushland Survey", href: "#" }}
              attachment={{ name: "coorong_shorebird_roost_counts_second_pass_after_review_2026.xlsx", size: "412 KB", type: "txt" }}
              comment="Please check the north lagoon counts before the survey closes on Friday."
              message="Naracoorte Caves National Park is waiting for approval before the end of the month and the panel meets on Thursday."
            />
          </div>
        </Block>
      </div>
    </main>
  );
}
