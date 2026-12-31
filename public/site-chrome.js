/* Cyntron Records shared site chrome.
   Adds the main floating pill navbar to the standalone pages (Cover Studio,
   Smart Links, CyntrolVS, Topo, Promo Loop, Demo Digest, First Press and the
   old cover editor). Entries mirror src/nav.ts; staff rules mirror src/roles.ts.
   Load it with <script src=".../site-chrome.js" defer></script>. */
(function () {
  'use strict';
  var script = document.currentScript || document.querySelector('script[src$="site-chrome.js"]');
  if (!script) return;
  var root = new URL('.', script.src).href;
  var ICONS = {"music":"<path d=\"M9 18V5l12-2v13\"/><circle cx=\"6\" cy=\"18\" r=\"3\"/><circle cx=\"18\" cy=\"16\" r=\"3\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><path d=\"M16 3.128a4 4 0 0 1 0 7.744\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/>","upload":"<path d=\"M12 3v12\"/><path d=\"m17 8-5-5-5 5\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/>","layout-grid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>","user-plus":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\"/><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\"/>","globe-2":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"/><path d=\"M2 12h20\"/>","truck":"<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\"/><path d=\"M15 18H9\"/><path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\"/><circle cx=\"17\" cy=\"18\" r=\"2\"/><circle cx=\"7\" cy=\"18\" r=\"2\"/>","shopping-bag":"<path d=\"M16 10a4 4 0 0 1-8 0\"/><path d=\"M3.103 6.034h17.794\"/><path d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\"/>","wrench":"<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\"/>","package":"<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\"/><path d=\"M12 22V12\"/><polyline points=\"3.29 7 12 12 20.71 7\"/><path d=\"m7.5 4.27 9 5.15\"/>","sparkles":"<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/><path d=\"M20 2v4\"/><path d=\"M22 4h-4\"/><circle cx=\"4\" cy=\"20\" r=\"2\"/>","link-2":"<path d=\"M9 17H7A5 5 0 0 1 7 7h2\"/><path d=\"M15 7h2a5 5 0 1 1 0 10h-2\"/><line x1=\"8\" x2=\"16\" y1=\"12\" y2=\"12\"/>","clipboard-list":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M12 11h4\"/><path d=\"M12 16h4\"/><path d=\"M8 11h.01\"/><path d=\"M8 16h.01\"/>","radio":"<path d=\"M16.247 7.761a6 6 0 0 1 0 8.478\"/><path d=\"M19.075 4.933a10 10 0 0 1 0 14.134\"/><path d=\"M4.925 19.067a10 10 0 0 1 0-14.134\"/><path d=\"M7.753 16.239a6 6 0 0 1 0-8.478\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>","clapperboard":"<path d=\"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z\"/><path d=\"m6.2 5.3 3.1 3.9\"/><path d=\"m12.4 3.4 3.1 4\"/><path d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z\"/>","video":"<path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\"/><rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\"/>","palette":"<path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z\"/><circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>","repeat-2":"<path d=\"m2 9 3-3 3 3\"/><path d=\"M13 18H7a2 2 0 0 1-2-2V6\"/><path d=\"m22 15-3 3-3-3\"/><path d=\"M11 6h6a2 2 0 0 1 2 2v10\"/>","mail":"<path d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\"/><rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/>","building-2":"<path d=\"M10 12h4\"/><path d=\"M10 8h4\"/><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\"/><path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\"/><path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\"/>","megaphone":"<path d=\"M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z\"/><path d=\"M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14\"/><path d=\"M8 6v8\"/>","shield":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/>","chevron-down":"<path d=\"m6 9 6 6 6-6\"/>","home":"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>","log-out":"<path d=\"m16 17 5-5-5-5\"/><path d=\"M21 12H9\"/><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/>","menu":"<path d=\"M4 5h16\"/><path d=\"M4 12h16\"/><path d=\"M4 19h16\"/>","x":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>","user":"<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>","external-link":"<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>"};
  var STAFF_ROLES = ['a&r', 'mod', 'admin'];
  var ROLE_LABEL = { artist: 'Artist', cover: 'Cover artist', editor: 'Editor', 'a&r': 'A&R', mod: 'Mod', admin: 'Admin' };
  var LABEL_LIST = [
    ['Cyntron Records', 'cyntron'], ['PMSBF Records', 'pmsbf'], ['BS RECORDS', 'bs'],
    ['Apex Media', 'apex'], ['Prism Records', 'prism'], ['LUXE FUNK', 'luxe'],
    ['Project_1', 'project1'], ['ADX Records', 'adx'], ['KX Records', 'kx']
  ];

  var labelItems = LABEL_LIST.map(function (label) {
    return {
      id: 'dist-' + label[1], label: label[0], hint: 'Distribution page', icon: 'truck',
      tab: 'manage/' + label[1] + '/distribution', activeKey: 'distro:' + label[1]
    };
  });
  if (labelItems.length) labelItems[0].divider = 'Distribution pages';

  var NAV = [
    { id: 'site', label: 'Site', items: [
      { id: 'releases', label: 'Releases', hint: 'Latest drops and catalog', icon: 'music', tab: 'releases' },
      { id: 'artists', label: 'Artists', hint: 'Roster and artist pages', icon: 'users', tab: 'artists' },
      { id: 'submit', label: 'Demo Drop', hint: 'Send a demo and track it', icon: 'upload', tab: 'submit' }
    ] },
    { id: 'labels', label: 'Labels', items: [
      { id: 'labels-hub', label: 'Labels hub', hint: 'All nine labels and their links', icon: 'layout-grid', tab: 'labels' },
      { id: 'join', label: 'Join a label', hint: 'Apply to release with a Cyntron label', icon: 'user-plus', tab: 'join' },
      { id: 'labels-overview', label: 'All labels overview', hint: 'Distribution status for every label', icon: 'globe-2', tab: 'manage/all/distribution', activeKey: 'distribution', staff: true, divider: 'Overview' }
    ].concat(labelItems) },
    { id: 'services', label: 'Services', items: [
      { id: 'paid-services', label: 'Paid services', hint: 'Small paid jobs from the label team', icon: 'shopping-bag', tab: 'services/paid', activeKey: 'services/paid' },
      { id: 'label-services', label: 'Label services', hint: 'Hands-on label work for artists', icon: 'wrench', tab: 'services' },
      { id: 'promo-bundles', label: 'Promo bundles', hint: 'Paid release promo packages', icon: 'package', tab: 'promo' },
      { id: 'cover-studio-premium', label: 'Cover Studio Premium', hint: 'Paid cover art packages', icon: 'sparkles', tab: 'cover-premium' },
      { id: 'smart-links-pro', label: 'Smart Links Pro', hint: 'Pro release link plans', icon: 'link-2', href: 'smart-links/pro/' },
      { id: 'services-smart-link-orders', label: 'Smart Links Pro requests', hint: 'Pro requests from the site', icon: 'link-2', tab: 'smart-link-orders', staff: true, divider: 'Order requests' },
      { id: 'services-paid-orders', label: 'Paid service orders', hint: 'Buyer requests from Paid services', icon: 'clipboard-list', tab: 'paid-orders', staff: true }
    ] },
    { id: 'tools', label: 'Tools', items: [
      { id: 'soundlab', label: 'Sound Lab', hint: 'Synth and frequency lab', icon: 'radio', tab: 'soundlab', divider: 'Create' },
      { id: 'cyntrolvs', label: 'CyntrolVS', hint: 'Visualizer editor for Windows', icon: 'clapperboard', href: 'cyntrolvs/' },
      { id: 'topo', label: 'Topo Video Generator', hint: 'Contour-map videos in the browser', icon: 'video', href: 'topo-video-generator.html' },
      { id: 'cover-studio', label: 'Cover Studio', hint: 'Cover art creator', icon: 'palette', href: 'cover-studio/' },
      { id: 'promo-loop', label: 'Promo Loop', hint: 'Vertical and square promo clips', icon: 'repeat-2', href: 'promo-loop.html' },
      { id: 'smart-links', label: 'Smart Links', hint: 'One link to every music platform', icon: 'link-2', href: 'smart-links/' },
      { id: 'demo-digest', label: 'Demo Digest', hint: 'Monday demo summary', icon: 'mail', href: 'demo-digest/' },
      { id: 'tools-desk', label: 'Label ops desk', hint: 'Releases, roster, distribution and team', icon: 'building-2', tab: 'manage', activeKey: 'ops', staff: true, divider: 'Label desk' },
      { id: 'tools-outnow', label: 'Out Now', hint: 'Daily release poster and captions', icon: 'megaphone', tab: 'outnow', staff: true },
      { id: 'tools-admin', label: 'A&R desk', hint: 'Demo queue and review', icon: 'shield', tab: 'admin', staff: true }
    ] }
  ];

  function activeFromPath() {
    var path = location.pathname;
    if (path.indexOf('/cover-art-studio.html') >= 0) return ['cover-studio'];
    if (path.indexOf('/cover-studio/') >= 0) return ['cover-studio'];
    if (path.indexOf('/cyntrolvs/') >= 0) return ['cyntrolvs'];
    if (path.indexOf('/topo-video-generator.html') >= 0) return ['topo'];
    if (path.indexOf('/promo-loop.html') >= 0) return ['promo-loop'];
    if (path.indexOf('/smart-links/pro/') >= 0) return ['smart-links-pro'];
    if (path.indexOf('/smart-links/') >= 0) return ['smart-links'];
    if (path.indexOf('/demo-digest/') >= 0) return ['demo-digest'];
    if (path.indexOf('/first-press.html') >= 0) return ['services/paid'];
    return [];
  }

  function readUser() {
    try { return JSON.parse(localStorage.getItem('cyntron_user') || 'null'); } catch (error) { return null; }
  }
  function rolesOf(user) { return user && Array.isArray(user.roles) ? user.roles : []; }
  function isStaff(user) {
    return !!(user && (user.role === 'admin' || rolesOf(user).some(function (grant) { return STAFF_ROLES.indexOf(grant.role) >= 0; })));
  }
  function roleSummary(user) {
    if (!user) return '';
    var staffGrants = rolesOf(user).filter(function (grant) { return STAFF_ROLES.indexOf(grant.role) >= 0; });
    var strongest = staffGrants.filter(function (grant) { return grant.role === 'admin'; })[0] || staffGrants[0];
    if (user.role === 'admin' && !staffGrants.some(function (grant) { return grant.role === 'admin' && grant.labelSlug === 'cyntron'; })) {
      return 'Cyntron admin';
    }
    if (strongest) return ROLE_LABEL[strongest.role] + (strongest.labelName ? ' · ' + strongest.labelName : '');
    var creator = rolesOf(user)[0];
    if (creator) return ROLE_LABEL[creator.role] || creator.role;
    return ROLE_LABEL[user.role] || user.role || 'Artist';
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function svg(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function sectionsFor(group, staff) {
    var sections = [];
    group.items.forEach(function (item) {
      if (item.staff && !staff) return;
      var heading = item.divider;
      var last = sections[sections.length - 1];
      if (!last || (heading && heading !== last.heading)) sections.push({ heading: heading, items: [item] });
      else last.items.push(item);
    });
    return sections;
  }
  function isItemActive(item, keys) {
    if (item.tab && keys.indexOf(item.activeKey || item.tab) >= 0) return true;
    return !!(item.id && keys.indexOf(item.id) >= 0);
  }
  function itemHref(item) { return item.href ? root + item.href : root + '#/' + item.tab; }
  function renderItem(item, keys) {
    var active = isItemActive(item, keys);
    var cls = 'cxn-item' + (active ? ' is-active' : '');
    var title = (active ? '<span class="cxn-item__mark" aria-hidden="true"></span>' : '') + esc(item.label);
    return '<a class="' + cls + '" href="' + itemHref(item) + '"' + (active ? ' aria-current="page"' : '') +
      (item.external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
      '<span class="cxn-item__icon" aria-hidden="true">' + svg(item.icon) + '</span>' +
      '<span class="cxn-item__text"><span class="cxn-item__title">' + title + '</span>' +
      '<span class="cxn-item__hint">' + esc(item.hint) + '</span></span></a>';
  }
  function sectionsHtml(sections, keys) {
    return sections.map(function (section) {
      return (section.heading ? '<p class="cxn-menu__section">' + esc(section.heading) + '</p>' : '') +
        section.items.map(function (item) { return renderItem(item, keys); }).join('');
    }).join('');
  }

  var user = readUser();
  var headerEl = null;

  function signIn() {
    try { sessionStorage.setItem('cyntron:openAuth', '1'); } catch (error) {}
    location.href = root + '#/';
  }
  function logout() {
    try { localStorage.removeItem('cyntron_token'); localStorage.removeItem('cyntron_user'); } catch (error) {}
    user = null;
    mount();
  }

  function buildHeader() {
    var staff = isStaff(user);
    var keys = activeFromPath();
    var groups = NAV.map(function (group) { return { group: group, sections: sectionsFor(group, staff) }; })
      .filter(function (entry) { return entry.sections.length > 0; });
    function groupActive(entry) {
      return entry.sections.some(function (section) {
        return section.items.some(function (item) { return isItemActive(item, keys); });
      });
    }
    var openGroup = groups.filter(groupActive)[0] || groups[0];
    var initial = user && user.name ? String(user.name)[0].toUpperCase() : 'U';
    var accountId = staff ? 'manage' : 'submit';
    var accountItem = staff
      ? { label: 'Label ops desk', hint: 'Releases, roster, distribution and team', icon: 'building-2' }
      : { label: 'My submissions', hint: 'Send a demo and track it', icon: 'upload' };

    var tabs = groups.map(function (entry) {
      var active = groupActive(entry);
      return '<div class="cxn-group" data-group="' + entry.group.id + '">' +
        '<button type="button" class="cxn-link cxn-trigger' + (active ? ' is-active' : '') + '" aria-expanded="false" aria-controls="cxn-menu-' + entry.group.id + '">' +
        esc(entry.group.label) + svg('chevron-down', 'cxn-caret') + '</button>' +
        '<div class="cxn-menu" id="cxn-menu-' + entry.group.id + '" hidden>' + sectionsHtml(entry.sections, keys) + '</div></div>';
    }).join('');

    var actions = '';
    if (user) {
      if (!staff) {
        actions += '<a class="cxn-btn cxn-btn--accent cxn-cta" href="' + root + '#/submit">' + svg('upload') + ' My submissions</a>';
      }
      actions += '<div class="cxn-group cxn-account">' +
        '<button type="button" class="cxn-user cxn-account__btn" aria-expanded="false" aria-controls="cxn-account-menu" aria-label="Account menu for ' + esc(user.name || 'your account') + '">' +
        '<span class="cxn-user__mark" aria-hidden="true">' + esc(initial) + '</span>' +
        '<span class="cxn-user__name" aria-hidden="true">' + esc(user.name || 'Account') + '<small>' + esc(roleSummary(user)) + '</small></span>' +
        svg('chevron-down', 'cxn-caret') + '</button>' +
        '<div class="cxn-menu cxn-menu--account" id="cxn-account-menu" hidden>' +
        '<div class="cxn-menu__who"><b>' + esc(user.name || 'Account') + '</b><small>' + esc(roleSummary(user)) + '</small></div>' +
        '<a class="cxn-item" href="' + root + '#/' + accountId + '"><span class="cxn-item__icon" aria-hidden="true">' + svg(accountItem.icon) + '</span>' +
        '<span class="cxn-item__text"><span class="cxn-item__title">' + esc(accountItem.label) + '</span><span class="cxn-item__hint">' + esc(accountItem.hint) + '</span></span></a>' +
        '<div class="cxn-menu__sep" aria-hidden="true"></div>' +
        '<button type="button" class="cxn-item" data-cxn-logout><span class="cxn-item__icon" aria-hidden="true">' + svg('log-out') + '</span>' +
        '<span class="cxn-item__text"><span class="cxn-item__title">Log out</span></span></button></div></div>';
    } else {
      actions += '<button type="button" class="cxn-btn cxn-btn--ghost cxn-login" data-cxn-signin>' + svg('user') + ' Sign in</button>' +
        '<a class="cxn-btn cxn-btn--accent cxn-cta" href="' + root + '#/submit">Send demo</a>';
    }
    actions += '<button type="button" class="cxn-icon-btn cxn-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="cxn-sheet">' +
      svg('menu', 'cxn-ico-menu') + svg('x', 'cxn-ico-close') + '</button>';

    var sheet = '<div class="cxn-sheet" id="cxn-sheet" hidden>' +
      '<a class="cxn-item cxn-home" href="' + root + '"><span class="cxn-item__icon" aria-hidden="true">' + svg('home') + '</span>' +
      '<span class="cxn-item__text"><span class="cxn-item__title">Home</span></span></a>' +
      groups.map(function (entry) {
        var active = groupActive(entry);
        var open = openGroup && openGroup.group.id === entry.group.id;
        return '<div class="cxn-sheet__group' + (open ? ' is-open' : '') + '" data-sheet-group="' + entry.group.id + '">' +
          '<button type="button" class="cxn-sheet__toggle' + (active ? ' is-active' : '') + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="cxn-sheet-' + entry.group.id + '">' +
          '<span>' + esc(entry.group.label) + '</span>' + (active ? '<span class="cxn-sheet__dot" aria-hidden="true"></span>' : '') +
          svg('chevron-down', 'cxn-caret') + '</button>' +
          '<div class="cxn-sheet__panel" id="cxn-sheet-' + entry.group.id + '"' + (open ? '' : ' hidden') + '>' + sectionsHtml(entry.sections, keys) + '</div></div>';
      }).join('') +
      '<div class="cxn-sheet__foot">' + (user
        ? '<div class="cxn-sheet__who"><span class="cxn-user__mark" aria-hidden="true">' + esc(initial) + '</span><span><b>' + esc(user.name || 'Account') +
          '</b><small>' + esc(roleSummary(user)) + '</small></span></div><button type="button" class="cxn-btn cxn-btn--ghost" data-cxn-logout>' + svg('log-out') + ' Log out</button>'
        : '<button type="button" class="cxn-btn cxn-btn--solid" data-cxn-signin>' + svg('user') + ' Sign in</button>') +
      '</div></div>';

    return '<header class="cxn-header" id="cxnHeader">' +
      '<div class="cxn-bar">' +
      '<a class="cxn-brand" href="' + root + '" aria-label="Cyntron Records, home">' +
      '<img class="cxn-brand__mark" src="' + root + 'logo.png" alt="" width="32" height="32">' +
      '<span class="cxn-brand__word">Cyntron<b>.</b></span></a>' +
      '<nav class="cxn-tabs" aria-label="Main">' + tabs + '</nav>' +
      '<div class="cxn-actions">' + actions + '</div>' +
      '</div>' + sheet + '</header>';
  }

  function closeMenus(header, except) {
    Array.prototype.forEach.call(header.querySelectorAll('.cxn-group.is-open'), function (group) {
      if (group === except) return;
      group.classList.remove('is-open');
      var trigger = group.querySelector('.cxn-trigger, .cxn-account__btn');
      var menu = group.querySelector('.cxn-menu');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (menu) menu.hidden = true;
    });
  }
  function menuItems(menu) {
    return Array.prototype.filter.call(menu.querySelectorAll('.cxn-item'), function (el) { return el.offsetParent !== null; });
  }
  function closeSheet(header) {
    var sheet = header.querySelector('#cxn-sheet');
    var sheetBtn = header.querySelector('.cxn-menu-btn');
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    sheetBtn.setAttribute('aria-expanded', 'false');
    sheetBtn.setAttribute('aria-label', 'Open menu');
  }

  function bind(header) {
    var sheet = header.querySelector('#cxn-sheet');
    var sheetBtn = header.querySelector('.cxn-menu-btn');

    Array.prototype.forEach.call(header.querySelectorAll('.cxn-trigger, .cxn-account__btn'), function (trigger) {
      var group = trigger.closest('.cxn-group');
      var menu = group.querySelector('.cxn-menu');
      function open(value, edge) {
        closeMenus(header, value ? group : null);
        closeSheet(header);
        group.classList.toggle('is-open', value);
        trigger.setAttribute('aria-expanded', value ? 'true' : 'false');
        menu.hidden = !value;
        if (value && edge) {
          var items = menuItems(menu);
          if (items.length) items[edge === 'last' ? items.length - 1 : 0].focus();
        }
      }
      trigger.addEventListener('click', function (event) {
        event.stopPropagation();
        open(menu.hidden, null);
      });
      trigger.addEventListener('keydown', function (event) {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        open(true, event.key === 'ArrowDown' ? 'first' : 'last');
      });
      menu.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          open(false, null);
          trigger.focus();
          return;
        }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(event.key) < 0) return;
        var items = menuItems(menu);
        if (!items.length) return;
        var current = items.indexOf(document.activeElement);
        var next = current;
        if (event.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % items.length;
        if (event.key === 'ArrowUp') next = current <= 0 ? items.length - 1 : current - 1;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = items.length - 1;
        event.preventDefault();
        items[next].focus();
      });
    });

    if (sheetBtn && sheet) {
      sheetBtn.addEventListener('click', function (event) {
        event.stopPropagation();
        var opening = sheet.hidden;
        closeMenus(header);
        sheet.hidden = !opening;
        sheetBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
        sheetBtn.setAttribute('aria-label', opening ? 'Close menu' : 'Open menu');
        if (opening) {
          var openPanel = sheet.querySelector('.cxn-sheet__group.is-open');
          if (!openPanel) {
            var first = sheet.querySelector('.cxn-sheet__group');
            if (first) {
              first.classList.add('is-open');
              first.querySelector('.cxn-sheet__toggle').setAttribute('aria-expanded', 'true');
              first.querySelector('.cxn-sheet__panel').hidden = false;
            }
          }
        }
      });
    }

    Array.prototype.forEach.call(header.querySelectorAll('.cxn-sheet__toggle'), function (toggle) {
      var group = toggle.closest('.cxn-sheet__group');
      var panel = group.querySelector('.cxn-sheet__panel');
      toggle.addEventListener('click', function () {
        var opening = panel.hidden;
        Array.prototype.forEach.call(header.querySelectorAll('.cxn-sheet__group.is-open'), function (other) {
          if (other === group) return;
          other.classList.remove('is-open');
          other.querySelector('.cxn-sheet__toggle').setAttribute('aria-expanded', 'false');
          other.querySelector('.cxn-sheet__panel').hidden = true;
        });
        group.classList.toggle('is-open', opening);
        toggle.setAttribute('aria-expanded', opening ? 'true' : 'false');
        panel.hidden = !opening;
      });
    });
  }

  function updateHeight() {
    if (!headerEl) return;
    document.documentElement.style.setProperty('--cxn-h', headerEl.offsetHeight + 'px');
  }

  function mount() {
    var old = document.getElementById('cxnHeader');
    var holder = document.createElement('div');
    holder.innerHTML = buildHeader();
    var header = holder.firstElementChild;
    if (old && old.parentNode) old.parentNode.replaceChild(header, old);
    else document.body.insertBefore(header, document.body.firstChild);
    headerEl = header;
    bind(header);
    updateHeight();
    if (window.ResizeObserver) {
      if (headerEl._cxnObserver) headerEl._cxnObserver.disconnect();
      var observer = new ResizeObserver(updateHeight);
      observer.observe(header);
      headerEl._cxnObserver = observer;
    }
  }

  function onScroll() {
    var top = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (headerEl) headerEl.classList.toggle('is-stuck', top > 8);
    var bar = document.getElementById('scrollBar');
    if (bar) {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.setProperty('--progress', Math.min(1, Math.max(0, top / max)).toFixed(4));
    }
  }

  function init() {
    if (!document.body) return;
    mount();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateHeight);
    document.addEventListener('click', function (event) {
      if (!headerEl) return;
      if (!headerEl.contains(event.target)) {
        closeMenus(headerEl);
        closeSheet(headerEl);
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !headerEl) return;
      var open = headerEl.querySelector('.cxn-group.is-open');
      var sheet = headerEl.querySelector('#cxn-sheet');
      if (open) {
        closeMenus(headerEl);
        var trigger = open.querySelector('.cxn-trigger, .cxn-account__btn');
        if (trigger) trigger.focus();
      } else if (sheet && !sheet.hidden) {
        closeSheet(headerEl);
        var btn = headerEl.querySelector('.cxn-menu-btn');
        if (btn) btn.focus();
      }
    });
    document.addEventListener('click', function (event) {
      var target = event.target.closest ? event.target.closest('[data-cxn-signin], [data-cxn-logout]') : null;
      if (!target) return;
      event.preventDefault();
      if (target.hasAttribute('data-cxn-signout') || target.hasAttribute('data-cxn-logout')) logout();
      else signIn();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
