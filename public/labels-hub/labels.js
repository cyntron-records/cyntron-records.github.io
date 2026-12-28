/* ============================================================
   Cyntron Records: labels hub data
   All label info lives here. Edit this file to change the page.

   HOW TO ADD A LINK
   Add an object to the label's "links" array:
     { type: "instagram", url: "https://instagram.com/yourhandle" }
   Link types with a built-in icon: site, distribution, instagram,
   youtube, spotify, tiktok, x, soundcloud. Any other type still works
   as a plain button (the type becomes the button text).
   Add "label" to a link to change its button text:
     { type: "site", url: "https://...", label: "News" }

   DISTRIBUTION PAGES
   Every label card links to that label's distribution page on the
   main site: https://cyntron-records.github.io/#/manage/<slug>/distribution
   Slugs match the site's label list: cyntron, pmsbf, bs, apex,
   prism, luxe, project1, adx, kx.

   A card shows "Coming soon" while its "links" array is empty.
   As soon as it has one link, the card shows buttons instead.

   Example:
     {
       name: "BS RECORDS",
       description: "Brazilian funk label, managed by Cyntron Records.",
       accent: "#f5a524",
       mark: "BS",
       links: [
         { type: "distribution", url: "https://cyntron-records.github.io/#/manage/bs/distribution" },
         { type: "instagram", url: "https://instagram.com/example" },
       ],
     },
   ============================================================ */

window.LABELS = [
  {
    name: "Cyntron Records",
    description: "Main label. Brazilian funk, run by Cyntron Records.",
    accent: "#e0362f",
    mark: "CR",
    featured: true,
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/cyntron/distribution" },
      { type: "site", url: "https://cyntron-records.github.io/" },
    ],
  },
  {
    name: "PMSBF Records",
    description: "Brazilian funk label, managed by Cyntron Records.",
    accent: "#8b5cf6",
    mark: "PM",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/pmsbf/distribution" },
    ],
  },
  {
    name: "BS RECORDS",
    description: "Brazilian funk label, managed by Cyntron Records.",
    accent: "#f5a524",
    mark: "BS",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/bs/distribution" },
    ],
  },
  {
    name: "Apex Media",
    description: "Music label, managed by Cyntron Records.",
    accent: "#22d3ee",
    mark: "AM",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/apex/distribution" },
    ],
  },
  {
    name: "Prism Records",
    description: "Music label, managed by Cyntron Records.",
    accent: "#f472b6",
    mark: "PR",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/prism/distribution" },
    ],
  },
  {
    name: "LUXE FUNK",
    description: "Brazilian funk label, managed by Cyntron Records.",
    accent: "#e5c07b",
    mark: "LF",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/luxe/distribution" },
    ],
  },
  {
    name: "Project_1",
    description: "Music label, managed by Cyntron Records.",
    accent: "#34d399",
    mark: "P1",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/project1/distribution" },
    ],
  },
  {
    name: "ADX Records",
    description: "Music label, managed by Cyntron Records.",
    accent: "#60a5fa",
    mark: "ADX",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/adx/distribution" },
    ],
  },
  {
    name: "KX Records",
    description: "Music label, managed by Cyntron Records.",
    accent: "#fb923c",
    mark: "KX",
    links: [
      { type: "distribution", url: "https://cyntron-records.github.io/#/manage/kx/distribution" },
    ],
  },
];

/* Slots shown on cards that do not have links yet. */
window.COMING_SOON_SLOTS = ["site", "instagram", "youtube", "spotify"];
