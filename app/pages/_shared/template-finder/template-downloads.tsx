"use client";

import { Download01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";

// A template's download, one treatment wherever a template is offered (the Template Finder, the upload form): a Download button. There are no template files in the preview, so it links to nothing
// and says nothing about it (the designer, 30 Nov 2026: "just download but no links to download anything"; it was a menu of Excel and PDF, each disabled and marked "Coming soon").
export function TemplateDownloads() {
  return (
    <Button color="secondary" size="sm" iconLeading={Download01}>
      Download
    </Button>
  );
}
