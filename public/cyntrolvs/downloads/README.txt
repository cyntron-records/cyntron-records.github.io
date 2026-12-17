CyntrolVS installer folder
==========================

The Download buttons stay disabled until you set download.available to true
in js/config.js and give download.url a working link.

Do not commit the installer here: it is about 420 MB, and GitHub rejects
normal repository files over 100 MB. Attach CyntrolVS-Setup.exe to a
GitHub Release instead, copy the release asset link, and paste it into
js/config.js -> download.url.

Full steps are in README.md, section 4 ("Turn on the download button").
