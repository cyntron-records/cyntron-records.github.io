/* Softmap Cover Studio — interface logic and PNG export. */
(function () {
  'use strict';

  const data = window.COVER_DATA;
  const core = window.CoverCore;
  if (!data || !core) {
    document.body.innerHTML = '<p style="padding:24px;color:#fff;font-family:sans-serif">Could not load the cover engine. Check that templates.js, core.js and layouts.js sit next to index.html.</p>';
    return;
  }

  const labels = data.labels;
  const templates = data.templates;
  const meta = data.meta;
  const labelById = new Map(labels.map((l) => [l.id, l]));
  const templateById = new Map(templates.map((t) => [t.id, t]));
  const templatesByLabel = new Map(labels.map((l) => [l.id, templates.filter((t) => t.label === l.id)]));

  const CARD_PX = 640;
  const MAIN_PX = 1200;

  const state = {
    labelId: labels[0].id,
    templateId: templatesByLabel.get(labels[0].id)[0].id,
    fields: { ...labels[0].demo },
    dirty: false,
    exporting: false,
  };

  const els = {
    labelList: document.getElementById('labelList'),
    railTally: document.getElementById('railTally'),
    labelIndex: document.getElementById('labelIndex'),
    labelName: document.getElementById('labelName'),
    labelVibe: document.getElementById('labelVibe'),
    labelCount: document.getElementById('labelCount'),
    currentTemplateName: document.getElementById('currentTemplateName'),
    currentLayoutBadge: document.getElementById('currentLayoutBadge'),
    currentBlurb: document.getElementById('currentBlurb'),
    mainCanvas: document.getElementById('mainCanvas'),
    templateGrid: document.getElementById('templateGrid'),
    demoBtn: document.getElementById('demoBtn'),
    exportBtn: document.getElementById('exportBtn'),
    filename: document.getElementById('filename'),
    exportHint: document.getElementById('exportHint'),
    toast: document.getElementById('toast'),
    fieldArtist: document.getElementById('fieldArtist'),
    fieldTitle: document.getElementById('fieldTitle'),
    fieldSmall: document.getElementById('fieldSmall'),
    fieldDate: document.getElementById('fieldDate'),
    artistCount: document.getElementById('artistCount'),
    titleCount: document.getElementById('titleCount'),
    smallCount: document.getElementById('smallCount'),
    dateCount: document.getElementById('dateCount'),
  };

  const cardCanvases = new Map();
  let labelButtons = new Map();
  let toastTimer = 0;
  let renderQueued = false;

  function currentLabel() { return labelById.get(state.labelId); }
  function currentTemplate() { return templateById.get(state.templateId); }
  function currentTemplates() { return templatesByLabel.get(state.labelId) || []; }
  function textPayload() {
    return {
      artist: state.fields.artist,
      title: state.fields.title,
      small: state.fields.small,
      date: state.fields.date,
    };
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function slugify(value) {
    const raw = String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '');
    return raw || 'untitled';
  }

  function filenameFor(fields) {
    return `${slugify(fields.artist)}_${slugify(fields.title)}_cover.png`;
  }

  function canExport() {
    return Boolean(String(state.fields.artist || '').trim() && String(state.fields.title || '').trim());
  }

  function showToast(message, isError) {
    window.clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.toggle('is-error', Boolean(isError));
    els.toast.classList.add('is-show');
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-show'), 3800);
  }

  /* ───────────── Label rail ───────────── */

  function buildLabelRail() {
    els.labelList.innerHTML = '';
    labelButtons = new Map();
    labels.forEach((label, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'label-btn';
      btn.dataset.label = label.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.title = `${label.name}: ${label.vibe}`;

      const glyph = document.createElement('span');
      glyph.className = 'label-glyph';
      glyph.setAttribute('aria-hidden', 'true');
      label.swatches.slice(0, 4).forEach((col) => {
        const cell = document.createElement('i');
        cell.style.background = col;
        glyph.appendChild(cell);
      });

      const copy = document.createElement('span');
      copy.className = 'label-copy';
      const strong = document.createElement('strong');
      strong.textContent = label.name;
      const small = document.createElement('span');
      small.textContent = `${templatesByLabel.get(label.id).length} designs · ${pad2(index + 1)}`;
      copy.append(strong, small);

      btn.append(glyph, copy);
      btn.addEventListener('click', () => selectLabel(label.id));
      els.labelList.appendChild(btn);
      labelButtons.set(label.id, btn);
    });
    els.railTally.textContent = `${pad2(labels.length)} · ${templates.length}`;
  }

  function updateLabelRail() {
    labelButtons.forEach((btn, id) => {
      const active = id === state.labelId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  /* ───────────── Header + fields ───────────── */

  function updateHeader() {
    const label = currentLabel();
    const idx = labels.findIndex((l) => l.id === label.id);
    els.labelIndex.textContent = `${pad2(idx + 1)} / ${pad2(labels.length)}`;
    els.labelName.textContent = label.name;
    els.labelVibe.textContent = label.vibe;
    els.labelCount.textContent = String(currentTemplates().length);
    document.documentElement.style.setProperty('--label-accent', label.swatches[0]);
    document.documentElement.style.setProperty('--label-glow', core.rgba(label.swatches[0], 0.25));
    document.title = `${label.name} · Cover Studio`;
  }

  function syncInputsFromState() {
    const f = state.fields;
    els.fieldArtist.value = f.artist || '';
    els.fieldTitle.value = f.title || '';
    els.fieldSmall.value = f.small || '';
    els.fieldDate.value = f.date || '';
    updateCounters();
    updateExportState();
  }

  function updateCounters() {
    const f = state.fields;
    els.artistCount.textContent = `${String(f.artist || '').length}/${meta.artistMax}`;
    els.titleCount.textContent = `${String(f.title || '').length}/${meta.titleMax}`;
    els.smallCount.textContent = `${String(f.small || '').length}/${meta.smallMax}`;
    els.dateCount.textContent = `${String(f.date || '').length}/${meta.dateMax}`;
  }

  function updateExportState() {
    const ok = canExport();
    els.exportBtn.disabled = !ok || state.exporting;
    els.exportBtn.classList.toggle('is-busy', state.exporting);
    els.exportBtn.setAttribute('aria-busy', state.exporting ? 'true' : 'false');

    const file = filenameFor(state.fields);
    els.filename.textContent = file;
    els.filename.title = file;
    els.filename.classList.remove('is-empty');

    const artistMissing = !String(state.fields.artist || '').trim();
    const titleMissing = !String(state.fields.title || '').trim();
    els.fieldArtist.classList.toggle('is-missing', artistMissing);
    els.fieldTitle.classList.toggle('is-missing', titleMissing);

    if (state.exporting) {
      els.exportHint.textContent = 'Rendering the 3000 × 3000 PNG…';
      els.exportHint.classList.remove('is-warn');
    } else if (!ok) {
      els.exportHint.textContent = artistMissing && titleMissing
        ? 'Add an artist name and a release title to export.'
        : artistMissing
          ? 'Add an artist name to export.'
          : 'Add a release title to export.';
      els.exportHint.classList.add('is-warn');
    } else {
      els.exportHint.textContent = 'All text resizes to fit. Clear small text or date to leave it off the cover.';
      els.exportHint.classList.remove('is-warn');
    }
  }

  /* ───────────── Template cards ───────────── */

  function buildTemplateCards() {
    const list = currentTemplates();
    els.templateGrid.innerHTML = '';
    cardCanvases.clear();

    list.forEach((template, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'template-card';
      card.dataset.template = template.id;
      card.setAttribute('role', 'listitem');
      card.setAttribute('aria-pressed', 'false');
      card.title = `${template.name}: ${template.blurb}`;

      const thumb = document.createElement('div');
      thumb.className = 'template-thumb';
      const canvas = document.createElement('canvas');
      canvas.width = CARD_PX;
      canvas.height = CARD_PX;
      canvas.setAttribute('aria-label', `${template.name} cover design`);
      canvas.dataset.template = template.id;
      const tag = document.createElement('span');
      tag.className = 'template-tag';
      tag.textContent = 'On cover';
      thumb.append(canvas, tag);

      const info = document.createElement('div');
      info.className = 'template-meta';
      const num = document.createElement('span');
      num.className = 'template-num';
      num.textContent = pad2(index + 1);
      const copy = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.textContent = template.name;
      const p = document.createElement('p');
      p.textContent = template.blurb;
      copy.append(h3, p);
      info.append(num, copy);

      card.append(thumb, info);
      card.addEventListener('click', () => selectTemplate(template.id));
      els.templateGrid.appendChild(card);
      cardCanvases.set(template.id, { canvas, card, template });
    });
    updateTemplateSelection();
  }

  function updateTemplateSelection() {
    cardCanvases.forEach(({ card }, id) => {
      const active = id === state.templateId;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const template = currentTemplate();
    els.currentTemplateName.textContent = template.name;
    els.currentLayoutBadge.textContent = template.layout;
    els.currentBlurb.textContent = template.blurb;
  }

  /* ───────────── Rendering ───────────── */

  function drawCard(id) {
    const entry = cardCanvases.get(id);
    if (!entry) return;
    const label = currentLabel();
    core.renderCover(entry.canvas, {
      template: entry.template,
      label,
      text: textPayload(),
      size: CARD_PX,
    });
  }

  function renderMain() {
    core.renderCover(els.mainCanvas, {
      template: currentTemplate(),
      label: currentLabel(),
      text: textPayload(),
      size: MAIN_PX,
    });
  }

  function renderAll() {
    renderQueued = false;
    const label = currentLabel();
    cardCanvases.forEach((entry, id) => {
      core.renderCover(entry.canvas, {
        template: entry.template,
        label,
        text: textPayload(),
        size: CARD_PX,
      });
    });
    renderMain();
  }

  function queueRender() {
    if (renderQueued) return;
    renderQueued = true;
    window.requestAnimationFrame(renderAll);
  }

  /* ───────────── Actions ───────────── */

  function selectLabel(id, options) {
    const opts = options || {};
    if (!labelById.has(id)) return;
    const changed = id !== state.labelId;
    if (!changed && !opts.force) return;
    const label = labelById.get(id);
    state.labelId = id;
    const list = templatesByLabel.get(id);
    state.templateId = list[0].id;
    // Before the first edit, each label shows its own demo release.
    // After an edit, keep the user's text so they can compare labels.
    if (!state.dirty || opts.demo) {
      state.fields = { ...label.demo };
      state.dirty = false;
      syncInputsFromState();
    }
    updateLabelRail();
    updateHeader();
    buildTemplateCards();
    renderAll();
    updateExportState();
  }

  function selectTemplate(id) {
    const template = templateById.get(id);
    if (!template) return;
    if (template.label !== state.labelId) {
      state.labelId = template.label;
      updateLabelRail();
      updateHeader();
      buildTemplateCards();
    }
    state.templateId = id;
    updateTemplateSelection();
    renderMain();
    cardCanvases.forEach(({ card }) => {
      if (card.dataset.template === id) card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
  }

  function loadDemo() {
    const label = currentLabel();
    state.fields = { ...label.demo };
    state.dirty = false;
    syncInputsFromState();
    queueRender();
    showToast(`Loaded the ${label.name} sample text.`);
  }

  function onFieldInput() {
    state.fields = {
      artist: els.fieldArtist.value,
      title: els.fieldTitle.value,
      small: els.fieldSmall.value,
      date: els.fieldDate.value,
    };
    state.dirty = true;
    updateCounters();
    updateExportState();
    queueRender();
  }

  /**
   * Render the current cover at 3000 × 3000 with the same draw function as
   * the screen preview, then trigger a browser download.
   */
  async function exportCurrent() {
    if (state.exporting) return null;
    if (!canExport()) {
      updateExportState();
      showToast('Add an artist name and a release title first.', true);
      return null;
    }
    state.exporting = true;
    updateExportState();

    const label = currentLabel();
    const template = currentTemplate();
    const text = textPayload();
    const filename = filenameFor(text);
    const size = meta.canvasSize || 3000;

    try {
      // Let the button repaint before the heavy render starts.
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      core.renderCover(canvas, { template, label, text, size });

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('PNG encoding returned no data.'))), 'image/png');
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);

      const info = {
        filename,
        width: canvas.width,
        height: canvas.height,
        bytes: blob.size,
        labelId: label.id,
        templateId: template.id,
        artist: text.artist.trim(),
        title: text.title.trim(),
        at: new Date().toISOString(),
      };
      window.__lastExport = info;
      showToast(`Exported ${filename} · ${size} × ${size}`);
      return info;
    } catch (error) {
      console.error(error);
      showToast('Export failed. Please try again.', true);
      return null;
    } finally {
      state.exporting = false;
      updateExportState();
    }
  }

  /* ───────────── Fonts + boot ───────────── */

  async function loadLocalFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const jobs = [];
    const sample = 'Softmap 0123 ÁÉÍÓÚÑÜÇ áéíóúñüç';
    const seen = new Set();
    labels.forEach((label) => {
      Object.values(label.fonts).forEach((font) => {
        const spec = `${font.style || 'normal'} ${font.weight || 400} 40px "${font.family}"`;
        if (seen.has(spec)) return;
        seen.add(spec);
        jobs.push(document.fonts.load(spec, sample).catch(() => null));
      });
    });
    // Extra common weight ranges used by UI labels and display styles.
    ['400', '700', '800', '900'].forEach((w) => {
      const spec = `normal ${w} 40px "Inter"`;
      if (!seen.has(spec)) jobs.push(document.fonts.load(spec, sample).catch(() => null));
    });
    // Instrument Serif italic is the Cyntron site's accent face.
    jobs.push(document.fonts.load('normal 400 40px "Instrument Serif"', sample).catch(() => null));
    jobs.push(document.fonts.load('italic 400 40px "Instrument Serif"', sample).catch(() => null));
    try {
      await Promise.all(jobs);
      await document.fonts.ready;
    } catch (error) {
      console.warn('Some fonts did not load; using fallbacks.', error);
    }
  }

  function bindEvents() {
    [els.fieldArtist, els.fieldTitle, els.fieldSmall, els.fieldDate].forEach((input) => {
      input.addEventListener('input', onFieldInput);
    });
    els.exportBtn.addEventListener('click', () => { exportCurrent(); });
    els.demoBtn.addEventListener('click', loadDemo);

    // Site header: glass state on scroll and the small-screen menu sheet.
    const header = document.getElementById('siteHeader');
    const menuBtn = document.getElementById('menuBtn');
    const menu = document.getElementById('siteMenu');
    if (header) {
      const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 6);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    if (menuBtn && menu) {
      const setMenu = (open) => {
        menu.hidden = !open;
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      };
      menuBtn.addEventListener('click', () => setMenu(menu.hidden));
      menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !menu.hidden) {
          setMenu(false);
          menuBtn.focus();
        }
      });
      document.addEventListener('click', (event) => {
        if (!menu.hidden && !menu.contains(event.target) && !menuBtn.contains(event.target)) setMenu(false);
      });
    }

    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        exportCurrent();
      }
    });
  }

  async function init() {
    buildLabelRail();
    bindEvents();
    updateLabelRail();
    updateHeader();
    syncInputsFromState();
    await loadLocalFonts();
    selectLabel(state.labelId, { force: true });
    document.body.dataset.ready = 'true';
  }

  // Small public handle for tests and for Softmap to script bulk covers from the console.
  window.__studio = {
    state,
    selectLabel,
    selectTemplate,
    loadDemo,
    renderAll,
    exportCurrent,
    currentLabel,
    currentTemplate,
    currentTemplates,
    filenameFor,
  };

  init();
})();
