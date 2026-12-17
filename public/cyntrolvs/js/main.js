/* ============================================================
   CyntrolVS site — interactions (no dependencies)
   ============================================================ */
(function () {
  'use strict';

  var C = window.CVS || {};
  var placeholders = C.placeholders !== false;
  if (!placeholders) document.documentElement.classList.add('no-placeholders');
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = motionQuery ? motionQuery.matches : false;
  var reducedHooks = [];
  var onReducedChange = function (fn) { reducedHooks.push(fn); };
  if (motionQuery) {
    var handleMotion = function (e) {
      reduced = e.matches;
      reducedHooks.forEach(function (fn) { try { fn(reduced); } catch (err) {} });
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', handleMotion);
    else if (motionQuery.addListener) motionQuery.addListener(handleMotion);
  }

  /* ---------- toast ---------- */
  var toastTimer = 0;
  function toast(message) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 4200);
  }

  /* ---------- links, download, requirements, year ---------- */
  (function initConfigBits() {
    var links = C.links || {};
    $$('[data-link]').forEach(function (el) {
      var key = el.getAttribute('data-link');
      var target = (key && links[key]) || '';
      if (key === 'email') {
        if (!target) return;
        if (target.indexOf('mailto:') !== 0 && target.indexOf('@') > -1) target = 'mailto:' + target;
        el.setAttribute('href', target);
        el.hidden = false;
        return;
      }
      if (key && target) el.setAttribute('href', target);
    });

    var d = C.download || {};
    var note = $('[data-download-note]');
    if (note) {
      var bits = ['Version ' + (C.version || '1.0')];
      if (d.size) bits.push(d.size);
      if (d.note) bits.push(d.note);
      note.textContent = bits.join(' · ');
    }
    $$('[data-download]').forEach(function (el) {
      el.setAttribute('href', d.url || '#');
      el.addEventListener('click', function (ev) {
        if (!d.available) {
          ev.preventDefault();
          toast('Installer link is a placeholder. Upload CyntrolVS-Setup.exe to downloads/ (or set a full URL in js/config.js) and set download.available to true.');
        }
      });
    });

    var req = $('#reqList');
    if (req && Array.isArray(d.requirements)) {
      req.innerHTML = d.requirements.map(function (row) {
        return '<div><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
      }).join('');
    }

    var year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
  })();

  /* ---------- 23 brand tickets ---------- */
  (function initTickets() {
    var track = $('#ticketTrack');
    if (!track) return;
    var fallback = [];
    for (var n = 1; n <= 23; n++) fallback.push({ name: 'Brand ' + (n < 10 ? '0' + n : n), logo: '', url: '' });
    var brands = (Array.isArray(C.brands) && C.brands.length) ? C.brands : fallback;
    $$('[data-brand-count]').forEach(function (el) { el.textContent = String(brands.length); });
    var brandsSection = $('.brands');
    if (brandsSection) brandsSection.style.setProperty('--brand-count-label', '"' + brands.length + '"');

    var shapes = [
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l8 8-8 8-8-8z"/><path d="M12 9v6"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17v-6M12 17V7M18 17V4"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l8 13H4z"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9c4-5 6 5 10 0s5 0 6 0M4 15c4-5 6 5 10 0s5 0 6 0"/></svg>'
    ];
    function placeholderMark(index) {
      return '<span class="ticket__logo-ph" aria-hidden="true">' + shapes[index % shapes.length] + '<em>LOGO</em></span>';
    }
    function ticketHTML(brand, index, clone) {
      var num = (index + 1 < 10 ? '0' : '') + (index + 1);
      var name = brand.name || ('Brand ' + num);
      var hasUrl = brand.url && brand.url !== '#';
      var tag = hasUrl ? 'a' : 'div';
      var attrs = ' class="ticket" data-ticket="' + index + '"';
      if (hasUrl) {
        attrs += ' href="' + esc(brand.url) + '" target="_blank" rel="noopener"';
        if (clone) attrs += ' tabindex="-1"';
      }
      if (clone) attrs += ' aria-hidden="true"';
      else if (hasUrl) attrs += ' aria-label="' + esc(name) + ' — uses CyntrolVS"';
      var logo = brand.logo
        ? '<img src="' + esc(brand.logo) + '" alt="" loading="lazy" decoding="async">'
        : placeholderMark(index);
      return '<' + tag + attrs + '>' +
        '<div class="ticket__main">' +
          '<div class="ticket__top"><span>All access · 2026</span><b>CVS</b></div>' +
          '<div class="ticket__brand"><div class="ticket__logo">' + logo + '</div><span class="ticket__name">' + esc(name) + '</span></div>' +
          '<div class="ticket__foot"><span>Uses CyntrolVS</span><svg class="ico"><use href="#i-arrow"/></svg></div>' +
        '</div>' +
        '<div class="ticket__stub"><span>NO.</span><b>' + num + '</b><span class="ticket__barcode" aria-hidden="true"></span></div>' +
      '</' + tag + '>';
    }
    var firstSet = brands.map(function (b, i) { return ticketHTML(b, i, false); }).join('');
    var secondSet = brands.map(function (b, i) { return ticketHTML(b, i, true); }).join('');
    track.innerHTML = firstSet + secondSet;
    track.style.setProperty('--ticket-duration', Math.max(44, brands.length * 3.3).toFixed(0) + 's');

    // Broken or missing logo files fall back to the placeholder mark.
    $$('img', track).forEach(function (img) {
      img.addEventListener('error', function () {
        var ticket = img.closest('.ticket');
        var logoBox = img.closest('.ticket__logo');
        if (!ticket || !logoBox) return;
        var idx = parseInt(ticket.getAttribute('data-ticket'), 10) || 0;
        logoBox.innerHTML = placeholderMark(idx);
      });
    });
  })();

  /* ---------- screenshots grid + lightbox ---------- */
  (function initShots() {
    var grid = $('#shotsGrid');
    var lightbox = $('#lightbox');
    if (!grid) return;
    var shots = Array.isArray(C.screenshots) ? C.screenshots : [];
    var shotAltSuffix = placeholders ? ' — placeholder screenshot' : ' — screenshot';
    grid.innerHTML = shots.map(function (s, i) {
      return '<button class="shot" type="button" data-shot="' + i + '" data-reveal style="--i:' + (i % 3) + '" aria-label="Open screenshot: ' + esc(s.title) + '">' +
        '<span class="shot__img"><img src="' + esc(s.src) + '" alt="' + esc(s.title + shotAltSuffix) + '" decoding="async" width="1600" height="1000"></span>' +
        '<span class="shot__body">' +
          '<span class="shot__tag">' + esc(s.tag) + '</span>' +
          '<span class="shot__row"><h3>' + esc(s.title) + '</h3><svg class="ico"><use href="#i-up-right"/></svg></span>' +
          '<span class="shot__text">' + esc(s.text) + '</span>' +
          '<span class="shot__zoom">Click to zoom</span>' +
        '</span>' +
      '</button>';
    }).join('');

    if (!lightbox) return;
    var lbImg = $('#lightboxImg');
    var lbCap = $('#lightboxCap');
    var closeBtn = $('.lightbox__close', lightbox);
    var lastFocus = null;
    var pageRegions = [$('#siteHeader'), $('main'), $('.site-footer')];
    function setPageInert(on) {
      pageRegions.forEach(function (el) {
        if (!el) return;
        if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert');
      });
    }

    function openLightbox(index, trigger) {
      var s = shots[index];
      if (!s) return;
      lastFocus = trigger || null;
      lbImg.src = s.src;
      lbImg.alt = s.title + shotAltSuffix;
      lbCap.innerHTML = '<b>' + esc(s.title) + '</b>' + esc(s.tag) + ' · ' + esc(s.text);
      lightbox.hidden = false;
      document.body.classList.add('lb-open');
      setPageInert(true);
      if (closeBtn) closeBtn.focus();
    }
    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove('lb-open');
      lbImg.src = '';
      setPageInert(false);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    grid.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.shot') : null;
      if (!btn) return;
      openLightbox(parseInt(btn.getAttribute('data-shot'), 10) || 0, btn);
    });
    lightbox.addEventListener('click', function (ev) {
      if (ev.target === lightbox || (closeBtn && ev.target.closest && ev.target.closest('.lightbox__close'))) closeLightbox();
    });
    document.addEventListener('keydown', function (ev) {
      if (lightbox.hidden) return;
      if (ev.key === 'Escape') { closeLightbox(); return; }
      if (ev.key === 'Tab') { ev.preventDefault(); if (closeBtn) closeBtn.focus(); }
    });
  })();

  /* ---------- vertical clips ---------- */
  (function initClips() {
    var grid = $('#clipsGrid');
    if (!grid) return;
    var clips = Array.isArray(C.clips) ? C.clips : [];
    var clipAltSuffix = placeholders ? ' — placeholder vertical clip' : ' — vertical clip';
    grid.innerHTML = clips.map(function (c, i) {
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      return '<article class="clip">' +
        '<div class="clip__media">' +
          '<video muted loop playsinline preload="metadata" poster="' + esc(c.poster) + '" aria-label="' + esc(c.title + clipAltSuffix) + '" data-clip>' +
            '<source src="' + esc(c.video) + '" type="video/mp4">' +
          '</video>' +
          '<span class="clip__kind">Clip ' + num + ' · 9:16</span>' +
        '</div>' +
        '<div class="clip__meta"><h3>' + esc(c.title) + '</h3><span>' + esc(c.meta) + '</span></div>' +
        (placeholders ? '<p class="clip__file">' + esc(c.video) + '</p>' : '') +
      '</article>';
    }).join('');

    var videos = $$('video[data-clip]', grid);
    function playClip(v) {
      if (reduced) { v.pause(); return; }
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting) playClip(v); else v.pause();
        });
      }, { threshold: 0.25 });
      videos.forEach(function (v) { io.observe(v); });
    }
    onReducedChange(function (isReduced) {
      videos.forEach(function (v) { if (isReduced) v.pause(); else playClip(v); });
    });
  })();

  /* ---------- hero EQ bars + editor timeline ---------- */
  (function initHeroBars() {
    var eq = $('#heroEq');
    if (eq) {
      var out = '';
      for (var i = 0; i < 30; i++) {
        var h = 0.22 + 0.72 * Math.abs(Math.sin(i * 0.63 + 0.7) * Math.cos(i * 0.21 + 0.3));
        out += '<i style="--h:' + h.toFixed(2) + ';--d:' + (i % 9) + '"></i>';
      }
      eq.innerHTML = out;
    }
    var timeline = $('#heroTimeline');
    if (timeline) {
      var bars = '';
      for (var k = 0; k < 74; k++) {
        var bh = 18 + 74 * Math.abs(Math.sin(k * 0.34) * Math.sin(k * 0.11 + 0.9));
        if (k === 31) bars += '<i class="playhead"></i>';
        bars += '<i class="' + (k < 31 ? 'on' : '') + '" style="--h:' + bh.toFixed(0) + '%"></i>';
      }
      timeline.innerHTML = bars;
    }
  })();

  /* ---------- header, scroll progress, mobile menu, scroll spy ---------- */
  (function initHeader() {
    var header = $('#siteHeader');
    var bar = $('#scrollBar');
    if (!header) return;
    function updateScroll() {
      var top = window.pageYOffset || document.documentElement.scrollTop || 0;
      header.classList.toggle('is-stuck', top > 8);
      if (bar) {
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        bar.style.setProperty('--progress', clamp(top / max, 0, 1).toFixed(4));
      }
    }
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    updateScroll();

    var menuBtn = $('.menu-btn', header);
    var sheet = $('#mobile-menu');
    function setMenu(open) {
      if (!menuBtn || !sheet) return;
      sheet.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (menuBtn && sheet) {
      menuBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        setMenu(sheet.hidden);
      });
      $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
      document.addEventListener('click', function (ev) {
        if (!sheet.hidden && !sheet.contains(ev.target) && !menuBtn.contains(ev.target)) setMenu(false);
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); }
      });
      window.addEventListener('resize', function () { if (window.innerWidth > 920) setMenu(false); });
    }

    // scroll spy for the section links
    var spyLinks = $$('.nav__links .nav-link');
    if ('IntersectionObserver' in window && spyLinks.length) {
      var map = {};
      spyLinks.forEach(function (a) { map[a.getAttribute('href')] = a; });
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var link = map['#' + en.target.id];
          if (!link) return;
          spyLinks.forEach(function (a) { a.classList.toggle('nav-link--active', a === link); });
        });
      }, { rootMargin: '-38% 0px -52% 0px', threshold: 0.01 });
      ['showreel', 'layers', 'reaction', 'effects', 'gallery', 'brands'].forEach(function (id) {
        var section = document.getElementById(id);
        if (section) spy.observe(section);
      });
    }
  })();

  /* ---------- reveal on scroll ---------- */
  (function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
    items.forEach(function (el) { io.observe(el); });
    // Safety net: never leave content hidden if the observer misses something.
    window.setTimeout(function () {
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.96 && !el.classList.contains('is-in')) el.classList.add('is-in');
      });
    }, 900);
  })();

  /* ---------- stats count-up ---------- */
  (function initStats() {
    var stats = $('#statsRow');
    if (!stats) return;
    var nodes = $$('[data-count]', stats);
    if (!nodes.length) return;
    var finished = false;
    function run() {
      if (finished) return;
      finished = true;
      if (reduced) return;
      var targets = nodes.map(function (n) { return parseInt(n.getAttribute('data-count'), 10) || 0; });
      var start = 0;
      function step(now) {
        if (!start) start = now;
        var p = clamp((now - start) / 900, 0, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        nodes.forEach(function (n, i) { n.textContent = String(Math.round(targets[i] * eased)); });
        if (p < 1) window.requestAnimationFrame(step);
      }
      nodes.forEach(function (n) { n.textContent = '0'; });
      window.requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) { run(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { run(); io.disconnect(); } });
    }, { threshold: 0.35 });
    io.observe(stats);
  })();

  /* ---------- 3D layer explorer ---------- */
  (function initLayerExplorer() {
    var stack = $('#layerStack');
    var picker = $('.layer-picker');
    var detail = $('#layerDetail');
    if (!stack || !picker || !detail) return;
    var layers = [
      {
        kicker: 'Layer 01 · The base',
        title: 'Background',
        desc: 'Start with an image or a looping video. Fill, fit or stretch it to the canvas, nudge scale and position, or switch on bounce loop to play it forward, reverse, repeat. Color correction sits in the same card.',
        chips: ['Fill · Fit · Stretch', 'Scale & position', 'Bounce loop', 'Brightness · Contrast · Saturation', 'RGB multiply & add']
      },
      {
        kicker: 'Layer 02 · Motion overlay',
        title: 'Lines',
        desc: 'Drop in your topo or line video. Screen blend drops the black, Normal, Screen and Add give you control, and a color picker plus six quick swatches recolors the whole layer. In the Reaction tab, the bass can pulse its opacity.',
        chips: ['Normal · Screen · Add', 'Opacity', 'Recolor + 6 swatches', 'Bass opacity pulse']
      },
      {
        kicker: 'Layer 03 · Depth',
        title: '3D Particles',
        desc: 'Layer a particle video between your lines and your character. Screen or Add blend keeps the energy light, while recolor presets and opacity match the palette of your cover.',
        chips: ['Particle video layer', 'Normal · Screen · Add', 'Recolor swatches', 'Opacity control']
      },
      {
        kicker: 'Layer 04 · Your hero layer',
        title: 'Text + Character',
        desc: 'Your title and character clip share the top layer. Pick a font (Dela Gothic One is the default), add outline and glow, animate the text with a ripple or wave, and key out green with similarity, edge blend and a key color. Beat glow wraps the character and pulses with the track.',
        chips: ['Dela Gothic One default', 'Outline & glow', 'Ripple / wave + audio boost', 'Green screen removal', 'Bounce loop', 'Beat glow + pulse']
      }
    ];
    var tabs = $$('.layer-tab', picker);
    var plates = $$('[data-layer-plate]', stack);
    var current = 3;

    function render(index) {
      current = clamp(index, 0, layers.length - 1);
      tabs.forEach(function (tab, i) {
        var on = i === current;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      plates.forEach(function (plate, i) { plate.classList.toggle('is-active', i === current); });
      var info = layers[current];
      detail.innerHTML = '<div class="layer-detail__kicker">' + info.kicker + '</div>' +
        '<h3>' + info.title + '</h3>' +
        '<p>' + info.desc + '</p>' +
        '<ul class="layer-detail__chips">' + info.chips.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>';
      detail.classList.remove('is-swapping');
      void detail.offsetWidth;
      detail.classList.add('is-swapping');
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { render(i); });
      tab.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp' && ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
        ev.preventDefault();
        var next = (i + ((ev.key === 'ArrowDown' || ev.key === 'ArrowRight') ? 1 : -1) + tabs.length) % tabs.length;
        tabs[next].focus();
        render(next);
      });
    });
    render(3);

    // Pointer tilt for the stack (mouse / pen only)
    var scene = $('#stackScene');
    if (scene && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var raf = 0;
      scene.addEventListener('pointermove', function (ev) {
        if (ev.pointerType !== 'mouse' || reduced) return;
        var r = scene.getBoundingClientRect();
        var x = clamp((ev.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
        var y = clamp((ev.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(function () {
          stack.style.setProperty('--sx', x.toFixed(3));
          stack.style.setProperty('--sy', y.toFixed(3));
        });
      });
      scene.addEventListener('pointerleave', function () {
        window.cancelAnimationFrame(raf);
        stack.style.setProperty('--sx', '0');
        stack.style.setProperty('--sy', '0');
      });
    }
  })();

  /* ---------- hero pointer tilt ---------- */
  (function initHeroTilt() {
    var stage = $('#heroStage');
    var inner = $('#heroTilt');
    if (!stage || !inner) return;
    if (!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
    var raf = 0;
    stage.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'mouse' || reduced) return;
      var r = stage.getBoundingClientRect();
      var x = clamp(((ev.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      var y = clamp(((ev.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(function () {
        inner.style.setProperty('--rx', x.toFixed(3));
        inner.style.setProperty('--ry', y.toFixed(3));
      });
    });
    stage.addEventListener('pointerleave', function () {
      window.cancelAnimationFrame(raf);
      inner.style.setProperty('--rx', '0');
      inner.style.setProperty('--ry', '0');
    });
  })();

  /* ---------- beat monitor simulation ---------- */
  (function initBeatMonitor() {
    var stage = $('#beatStage');
    var barsEl = $('#beatBars');
    if (!stage || !barsEl) return;
    var COUNT = 38;
    barsEl.innerHTML = new Array(COUNT + 1).join('<i></i>');
    var bars = $$('i', barsEl);
    var sens = $('#sensRange');
    var thr = $('#thrRange');
    var sensVal = $('#sensVal');
    var thrVal = $('#thrVal');
    var visible = false;
    var raf = 0;
    var last = 0;
    var simTime = 0.31;
    var PERIOD = 60 / 128;

    function fill(input) {
      if (!input) return;
      var min = parseFloat(input.min) || 0;
      var max = parseFloat(input.max) || 100;
      var v = parseFloat(input.value) || 0;
      input.style.setProperty('--fill', (((v - min) / (max - min)) * 100).toFixed(1) + '%');
    }
    function readSliders() {
      var s = sens ? parseFloat(sens.value) : 1.6;
      var t = thr ? parseFloat(thr.value) : 0.4;
      if (sensVal) sensVal.textContent = s.toFixed(2);
      if (thrVal) thrVal.textContent = t.toFixed(2);
      fill(sens); fill(thr);
      return { s: s, t: t };
    }
    var cfg = readSliders();
    if (sens) sens.addEventListener('input', function () { cfg = readSliders(); if (reduced) paintStatic(); });
    if (thr) thr.addEventListener('input', function () { cfg = readSliders(); if (reduced) paintStatic(); });

    function paintStatic() {
      stage.style.setProperty('--pulse', '0');
      bars.forEach(function (b, i) {
        var v = Math.abs(Math.sin(i * 0.63 + 0.8) * Math.cos(i * 0.21 + 0.3));
        b.style.height = (14 + 54 * v).toFixed(1) + '%';
      });
    }
    function frame(ts) {
      if (!visible || reduced) { raf = 0; return; }
      if (!last) last = ts;
      var dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      simTime += dt;
      var t = simTime;
      var bp = (t / PERIOD) % 1;
      var raw = Math.exp(-bp * 5.2);
      var p = clamp((raw - cfg.t * 0.82) * cfg.s, 0, 1.12);
      stage.style.setProperty('--pulse', p.toFixed(3));
      var energy = 0.42 + 0.58 * Math.min(1.05, p / 0.95);
      for (var i = 0; i < COUNT; i++) {
        var v = Math.abs(Math.sin(t * 3.2 + i * 0.63) * Math.cos(t * 1.17 + i * 0.21 + 0.4));
        var v2 = Math.abs(Math.sin(t * 5.6 + i * 1.71 + 0.2));
        var h = 8 + 76 * (v * 0.62 + v2 * 0.38) * energy + 8 * p;
        bars[i].style.height = clamp(h, 5, 100).toFixed(1) + '%';
      }
      raf = window.requestAnimationFrame(frame);
    }
    function start() {
      if (raf || reduced || !visible) return;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { visible = en.isIntersecting; if (visible) start(); else stop(); });
      }, { threshold: 0.12 });
      io.observe($('#reaction') || stage);
    } else {
      visible = true;
    }
    onReducedChange(function (isReduced) {
      if (isReduced) { stop(); paintStatic(); } else { start(); }
    });
    if (reduced) paintStatic(); else start();
  })();

  /* ---------- bubble + outro demos ---------- */
  (function initDemos() {
    var ids = ['bubbleDemo', 'outroDemo'];
    var ioMap = {};
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if ('IntersectionObserver' in window && !reduced) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { el.classList.toggle('is-playing', en.isIntersecting); });
        }, { threshold: 0.32 });
        io.observe(el);
        ioMap[id] = io;
      }
    });
    $$('[data-replay]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var el = document.getElementById(btn.getAttribute('data-replay'));
        if (!el || reduced) return;
        el.classList.remove('is-playing');
        void el.offsetWidth;
        el.classList.add('is-playing');
      });
    });
    onReducedChange(function (isReduced) {
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        if (isReduced) { el.classList.remove('is-playing'); if (ioMap[id]) ioMap[id].disconnect(); }
      });
    });
  })();

  /* ---------- showreel player ---------- */
  (function initShowreel() {
    var video = $('#showreelVideo');
    var playBtn = $('#showreelPlay');
    var reel = $('#reel');
    if (!video || !playBtn || !reel) return;
    if (C.showreel) {
      var source = video.querySelector('source');
      if (source && C.showreel.video) source.setAttribute('src', C.showreel.video);
      if (C.showreel.poster) video.setAttribute('poster', C.showreel.poster);
    }
    var hint = $('#reelHint');
    if (hint) hint.textContent = placeholders ? '0:10 · replace assets/video/showreel.mp4' : '0:10 · 16:9';
    var playErr = placeholders ? 'The showreel placeholder could not play. Check that assets/video/showreel.mp4 exists.' : 'The showreel could not play. Please try again.';
    var loadErr = placeholders ? 'The showreel placeholder could not load. Check that assets/video/showreel.mp4 exists.' : 'The showreel could not load. Please try again.';
    function resetOverlay() {
      reel.classList.remove('is-playing');
      video.controls = false;
    }
    playBtn.addEventListener('click', function () {
      reel.classList.add('is-playing');
      video.controls = true;
      var p = video.play();
      if (p && p.catch) {
        p.catch(function () {
          resetOverlay();
          toast(playErr);
        });
      }
    });
    video.addEventListener('ended', function () {
      resetOverlay();
      try { video.load(); } catch (err) {}
    });
    video.addEventListener('error', function () {
      resetOverlay();
      toast(loadErr);
    });
  })();

  /* ---------- canvas format preview ---------- */
  (function initCanvasPicker() {
    var picker = $('#canvasPicker');
    if (!picker) return;
    var frame = $('#canvasFrame');
    var label = $('#canvasLabel');
    var btns = $$('[data-canvas]', picker);
    $$('.canvas-frame__eq i', picker).forEach(function (el, i) {
      el.style.setProperty('--h', (26 + Math.round(58 * Math.abs(Math.sin(i * 0.92 + 0.6)))) + '%');
      el.style.setProperty('--d', String(i % 6));
    });
    function setFrame(btn) {
      btns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (frame) {
        var ratio = btn.getAttribute('data-canvas') || '16 / 9';
        var parts = ratio.split('/');
        var rw = parseFloat(parts[0]) || 16;
        var rh = parseFloat(parts[1]) || 9;
        var baseH = parseFloat(btn.getAttribute('data-height')) || 230;
        frame.style.setProperty('--ar', ratio);
        frame.style.setProperty('--fw', Math.round(baseH * (rw / rh)) + 'px');
      }
      if (label) label.textContent = btn.getAttribute('data-label') || '';
    }
    btns.forEach(function (btn) { btn.addEventListener('click', function () { setFrame(btn); }); });
  })();

  /* ---------- 3D tilt cards ---------- */
  (function initTiltCards() {
    if (!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
    $$('.tilt').forEach(function (card) {
      var raf = 0;
      card.addEventListener('pointermove', function (ev) {
        if (ev.pointerType !== 'mouse' || reduced) return;
        var r = card.getBoundingClientRect();
        var x = clamp((ev.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
        var y = clamp((ev.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(function () {
          card.style.setProperty('--tilt-y', (x * 6).toFixed(2) + 'deg');
          card.style.setProperty('--tilt-x', (-y * 6).toFixed(2) + 'deg');
        });
      });
      card.addEventListener('pointerleave', function () {
        window.cancelAnimationFrame(raf);
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  })();

  /* ---------- FAQ: one open at a time ---------- */
  (function initAccordion() {
    var acc = $('#faqAccordion');
    if (!acc) return;
    var items = $$('details', acc);
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) { if (other !== item && other.open) other.open = false; });
      });
    });
  })();

  /* ---------- pre-launch gate: countdown only, then the full site ---------- */
  (function initGate() {
    var gate = $('#gate');
    var cfg = C.countdown || {};
    var root = document.documentElement;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var release = function () {
      root.classList.remove('prelaunch');
      if (gate) gate.hidden = true;
    };
    if (!gate || cfg.enabled === false) { release(); return; }

    var fields = {};
    $$('[data-cd]', gate).forEach(function (el) { fields[el.getAttribute('data-cd')] = el; });
    var dateEl = $('[data-countdown-date]', gate);
    if (dateEl && cfg.dateLabel) dateEl.textContent = cfg.dateLabel;

    // Convert a wall-clock time in a named time zone to a UTC timestamp.
    function zonedToUtc(year, month, day, hour, minute, tz) {
      var guess = Date.UTC(year, month - 1, day, hour, minute, 0);
      try {
        var fmt = new Intl.DateTimeFormat('en-US', {
          timeZone: tz, hour12: false,
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
        var offsetAt = function (ts) {
          var p = {};
          fmt.formatToParts(new Date(ts)).forEach(function (part) { p[part.type] = part.value; });
          var asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
          return asUtc - Math.floor(ts / 1000) * 1000;
        };
        var ts = guess - offsetAt(guess);
        ts = guess - offsetAt(ts);
        return ts;
      } catch (err) {
        // Fallback: Mountain Standard Time (UTC-7).
        return Date.UTC(year, month - 1, day, hour + 7, minute, 0);
      }
    }

    // Target is this year's date only. After it passes, the full site stays visible.
    var now = new Date();
    var target = zonedToUtc(
      now.getFullYear(),
      cfg.month || 12, cfg.day || 26,
      cfg.hour == null ? 16 : cfg.hour, cfg.minute || 0,
      cfg.timeZone || 'America/Denver'
    );

    if (Date.now() >= target) { release(); return; }
    gate.hidden = false;
    root.classList.add('prelaunch');

    var timer = 0;
    function render() {
      var left = target - Date.now();
      if (left <= 0) {
        if (timer) { clearInterval(timer); timer = 0; }
        release();
        return;
      }
      var secs = Math.floor(left / 1000);
      var days = Math.floor(secs / 86400);
      var hours = Math.floor((secs % 86400) / 3600);
      var mins = Math.floor((secs % 3600) / 60);
      var rem = secs % 60;
      if (fields.days) fields.days.textContent = pad(days);
      if (fields.hours) fields.hours.textContent = pad(hours);
      if (fields.minutes) fields.minutes.textContent = pad(mins);
      if (fields.seconds) fields.seconds.textContent = pad(rem);
    }
    render();
    timer = setInterval(render, 1000);
  })();
})();
