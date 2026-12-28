/* Cyntron Records: labels hub renderer.
   Reads window.LABELS and window.COMING_SOON_SLOTS from labels.js. */

(function () {
  "use strict";

  var grid = document.getElementById("label-grid");
  if (!grid || !Array.isArray(window.LABELS)) return;

  var LINK_TYPES = {
    site: { label: "Website", icon: "globe" },
    distribution: { label: "Distribution", icon: "truck" },
    instagram: { label: "Instagram", icon: "instagram" },
    youtube: { label: "YouTube", icon: "youtube" },
    spotify: { label: "Spotify", icon: "spotify" },
    tiktok: { label: "TikTok", icon: "music" },
    x: { label: "X", icon: "x" },
    soundcloud: { label: "SoundCloud", icon: "cloud" },
  };

  var ICONS = {
    globe:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 9h-3a15 15 0 0 0-1.2-5.3A8 8 0 0 1 18.9 11ZM12 4.2c.8 1 1.7 3.3 1.9 6.8h-3.8c.2-3.5 1.1-5.8 1.9-6.8ZM5.1 11a8 8 0 0 1 4.2-5.3A15 15 0 0 0 8.1 11h-3Zm0 2h3c.1 1.9.5 3.7 1.2 5.3A8 8 0 0 1 5.1 13Zm5 0h3.8c-.2 3.5-1.1 5.8-1.9 6.8-.8-1-1.7-3.3-1.9-6.8Zm4.6 5.3c.7-1.6 1.1-3.4 1.2-5.3h3a8 8 0 0 1-4.2 5.3Z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.3 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.3-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.3-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.1 0-3.5 0-4.7.1-1.1.1-1.5.2-1.9.3-.5.2-.8.4-1.1.7-.3.3-.5.6-.7 1.1-.1.4-.3.8-.3 1.9-.1 1.2-.1 1.6-.1 4.7s0 3.5.1 4.7c.1 1.1.2 1.5.3 1.9.2.5.4.8.7 1.1.3.3.6.5 1.1.7.4.1.8.3 1.9.3 1.2.1 1.6.1 4.7.1s3.5 0 4.7-.1c1.1-.1 1.5-.2 1.9-.3.5-.2.8-.4 1.1-.7.3-.3.5-.6.7-1.1.1-.4.3-.8.3-1.9.1-1.2.1-1.6.1-4.7s0-3.5-.1-4.7c-.1-1.1-.2-1.5-.3-1.9-.2-.5-.4-.8-.7-1.1-.3-.3-.6-.5-1.1-.7-.4-.1-.8-.3-1.9-.3-1.2-.1-1.6-.1-4.7-.1Zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8Zm0 8.1a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm5.1-8.4a1.1 1.1 0 1 1 0 2.3 1.1 1.1 0 0 1 0-2.3Z"/></svg>',
    youtube:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3-5.2 3Z"/></svg>',
    spotify:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.4 14.4a.7.7 0 0 1-.9.2c-2.5-1.5-5.7-1.9-9.4-1a.7.7 0 1 1-.3-1.3c4.1-1 7.6-.5 10.5 1.2.3.2.4.6.1.9Zm1.2-2.7a.8.8 0 0 1-1.1.3c-2.8-1.7-7.1-2.3-10.4-1.2a.8.8 0 1 1-.5-1.6c3.8-1.2 8.5-.6 11.8 1.4.4.2.5.7.2 1.1Zm.1-2.8c-3.4-2-9-2.2-12.2-1.2a1 1 0 1 1-.6-1.9c3.7-1.1 9.9-.9 13.8 1.4a1 1 0 0 1-1 1.7Z"/></svg>',
    truck:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v2h3.3a1 1 0 0 1 .8.4l2.7 3.6a1 1 0 0 1 .2.6V15a1 1 0 0 1-1 1h-1.1a3 3 0 0 0-5.8 0H9.9a3 3 0 0 0-5.8 0H4a1 1 0 0 1-1-1V6Zm12 4v4h4.5l-1.9-2.5a1 1 0 0 0-.8-.4H15ZM7.5 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm10 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/></svg>',
    music:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4v11.5a3 3 0 1 1-2-2.8V7.6l-7 1.6v8.3a3 3 0 1 1-2-2.8V6.6L20 4Z"/></svg>',
    x:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.7 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.7 3Zm-1.1 16.2h1.7L7.5 4.7H5.7l10.9 14.5Z"/></svg>',
    cloud:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.5 10.2A6.1 6.1 0 0 0 6.6 9.3 4.6 4.6 0 0 0 7 18.5h11a4.2 4.2 0 0 0 .5-8.3Zm-2.3 6.5h-1.5V9.6l-2.2 1.3-.8-1.3 3.3-2h1.2v9.1Z"/></svg>',
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function capitalize(str) {
    str = String(str || "link");
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function buildCard(label) {
    var accent = /^#[0-9a-fA-F]{3,8}$/.test(label.accent || "") ? label.accent : "#e0362f";
    var card = el("article", "card" + (label.featured ? " featured" : ""));
    card.style.setProperty("--accent-card", accent);

    var top = el("div", "card-top");
    var mark = String(label.mark || label.name || "?").slice(0, 3);
    var tile = el("div", "tile" + (mark.length > 2 ? " wide" : ""), mark);
    tile.setAttribute("aria-hidden", "true");
    top.appendChild(tile);

    var headings = el("div", "card-headings");
    headings.appendChild(el("h2", null, label.name || "Untitled label"));
    if (label.featured) headings.appendChild(el("span", "badge", "Main label"));
    top.appendChild(headings);
    card.appendChild(top);

    card.appendChild(el("p", null, label.description || ""));

    var links = Array.isArray(label.links) ? label.links.filter(function (l) {
      return l && typeof l.url === "string" && l.url.trim();
    }) : [];

    if (links.length > 0) {
      var linksWrap = el("div", "links");
      var hasDistribution = links.some(function (item) {
        return String(item.type || "").toLowerCase() === "distribution";
      });
      links.forEach(function (link) {
        var type = String(link.type || "link").toLowerCase();
        var info = LINK_TYPES[type];
        var fallback = info ? info.label : capitalize(type);
        var custom = typeof link.label === "string" && link.label.trim() ? link.label.trim() : "";
        var text = custom || fallback;
        var primary = type === "distribution" || (type === "site" && !hasDistribution);
        var a = el("a", "btn" + (primary ? " primary" : ""));
        a.href = link.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        var icon = info && ICONS[info.icon];
        if (icon) a.insertAdjacentHTML("afterbegin", icon);
        a.appendChild(document.createTextNode(text));
        a.setAttribute("aria-label", (label.name || "Label") + " on " + text);
        linksWrap.appendChild(a);
      });
      card.appendChild(linksWrap);
    } else {
      var slots = el("div", "slots");
      slots.appendChild(el("span", "soon-label", "Coming soon"));
      var slotTypes = Array.isArray(window.COMING_SOON_SLOTS) && window.COMING_SOON_SLOTS.length
        ? window.COMING_SOON_SLOTS
        : ["site", "instagram", "youtube", "spotify"];
      slotTypes.forEach(function (type) {
        var info = LINK_TYPES[type];
        slots.appendChild(el("span", "slot", info ? info.label : capitalize(type)));
      });
      card.appendChild(slots);
    }

    return card;
  }

  var fragment = document.createDocumentFragment();
  window.LABELS.forEach(function (label) {
    fragment.appendChild(buildCard(label));
  });
  grid.appendChild(fragment);
})();
