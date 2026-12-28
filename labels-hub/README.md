# Cyntron Records: Labels Hub (legacy local copy)

> **Moved:** the live labels hub is now part of the main site at `/#/labels` (and `/labels/`),
> with the site nav and footer. Edit it in `src/labelsHub.ts` and `src/components/LabelsHubView.tsx`.
> This folder is only the old standalone copy; it is not deployed.

A static one-page hub for the labels managed by Cyntron Records. No build step.
It is a separate folder, so it does not touch the main Cyntron Records site.

A copy of this folder is served by the main site at `public/labels-hub/`.
The main site nav opens it in a new tab under Labels > Labels hub.
When you edit `labels.js` here, copy the changed files to `public/labels-hub/` too.

## Files

- `index.html`: page structure (header, label grid, footer)
- `styles.css`: dark theme and responsive card grid
- `labels.js`: all label data (edit this file)
- `app.js`: builds the cards from `labels.js`

## Preview locally

Open `labels-hub/index.html` in a browser. That is enough.

Or serve the folder with a small local server:

```bash
cd labels-hub
python -m http.server 5500
```

Then open http://127.0.0.1:5500 in a browser.

## Edit labels

All label data is at the top of `labels.js`, in `window.LABELS`.
Each label has:

- `name`: label name
- `description`: short neutral line
- `accent`: accent color (hex), used for the tile, glow and buttons
- `mark`: short text in the letter tile (1 to 3 characters)
- `links`: array of links, for example `{ type: "site", url: "https://..." }`

Link types with a built-in icon: `site`, `distribution`, `instagram`,
`youtube`, `spotify`, `tiktok`, `x`, `soundcloud`. Other types still work as
plain buttons. Add a `label` field to change a button's text.

Every label already links to its own distribution page on the main site
through a `distribution` link:

```
https://cyntron-records.github.io/#/manage/<slug>/distribution
```

Slugs: `cyntron`, `pmsbf`, `bs`, `apex`, `prism`, `luxe`, `project1`, `adx`,
`kx`. The page shows live data for that label in Label ops on the main site.
A `distribution` button is styled as the main button on the card; `site` is
styled that way only when the card has no `distribution` link.

To add a link, add it to the label's `links` array:

```js
links: [
  { type: "distribution", url: "https://cyntron-records.github.io/#/manage/bs/distribution" },
  { type: "instagram", url: "https://instagram.com/example" },
],
```

A card shows "Coming soon" placeholder slots while `links` is empty. As soon as
it has one link, the card shows buttons instead. You can change the placeholder
slots in `window.COMING_SOON_SLOTS`.

## Publish on GitHub Pages

1. Create a new **public** repository on GitHub.
2. Push the **contents of the `labels-hub/` folder** to the root of the new repo
   (so `index.html` is at the top level of the repo, not inside a subfolder).
3. In the repo, open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select branch **main** and folder **/ (root)**, then click **Save**.
6. Wait a minute. The site is at `https://<username>.github.io/<repo-name>/`.

Do not change the main Cyntron Records site repo for this.
