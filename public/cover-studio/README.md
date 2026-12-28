# Cyntron Records Cover Studio

Published at **https://cyntron-records.github.io/cover-studio/**.

This folder is the complete page for the Cyntron Records site. It lives under `public/`, so the Vite build copies it to `dist/cover-studio/` and the GitHub Pages workflow deploys it. Do not edit `dist/` by hand.

- Open `index.html` to use the tool.
- `templates.js` is the single data file for labels, palettes, fonts, demo text and the 36 designs.
- `styles.css` uses the Cyntron Records UI tokens (ink and paper, signal red, Inter and Instrument Serif).
- The font families load from Google Fonts, the same way the main site loads Inter and Instrument Serif. The offline copy of this tool keeps the same fonts on disk.
- The main site, `cover-art-studio.html`, and the deploy workflow are not changed by this folder.
