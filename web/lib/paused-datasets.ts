// Listed but not open (owner's decision, 2026-12-26): the card has no link and next.config.ts
// sends the detail pages back to /datasets. Take a slug out to open it again.
// osh-synonym-vocab also has its downloads closed in ai-api/app/safetybread_apps.py until the
// terms of use of four sources are confirmed; the others wait for the NAS to be mounted.
export const pausedDatasets = [
  "corporate-ohs-disclosures",
  "ei-nhis-life-years-lost",
  "public-ohs-analysis",
  "osh-support-programs",
  "osh-synonym-vocab",
];
