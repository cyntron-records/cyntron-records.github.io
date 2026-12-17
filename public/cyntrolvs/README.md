# CyntrolVS website

Static marketing site for **CyntrolVS** by Cyntron Records. No build step, no dependencies, no framework. Open `index.html` in a browser, or upload the **contents of this folder** to GitHub Pages or any static host.

## Upload to GitHub Pages

This folder is ready to upload as a repository. Every path is relative, so the site works at the repository address (`https://YOUR-NAME.github.io/REPO/`).

**Option 1 — upload from the GitHub website**

1. Create a new **Public** repository. For the Cyntron organization, name it `cyntrolvs` so the site lives at `https://cyntron-records.github.io/cyntrolvs/`.
2. On the empty repository page, click **uploading an existing file**.
3. Drag the **contents** of this folder into the browser: `index.html`, `press.html`, `README.md`, `.nojekyll`, `.gitignore`, and the `assets/`, `css/`, `js/` and `downloads/` folders. Upload the contents, not the outer `cyntrolvs-site` folder itself, or `index.html` ends up one level too deep.
4. Click **Commit changes**.
5. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch **main** (or your default branch), folder **/(root)**, then **Save**.
6. Wait about a minute. Your site is live at `https://YOUR-NAME.github.io/REPO/`.

**Option 2 — push with Git**

```bash
cd cyntrolvs-site
git init -b main
git add .
git commit -m "CyntrolVS website"
git remote add origin https://github.com/YOUR-NAME/cyntrolvs.git
git push -u origin main
```

Then turn on Pages as in step 5 above.

`.nojekyll` tells GitHub Pages to serve the files as they are, without running Jekyll. If the browser upload skips dotfiles, add it with **Add file → Create new file** (file name `.nojekyll`, leave it empty, commit).

**After the first upload:** replace the brand rows, media and installer link (sections 1–4), then change the `og:image` meta tag in `index.html` and `press.html` to the full live URL (section 5). If your repository is not `cyntron-records/cyntrolvs`, also update the `Web` fact in `press.html` and the iframe address in section 6.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Main product page: hero, 23-brand ticket rail, showreel, 3D layer explorer, beat-sync monitor, intro/outro demos, clips + screenshots gallery, export formats, FAQ, download. |
| `press.html` | Press kit + changelog: v1.0 release notes, boilerplate, fast facts, logo downloads, press contact. |
| `js/config.js` | **Edit this file first.** Links, 23 brands, screenshots, clips, showreel, download settings. |
| `js/main.js` | All interactions. You usually do not need to change it. |
| `css/style.css` | All styles. |
| `assets/` | Images, fonts, placeholder screenshots and videos. |

## See it locally

Double-click `index.html`, or run a local server from this folder:

```
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.

## 1. Replace the 23 brand tickets

All tickets come from the `brands` list in `js/config.js`. It has 23 rows, from `Brand 01` to `Brand 23`.

```js
{ name: "Your Brand", logo: "assets/brands/your-brand.png", url: "https://example.com" },
```

- Put logo files in `assets/brands/` (PNG, SVG, WebP or JPG; transparent PNG/SVG looks best).
- `name` is printed on the ticket. It is cut off with `…` if it is very long.
- `logo` empty (`""`) shows the built-in placeholder mark.
- A missing or broken logo file falls back to the placeholder mark by itself.
- `url` is optional. Add it and the ticket becomes a clickable link.
- The rail loops with two copies of the list. You can have more or fewer than 23 brands: the ticket count chip, the hero proof line, the brands eyebrow, the rail footer line and the large faint background number all update from the list. Only the `<noscript>` fallback text still says "23".

## 2. Replace screenshots

Replace these files in `assets/screenshots/` and keep the same names:

`editor.jpg` (Project home) · `layers.jpg` (Layer stack) · `reaction.jpg` (Reaction engine) · `effects.jpg` (Intro & outro) · `export.jpg` (Export) · `vertical.jpg` (Vertical canvas)

- Recommended size: **1600 × 1000** JPG (16:10). The lightbox uses the same file, so use a sharp image.
- To rename, add or remove screenshots, edit the `screenshots` list in `js/config.js` (`src`, `title`, `tag`, `text`).
- The gallery cards, captions and lightbox are built from that list. No HTML edits are needed.

## 3. Replace videos

| File | Where it is used | Format |
| --- | --- | --- |
| `assets/video/showreel.mp4` | Big showreel player | 16:9 MP4 (H.264 + AAC) |
| `assets/video/showreel-poster.jpg` | Cover image before play | 1280 × 720 JPG |
| `assets/video/clip-01.mp4`, `clip-02.mp4`, `clip-03.mp4` | Three vertical clips in the gallery | 9:16 MP4 (H.264 + AAC) |
| `assets/video/clip-01-poster.jpg` … `clip-03-poster.jpg` | Posters for those clips | 540 × 960 JPG |

- Keep the same file names and nothing else needs editing. Or change the paths in `js/config.js` under `clips` and `showreel`.
- Clips are muted, loop and play when they scroll into view. The showreel plays with sound when clicked.
- If a clip has different title/meta text, edit `title` and `meta` in `js/config.js`.
- Export real clips as H.264 MP4 (`-pix_fmt yuv420p -movflags +faststart`) so they play in every browser.

### Turn off placeholder mode

Once your real screenshots, clips and showreel are in place, set `placeholders: false` in `js/config.js`. That hides the leftover helper text automatically:

- the "Placeholder video" tag, the "0:10 · replace assets/video/showreel.mp4" hint and the gallery note about swapping files
- the "Edit js/config.js..." hint beside the brand rail and "Placeholder media ready to replace" in the footer
- the file path under each clip and the placeholder note on `press.html`
- "placeholder screenshot" / "placeholder clip" from alt and ARIA text, and "placeholders" from the clip and screenshot grid labels

The baked-in "PLACEHOLDER" marks disappear only when you replace the image and video files themselves.

## 4. Turn on the download button

The download button is deliberately disabled while the installer placeholder is live. The local installer is about 420 MB. GitHub rejects normal repository files over 100 MB, so on a GitHub Pages site attach the installer to a Release and link to that.

1. Make the installer reachable with a direct link:
   - **GitHub Releases (recommended):** on your repository page open **Releases → Draft a new release**, attach `CyntrolVS-Setup.exe`, publish, then copy the file link. It looks like `https://github.com/USER/REPO/releases/download/v1.0/CyntrolVS-Setup.exe`.
   - **Other host:** upload the installer there and copy the direct `https://` link.
   - A small file can also go in `downloads/` and be linked as `downloads/CyntrolVS-Setup.exe`.
2. In `js/config.js` edit the `download` block:

```js
download: {
  url: "https://github.com/USER/REPO/releases/download/v1.0/CyntrolVS-Setup.exe",
  fileName: "CyntrolVS-Setup.exe",
  size: "420 MB",
  available: true, // <- set to true once the link works
  ...
}
```

Until `available` is `true`, a click shows a toast instead of downloading a missing file. Update `size` if the installer size changes.

## 5. Links, contact and images

In `js/config.js` → `links`:

- `cyntron` — Cyntron Records site (default `https://cyntron-records.github.io/`).
- `discord`, `youtube`, `instagram` — real Cyntron links are already set.
- `email` — empty by default, and the "Email the team" button on `press.html` stays hidden while it is empty. Set it to a real link such as `"mailto:press@yourdomain.com"` (a plain `"press@yourdomain.com"` also works) to show the button.
- `github` — optional, not shown anywhere yet.

Replace these files if you need to:

- `assets/img/app-icon.png` — app icon (used in header, download card, press page).
- `assets/img/mark.svg` and `favicon.svg` — logo mark in header/footer/favicon. Each has its own copy; replace both.
- `assets/img/og-cyntrolvs.jpg` — 1200 × 630 share image for social posts.

When the site is live, change the `og:image` meta tag in `index.html` and `press.html` to the full URL (for example `https://cyntron-records.github.io/cyntrolvs/assets/img/og-cyntrolvs.jpg`), because social sites need an absolute image URL.

## 6. Put it on the Cyntron website

All paths are relative, so the folder works at a subpath.

**Option A — inside the existing Cyntron Records site repo (current setup):**

The Cyntron Records site is a Vite + React app. Its workflow (`npm run build`) copies `public/` into `dist/` and publishes `dist/`. This folder lives at `public/cyntrolvs/` and goes live at `https://cyntron-records.github.io/cyntrolvs/` on the next build.

1. Keep this folder at `public/cyntrolvs/` in the Cyntron repo.
2. The Cyntron site top bar (`src/components/Navbar.tsx`) has a "CyntrolVS" link to `cyntrolvs/`. It is in the desktop nav and in the mobile menu.
3. On this site, the "Cyntron Records" button in the top bar opens `https://cyntron-records.github.io/`. Change the address in `js/config.js` → `links.cyntron` if the main site moves.
4. Push to `main` or run the **Deploy to GitHub Pages** workflow. `.github/workflows/deploy.yml` builds the site and publishes `dist/`.

Do not edit `dist/cyntrolvs/` by hand. Vite replaces it on each build. Edit the files here instead.

**Option B — separate repo named `cyntrolvs` in the `cyntron-records` organization:**

1. Upload the contents of this folder to a repository named `cyntrolvs` (see "Upload to GitHub Pages" at the top).
2. Turn on Pages. The address becomes `https://cyntron-records.github.io/cyntrolvs/`.
3. Link to `https://cyntron-records.github.io/cyntrolvs/` from the Cyntron site.

**Option C — same host, different path** (e.g. `cyntronrecords.com/tools/cyntrolvs/`): upload the folder there, no code changes needed unless you use absolute links.

**Embedding a piece of it inside the Cyntron site:** use an iframe of the published page, for example:

```html
<iframe src="https://cyntron-records.github.io/cyntrolvs/" title="CyntrolVS" style="width:100%;height:720px;border:0;border-radius:20px" loading="lazy"></iframe>
```

Add `#brands` to the URL to open on the ticket rail, or just link to the page. Do not copy a single `<section>` on its own: the brand tickets, clips and screenshot cards are built by JavaScript, so a copied section also needs the SVG icon sprite, the matching CSS and both `js/config.js` and `js/main.js`. Keeping this folder as its own page and pointing Cyntron's nav at it (or embedding it with the iframe above) is the simplest option.

## 7. Edit text and press page

- Most copy is plain text in `index.html` (and `press.html`).
- FAQ items are `<details>` blocks in `index.html` under `#faq`. Add or remove them freely.
- The "Release notes" card on the home page ("Everything you need for a release visual.") and the timeline on `press.html` repeat the same release notes. Update both when you ship a version.
- Colours and fonts live at the top of `css/style.css` in `:root`. The palette matches the app icon: navy darks (`#060b16` / `#0a1426`), blue accent (`#2f6fc4`) and sky-blue glow (`#4f9ff0` / `#9ad5f9`), on a cool light paper (`#f2f5fa`).
- The launch gate is the `#gate` section in `index.html` and reads its date from `countdown` in `js/config.js` (default: Dec 26 of this year, 4:00 PM Mountain Time, time zone `America/Denver`). Before that time, visitors see only the countdown (and `press.html` sends them to the home page). At that time, the countdown switches to the full site and stays off. After that date has passed, the full site always shows. Set `enabled: false` to skip the gate. Change `month`, `day`, `hour`, `minute` or `timeZone` to move the date.

## Notes

- **Reduced motion:** if a visitor's system has reduced motion on, animations, the ticket rail, the 3D tilt and the demo loops stop, and all content stays visible.
- **Fonts:** headings and body text load Archivo, Barlow Condensed and DM Sans from Google Fonts (internet needed for those exact fonts; system fonts are used as fallback). The outro demo uses a bundled copy of Poppins (`assets/fonts/Poppins-Regular.ttf`, SIL OFL).
- **Placeholder media:** the screenshots, showreel and clips are generated mockups themed around CyntrolVS. They contain "PLACEHOLDER" labels. Replace them with real captures, then set `placeholders: false` (section 3) before launch.
- **Copy to confirm before launch:** the site says CyntrolVS is free, has no watermark, runs on Windows 10 / 11 (64-bit) and that the installer is 420 MB (the size of the local `CyntrolVS-Setup.exe`). These claims appear in the FAQ, the download section and `press.html`. Change them if any are not accurate for your release.
- **No tracking, no cookies, no external scripts** other than the Google Fonts stylesheet.
