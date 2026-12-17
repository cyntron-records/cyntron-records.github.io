/* ============================================================
   CyntrolVS site — EDIT THIS FILE
   All links, brand tickets, screenshots, clips and download
   details are read from here. No build step is needed.
   ============================================================ */
window.CVS = {
  product: "CyntrolVS",
  version: "1.0",
  byline: "by Cyntron Records",

  /* ---- Placeholder mode -----------------------------------
     true  = screenshots, clips and showreel are still mockups.
     false = after you replace the media files, hides the leftover
             "placeholder" labels, file paths and editing hints.
     --------------------------------------------------------- */
  placeholders: true,

  /* ---- Download ------------------------------------------- */
  download: {
    // Paste a full https link here. On GitHub, attach the installer to a
    // Release and paste that link (repo files over 100 MB are rejected).
    url: "downloads/CyntrolVS-Setup.exe",
    fileName: "CyntrolVS-Setup.exe",
    size: "420 MB",
    available: false, // set to true once the installer file/URL is live
    note: "Windows 10 / 11 · 64-bit · Free",
    requirements: [
      ["System", "Windows 10 / 11, 64-bit"],
      ["CPU", "4 cores or better"],
      ["Memory", "8 GB RAM recommended"],
      ["Graphics", "OpenGL 3.0 GPU (integrated is fine)"],
      ["Disk", "About 500 MB + room for exports"],
      ["Audio", "MP3, WAV, FLAC, OGG, M4A, AAC"],
      ["Video", "MP4, MOV, MKV, WebM, AVI, images"]
    ]
  },

  /* ---- Links ---------------------------------------------- */
  links: {
    cyntron: "https://cyntron-records.github.io/",
    github: "",                       // optional: repo / releases page
    discord: "https://discord.gg/C9TgWUKtp7",
    youtube: "https://www.youtube.com/@CyntronRecords",
    instagram: "https://www.instagram.com/prodby.softmap/",
    email: ""                         // e.g. "mailto:press@example.com"; empty hides the Email button on press.html
  },

  /* ---- 23 brand tickets -----------------------------------
     The ticket marquee shows this list in a loop.
     To use a real logo: put the image in assets/brands/ and set
     logo: "assets/brands/your-logo.png" (or .svg / .webp).
     Leave logo as "" to show the built-in placeholder mark.
     --------------------------------------------------------- */
  brands: [
    { name: "Brand 01", logo: "", url: "" },
    { name: "Brand 02", logo: "", url: "" },
    { name: "Brand 03", logo: "", url: "" },
    { name: "Brand 04", logo: "", url: "" },
    { name: "Brand 05", logo: "", url: "" },
    { name: "Brand 06", logo: "", url: "" },
    { name: "Brand 07", logo: "", url: "" },
    { name: "Brand 08", logo: "", url: "" },
    { name: "Brand 09", logo: "", url: "" },
    { name: "Brand 10", logo: "", url: "" },
    { name: "Brand 11", logo: "", url: "" },
    { name: "Brand 12", logo: "", url: "" },
    { name: "Brand 13", logo: "", url: "" },
    { name: "Brand 14", logo: "", url: "" },
    { name: "Brand 15", logo: "", url: "" },
    { name: "Brand 16", logo: "", url: "" },
    { name: "Brand 17", logo: "", url: "" },
    { name: "Brand 18", logo: "", url: "" },
    { name: "Brand 19", logo: "", url: "" },
    { name: "Brand 20", logo: "", url: "" },
    { name: "Brand 21", logo: "", url: "" },
    { name: "Brand 22", logo: "", url: "" },
    { name: "Brand 23", logo: "", url: "" }
  ],

  /* ---- Placeholder screenshots ----------------------------
     Replace the image files in assets/screenshots/ (keep the
     same names), or change the src / captions below.
     --------------------------------------------------------- */
  screenshots: [
    { src: "assets/screenshots/editor.jpg", title: "Project home", tag: "Projects", text: "Create, rename, preview and open every project." },
    { src: "assets/screenshots/layers.jpg", title: "Layer stack", tag: "Layers", text: "Background, lines, particles and text + character." },
    { src: "assets/screenshots/reaction.jpg", title: "Reaction engine", tag: "Reaction", text: "Pulse, shake, tremor, bloom and flash on every beat." },
    { src: "assets/screenshots/effects.jpg", title: "Intro & outro", tag: "Effects", text: "Bubble lens intro and the listen-on-all-platforms outro." },
    { src: "assets/screenshots/export.jpg", title: "Export", tag: "Export", text: "Resolution, frame rate, quality and progress in one place." },
    { src: "assets/screenshots/vertical.jpg", title: "Vertical canvas", tag: "1080 × 1920", text: "Switch to vertical or square with one click." }
  ],

  /* ---- Placeholder clips ----------------------------------
     Replace the MP4 files in assets/video/ (same names) and
     the posters next to them.
     --------------------------------------------------------- */
  clips: [
    { title: "Falling", meta: "Super slowed · 9:16", video: "assets/video/clip-01.mp4", poster: "assets/video/clip-01-poster.jpg" },
    { title: "Deixa Girar", meta: "Brazilian phonk · 9:16", video: "assets/video/clip-02.mp4", poster: "assets/video/clip-02-poster.jpg" },
    { title: "Vem Cantante", meta: "Slowed + reverb · 9:16", video: "assets/video/clip-03.mp4", poster: "assets/video/clip-03-poster.jpg" }
  ],

  showreel: {
    video: "assets/video/showreel.mp4",
    poster: "assets/video/showreel-poster.jpg"
  },

  /* ---- Launch gate + countdown ----------------------------
     Before this year's date: the site shows only the countdown.
     After the date: the full site shows, and stays visible.
     Default: Dec 26, 4:00 PM Mountain Time (timeZone handles
     daylight saving: MDT in summer, MST in winter).
     Set enabled to false to show the full site right away.
     --------------------------------------------------------- */
  countdown: {
    enabled: true,
    dateLabel: "Dec 26 · 4:00 PM MT",
    month: 12,
    day: 26,
    hour: 16,
    minute: 0,
    timeZone: "America/Denver"
  }
};
