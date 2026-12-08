const { Plugin, PluginSettingTab, ItemView, Modal, Setting, Notice, TFile, TFolder, Vault, normalizePath } = require('obsidian');

const VIEW_TYPE_COLLECTDECK = 'collectdeck-view';

const DEFAULT_STATUSES = ['Owned', 'Wishlist', 'Needs Repair', 'For Trade', 'Sold'];

const DECK_PRESETS = {
  typewriters: {
    label: 'Typewriters & Vintage Hardware',
    statuses: ['Working', 'Display', 'Needs Repair', 'Wishlist', 'Sold'],
    lookupUrlTemplate: 'https://typewriterdatabase.com/search.php?q={query}',
    fields: [
      { key: 'brand', label: 'Brand', type: 'text', showOnCard: true },
      { key: 'model', label: 'Model', type: 'text', showOnCard: true },
      { key: 'year', label: 'Year', type: 'number', showOnCard: true },
      { key: 'serial_number', label: 'Serial Number', type: 'text', showOnCard: false },
      { key: 'ribbon_type', label: 'Ribbon / Spool', type: 'text', showOnCard: false },
      { key: 'key_layout', label: 'Keyboard Layout', type: 'select', options: ['QWERTY', 'QWERTZ', 'AZERTY', 'Nordic'], showOnCard: false },
      { key: 'condition', label: 'Condition', type: 'select', options: ['Mint', 'Working', 'Needs Service', 'Parts Only'], showOnCard: false },
      { key: 'acquired_from', label: 'Acquired From', type: 'text', showOnCard: false }
    ]
  },
  pens: {
    label: 'Fountain Pens & Stationery',
    statuses: ['Inked', 'Flushed', 'Stored', 'Wishlist', 'Sold'],
    lookupUrlTemplate: 'https://www.google.com/search?q={query}+fountain+pen',
    fields: [
      { key: 'brand', label: 'Brand', type: 'text', showOnCard: true },
      { key: 'model', label: 'Model', type: 'text', showOnCard: true },
      { key: 'nib_size', label: 'Nib Size', type: 'select', options: ['EF', 'F', 'MF', 'M', 'B', 'Stub', 'Flex'], showOnCard: true },
      { key: 'nib_material', label: 'Nib Material', type: 'select', options: ['Steel', '14k Gold', '18k Gold', '21k Gold', 'Titanium'], showOnCard: false },
      { key: 'filling_system', label: 'Filling System', type: 'select', options: ['Cartridge/Converter', 'Piston', 'Vacuum', 'Eyedropper', 'Lever'], showOnCard: false },
      { key: 'inked_with', label: 'Currently Inked', type: 'text', showOnCard: false }
    ]
  },
  inks: {
    label: 'Fountain Pen Inks',
    statuses: ['In Use', 'Full Bottle', 'Sample', 'Empty', 'Wishlist'],
    lookupUrlTemplate: 'https://mountainofink.com/search?q={query}',
    fields: [
      { key: 'brand', label: 'Brand', type: 'text', showOnCard: true },
      { key: 'color_family', label: 'Color Family', type: 'select', options: ['Black', 'Blue', 'Blue-Black', 'Red / Burgundy', 'Green', 'Brown', 'Purple', 'Orange / Yellow', 'Teal', 'Grey'], showOnCard: true },
      { key: 'properties', label: 'Properties', type: 'select', options: ['Standard', 'Shading', 'Sheen', 'Shimmer', 'Waterproof / Iron Gall'], showOnCard: true },
      { key: 'volume_ml', label: 'Bottle Size (ml)', type: 'number', showOnCard: false },
      { key: 'wetness', label: 'Flow / Wetness', type: 'select', options: ['Dry', 'Average', 'Wet'], showOnCard: false }
    ]
  },
  cameras: {
    label: 'Cameras & Vintage Lenses',
    statuses: ['Loaded with Film', 'Shelf', 'Needs Service', 'Wishlist', 'Sold'],
    lookupUrlTemplate: 'http://camera-wiki.org/index.php?search={query}',
    fields: [
      { key: 'brand', label: 'Brand', type: 'text', showOnCard: true },
      { key: 'model', label: 'Model', type: 'text', showOnCard: true },
      { key: 'year', label: 'Year', type: 'number', showOnCard: true },
      { key: 'format', label: 'Film / Sensor', type: 'select', options: ['35mm Film', '120 Medium Format', 'Half-Frame', 'APS-C', 'Full Frame'], showOnCard: false },
      { key: 'lens_mount', label: 'Lens / Mount', type: 'text', showOnCard: false },
      { key: 'battery_type', label: 'Battery', type: 'text', showOnCard: false },
      { key: 'condition', label: 'Condition', type: 'select', options: ['Mint', 'Working', 'Light Seals Needed', 'For Parts'], showOnCard: false }
    ]
  },
  watches: {
    label: 'Watches & Horology',
    statuses: ['In Rotation', 'Watch Box', 'Needs Service', 'Wishlist', 'Sold'],
    lookupUrlTemplate: 'https://watchbase.com/search?q={query}',
    fields: [
      { key: 'brand', label: 'Brand', type: 'text', showOnCard: true },
      { key: 'model', label: 'Model', type: 'text', showOnCard: true },
      { key: 'movement', label: 'Movement', type: 'select', options: ['Automatic', 'Manual Wind', 'Quartz', 'Solar'], showOnCard: true },
      { key: 'case_size_mm', label: 'Case Size (mm)', type: 'number', showOnCard: false },
      { key: 'lug_width_mm', label: 'Lug Width (mm)', type: 'number', showOnCard: false },
      { key: 'strap', label: 'Strap / Bracelet', type: 'text', showOnCard: false }
    ]
  },
  cards: {
    label: 'Trading Cards (Pokemon / MTG)',
    statuses: ['Binder', 'Graded / Slab', 'Deck', 'For Trade', 'Wishlist'],
    lookupUrlTemplate: 'https://www.cardmarket.com/en/Pokemon/Products/Search?searchString={query}',
    fields: [
      { key: 'set_name', label: 'Set / Expansion', type: 'text', showOnCard: true },
      { key: 'card_number', label: 'Card Number', type: 'text', showOnCard: true },
      { key: 'rarity', label: 'Rarity', type: 'select', options: ['Common', 'Uncommon', 'Rare', 'Holo Rare', 'Ultra Rare', 'Secret Rare'], showOnCard: true },
      { key: 'grade', label: 'Grade / Condition', type: 'select', options: ['PSA 10', 'PSA 9', 'PSA 8', 'NM', 'LP', 'MP', 'HP'], showOnCard: false },
      { key: 'language', label: 'Language', type: 'select', options: ['English', 'Japanese', 'Swedish', 'German'], showOnCard: false },
      { key: 'acquired_from', label: 'Acquired From', type: 'text', showOnCard: false }
    ]
  },
  keyboards: {
    label: 'Mechanical Keyboards & Switches',
    statuses: ['On Desk', 'Shelf', 'Unbuilt Kit', 'Wishlist', 'Sold'],
    lookupUrlTemplate: 'https://www.google.com/search?q={query}+mechanical+keyboard',
    fields: [
      { key: 'brand', label: 'Maker / Brand', type: 'text', showOnCard: true },
      { key: 'layout', label: 'Layout', type: 'select', options: ['60%', '65%', '75%', 'TKL', 'Full Size', 'Alice / Ergo', '40%'], showOnCard: true },
      { key: 'switches', label: 'Switches', type: 'text', showOnCard: true },
      { key: 'switch_type', label: 'Switch Feel', type: 'select', options: ['Tactile', 'Linear', 'Clicky', 'Topre / Electro-Capacitive'], showOnCard: false },
      { key: 'keycaps', label: 'Keycaps', type: 'text', showOnCard: false },
      { key: 'plate_material', label: 'Plate Material', type: 'select', options: ['Aluminum', 'Brass', 'Polycarbonate', 'FR4', 'Carbon Fiber'], showOnCard: false }
    ]
  },
  retrogames: {
    label: 'Retro Games & Consoles',
    statuses: ['Owned', 'Playing', 'Completed', 'Wishlist', 'For Trade'],
    lookupUrlTemplate: 'https://www.pricecharting.com/search-products?q={query}&type=prices',
    fields: [
      { key: 'platform', label: 'Platform', type: 'select', options: ['Game Boy', 'GBA', 'NES', 'SNES', 'N64', 'PS1', 'PS2', 'Mega Drive'], showOnCard: true },
      { key: 'completeness', label: 'Completeness', type: 'select', options: ['CIB (Complete)', 'Boxed', 'Loose Cart/Disc', 'Sealed'], showOnCard: true },
      { key: 'region', label: 'Region', type: 'select', options: ['PAL', 'NTSC-U', 'NTSC-J'], showOnCard: true },
      { key: 'release_year', label: 'Year', type: 'number', showOnCard: false },
      { key: 'save_battery', label: 'Battery Status', type: 'select', options: ['Original OK', 'Replaced', 'N/A'], showOnCard: false }
    ]
  },
  crystals: {
    label: 'Crystals & Minerals',
    statuses: ['Display', 'Cabinet', 'Wishlist', 'For Trade'],
    lookupUrlTemplate: 'https://www.mindat.org/search.php?search={query}',
    fields: [
      { key: 'mineral_type', label: 'Mineral / Species', type: 'text', showOnCard: true },
      { key: 'locality', label: 'Locality', type: 'text', showOnCard: true },
      { key: 'weight_g', label: 'Weight (g)', type: 'number', showOnCard: true },
      { key: 'color', label: 'Color', type: 'text', showOnCard: false },
      { key: 'habit', label: 'Crystal Habit / Form', type: 'select', options: ['Raw Cluster', 'Single Point', 'Tumbled', 'Sphere', 'Tower', 'Geode'], showOnCard: false },
      { key: 'acquired_from', label: 'Acquired From', type: 'text', showOnCard: false }
    ]
  },
  vinyl: {
    label: 'Vinyl Pressings & Editions',
    statuses: ['In Collection', 'Now Spinning', 'Wishlist', 'For Trade', 'Sold'],
    lookupUrlTemplate: 'https://www.discogs.com/search/?q={query}&type=release',
    fields: [
      { key: 'artist', label: 'Artist', type: 'text', showOnCard: true },
      { key: 'label_catno', label: 'Label & Cat#', type: 'text', showOnCard: true },
      { key: 'pressing_year', label: 'Pressing Year', type: 'number', showOnCard: true },
      { key: 'matrix_runout', label: 'Matrix / Runout', type: 'text', showOnCard: false },
      { key: 'media_grade', label: 'Media Grade', type: 'select', options: ['M', 'NM', 'VG+', 'VG', 'G+'], showOnCard: false },
      { key: 'sleeve_grade', label: 'Sleeve Grade', type: 'select', options: ['M', 'NM', 'VG+', 'VG', 'G+'], showOnCard: false },
      { key: 'color_variant', label: 'Vinyl Variant', type: 'text', showOnCard: false }
    ]
  },
  blank: {
    label: 'Blank Custom Collection',
    statuses: DEFAULT_STATUSES,
    lookupUrlTemplate: 'https://www.google.com/search?q={query}',
    fields: [
      { key: 'category', label: 'Category', type: 'text', showOnCard: true },
      { key: 'maker', label: 'Maker / Origin', type: 'text', showOnCard: true },
      { key: 'year', label: 'Year', type: 'number', showOnCard: true }
    ]
  }
};

const DEFAULT_SETTINGS = {
  attachmentsFolder: '99 Obsidian/_Bilagor/09 Collections',
  organizeAttachmentsByDeck: true,
  maxImageKb: 50,
  maxImageDimension: 720,
  showStatsBar: true,
  enableValuation: true,
  currencySymbol: 'kr',
  enableGrails: true,
  showLabelButton: true,
  showReferenceSection: true,
  showReferenceUrlField: true,
  showDatabaseLookupBtn: true,
  showMarketCompsBtn: true,
  showChecklistSection: true,
  showProvenanceButton: true,
  showMaintenanceLog: true,
  showInsightsButton: true,
  showRandomButton: true,
  showCsvTools: true,
  showCatalogReportButton: true,
  activeDeckId: 'deck-typewriters',
  viewMode: 'grid',
  mirrorToDailyNote: false,
  dailyNotesFolder: '20 Dagbok & Logg',
  decks: [
    {
      id: 'deck-typewriters',
      name: 'Typewriters',
      folder: 'Collections/Typewriters',
      attachmentsFolder: '',
      statuses: [...DECK_PRESETS.typewriters.statuses],
      lookupUrlTemplate: DECK_PRESETS.typewriters.lookupUrlTemplate,
      fields: JSON.parse(JSON.stringify(DECK_PRESETS.typewriters.fields))
    },
    {
      id: 'deck-pens',
      name: 'Fountain Pens',
      folder: 'Collections/Fountain Pens',
      attachmentsFolder: '',
      statuses: [...DECK_PRESETS.pens.statuses],
      lookupUrlTemplate: DECK_PRESETS.pens.lookupUrlTemplate,
      fields: JSON.parse(JSON.stringify(DECK_PRESETS.pens.fields))
    }
  ]
};

function slugifyKey(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'custom_field';
}

function sanitizeFileName(name) {
  return String(name || 'Untitled')
    .replace(/[\\/*?:"<>|]/g, '')
    .trim() || 'Untitled';
}

function stripWikiLink(val) {
  return String(val || '').replace(/^\[\[|\]\]$/g, '').split('|')[0].trim();
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseCsvText(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
}

async function compressImageFile(browserFile, maxBytes = 50 * 1024, maxDim = 720) {
  const arrayBuffer = await browserFile.arrayBuffer();
  const blobUrl = URL.createObjectURL(new Blob([arrayBuffer], { type: browserFile.type || 'image/jpeg' }));
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = blobUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const encode = (w, h, q) =>
      new Promise((resolve) => {
        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', q);
      });

    let quality = 0.84;
    let outBlob = await encode(width, height, quality);

    while (outBlob && outBlob.size > maxBytes && quality > 0.25) {
      quality = Math.max(0.25, quality - 0.08);
      outBlob = await encode(width, height, quality);
    }

    while (outBlob && outBlob.size > maxBytes && Math.max(width, height) > 220) {
      width = Math.max(1, Math.round(width * 0.85));
      height = Math.max(1, Math.round(height * 0.85));
      outBlob = await encode(width, height, quality);
    }

    if (outBlob) {
      return await outBlob.arrayBuffer();
    }
    return arrayBuffer;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

class PhotoLightboxModal extends Modal {
  constructor(app, item, photos, startIndex, resolveUrlFn, onSetCover) {
    super(app);
    this.item = item;
    this.photos = photos;
    this.currentIndex = startIndex;
    this.resolveUrlFn = resolveUrlFn;
    this.onSetCover = onSetCover;
    this.keyHandler = (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.step(-1);
      }
    };
  }

  onOpen() {
    this.modalEl.addClass('cd-lightbox-modal');
    window.addEventListener('keydown', this.keyHandler);
    this.renderLightbox();
  }

  onClose() {
    window.removeEventListener('keydown', this.keyHandler);
    this.contentEl.empty();
  }

  step(delta) {
    if (!this.photos.length) return;
    this.currentIndex = (this.currentIndex + delta + this.photos.length) % this.photos.length;
    this.renderLightbox();
  }

  renderLightbox() {
    const { contentEl } = this;
    contentEl.empty();
    const wrap = contentEl.createDiv({ cls: 'cd-lightbox' });

    const header = wrap.createDiv({ cls: 'cd-lightbox-header' });
    header.createDiv({
      cls: 'cd-lightbox-title',
      text: `${this.item.title} (${this.currentIndex + 1} / ${this.photos.length})`
    });

    const headerBtns = header.createDiv({ cls: 'cd-lightbox-nav' });
    if (this.currentIndex === 0) {
      headerBtns.createSpan({ cls: 'cd-cover-status', text: '★ Cover image' });
    } else if (this.onSetCover) {
      const setCoverBtn = headerBtns.createEl('button', {
        cls: 'cd-btn cd-btn-primary',
        text: '★ Set as cover'
      });
      setCoverBtn.addEventListener('click', async () => {
        await this.onSetCover(this.currentIndex);
        this.currentIndex = 0;
        this.renderLightbox();
      });
    }

    const stage = wrap.createDiv({ cls: 'cd-lightbox-stage' });
    const url = this.resolveUrlFn(this.photos[this.currentIndex], this.item.file.path);
    if (url) {
      stage.createEl('img', { attr: { src: url, alt: this.item.title } });
    }

    if (this.photos.length > 1) {
      const nav = wrap.createDiv({ cls: 'cd-lightbox-nav' });
      const prevBtn = nav.createEl('button', { cls: 'cd-btn', text: '◀ Prev' });
      prevBtn.addEventListener('click', () => this.step(-1));
      const nextBtn = nav.createEl('button', { cls: 'cd-btn', text: 'Next ▶' });
      nextBtn.addEventListener('click', () => this.step(1));
    }
  }
}

class InsightsModal extends Modal {
  constructor(app, plugin, deck, items) {
    super(app);
    this.plugin = plugin;
    this.deck = deck;
    this.items = items;
  }

  async onOpen() {
    this.modalEl.addClass('cd-insights-modal');
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: `${this.deck.name} — Collector Insights` });

    const logCounts = [];
    let totalLogs = 0;
    for (const item of this.items) {
      const text = await this.app.vault.read(item.file);
      const lines = text.split(/\r?\n/);
      const idx = lines.findIndex((l) => /^##\s+Collector Log/i.test(l.trim()));
      let c = 0;
      if (idx !== -1) {
        for (let i = idx + 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line.startsWith('## ')) break;
          if (line.startsWith('- ')) c++;
        }
      }
      totalLogs += c;
      if (c > 0) logCounts.push([item.title, c]);
    }
    logCounts.sort((a, b) => b[1] - a[1]);

    const kpis = contentEl.createDiv({ cls: 'cd-insights-kpis' });
    this.addKpi(kpis, String(this.items.length), 'Total Items');
    if (this.plugin.settings.enableGrails !== false) {
      this.addKpi(kpis, String(this.items.filter((i) => i.favorite).length), 'Grails / Favorites');
    }
    this.addKpi(kpis, String(this.items.reduce((a, b) => a + b.photos.length, 0)), 'Total Photos');
    this.addKpi(kpis, String(totalLogs), 'Collector Log Entries');

    const grid = contentEl.createDiv({ cls: 'cd-insights-grid' });

    const statusMap = {};
    for (const it of this.items) {
      statusMap[it.status] = (statusMap[it.status] || 0) + 1;
    }
    this.renderBarChart(grid, 'By Status', Object.entries(statusMap).sort((a, b) => b[1] - a[1]));

    const chartFields = this.deck.fields.filter((f) => f.type === 'select' || f.key === 'brand' || f.key === 'artist' || f.key === 'maker').slice(0, 2);
    for (const cf of chartFields) {
      const counts = {};
      for (const it of this.items) {
        const val = stripWikiLink(it.fm[cf.key]);
        if (val) counts[val] = (counts[val] || 0) + 1;
      }
      const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
      if (entries.length > 0) {
        this.renderBarChart(grid, `By ${cf.label}`, entries);
      }
    }

    const yearField = this.deck.fields.find((f) => /year/i.test(f.key));
    if (yearField) {
      const decades = {};
      for (const it of this.items) {
        const y = Number(it.fm[yearField.key]);
        if (y >= 1800 && y <= 2100) {
          const dec = `${Math.floor(y / 10) * 10}s`;
          decades[dec] = (decades[dec] || 0) + 1;
        }
      }
      const decEntries = Object.entries(decades).sort((a, b) => a[0].localeCompare(b[0]));
      if (decEntries.length > 0) {
        this.renderBarChart(grid, 'By Decade', decEntries);
      }
    }

    if (logCounts.length > 0) {
      this.renderBarChart(grid, 'Most Logged / Serviced', logCounts.slice(0, 6));
    }
  }

  addKpi(parent, num, label) {
    const card = parent.createDiv({ cls: 'cd-kpi-card' });
    card.createDiv({ cls: 'cd-kpi-num', text: num });
    card.createDiv({ cls: 'cd-kpi-label', text: label });
  }

  renderBarChart(parent, title, entries) {
    const box = parent.createDiv({ cls: 'cd-chart-box' });
    box.createDiv({ cls: 'cd-chart-title', text: title });
    const maxVal = Math.max(1, ...entries.map((e) => e[1]));
    for (const [label, count] of entries) {
      const row = box.createDiv({ cls: 'cd-bar-row' });
      row.createDiv({ cls: 'cd-bar-label', text: label, attr: { title: label } });
      const track = row.createDiv({ cls: 'cd-bar-track' });
      const fill = track.createDiv({ cls: 'cd-bar-fill' });
      fill.style.width = `${Math.round((count / maxVal) * 100)}%`;
      row.createDiv({ cls: 'cd-bar-count', text: String(count) });
    }
  }
}

class ArchiveLabelModal extends Modal {
  constructor(app, deck, item) {
    super(app);
    this.deck = deck;
    this.item = item;
  }

  buildPlainText() {
    const lines = [
      `[${this.deck.name.toUpperCase()}]`,
      `${this.item.title}${this.item.favorite ? ' ★' : ''}`,
      `Status: ${this.item.status}`
    ];
    for (const f of this.deck.fields) {
      const val = stripWikiLink(this.item.fm[f.key]);
      if (val) lines.push(`${f.label}: ${val}`);
    }
    lines.push(`Vault: ${this.item.file.path}`);
    return lines.join('\n');
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Archive / Box Spec Label' });

    const card = contentEl.createDiv({ cls: 'cd-label-card' });
    card.createDiv({ cls: 'cd-label-card-deck', text: `${this.deck.name} • ${this.item.status}` });
    card.createDiv({
      cls: 'cd-label-card-title',
      text: `${this.item.title}${this.item.favorite ? ' ★' : ''}`
    });

    const rows = card.createDiv({ cls: 'cd-label-card-rows' });
    for (const f of this.deck.fields) {
      const val = stripWikiLink(this.item.fm[f.key]);
      if (val) {
        rows.createDiv({ text: `${f.label}: ${val}` });
      }
    }
    rows.createDiv({ text: `File: ${this.item.file.path}` });

    const footer = new Setting(contentEl);
    footer.addButton((b) => {
      b.setButtonText('Copy Text Label')
        .setCta()
        .onClick(async () => {
          await navigator.clipboard.writeText(this.buildPlainText());
          new Notice('Archive label copied to clipboard');
        });
    });

    footer.addButton((b) => {
      b.setButtonText('Print Label')
        .onClick(() => {
          const w = window.open('', '_blank', 'width=460,height=420');
          if (!w) {
            new Notice('Pop-up blocked — use Copy Text Label instead.');
            return;
          }
          const pre = w.document.createElement('pre');
          pre.style.fontFamily = 'monospace';
          pre.style.fontSize = '13px';
          pre.style.padding = '16px';
          pre.style.border = '2px dashed #333';
          pre.style.whiteSpace = 'pre-wrap';
          pre.textContent = this.buildPlainText();
          w.document.body.appendChild(pre);
          w.focus();
          w.print();
        });
    });
  }
}

class CsvImportModal extends Modal {
  constructor(app, plugin, deck, onImported) {
    super(app);
    this.plugin = plugin;
    this.deck = deck;
    this.onImported = onImported;
    this.headers = [];
    this.rows = [];
    this.mapping = {};
  }

  onOpen() {
    this.renderModal();
  }

  getTargetOptions() {
    const opts = [
      ['', '-- Skip column --'],
      ['title', 'Title (Item Name)'],
      ['status', 'Status'],
      ['favorite', 'Grail / Favorite (true/yes)'],
      ['purchase_price', 'Purchase Price'],
      ['estimated_value', 'Estimated Value'],
      ['reference_url', 'Reference URL']
    ];
    for (const f of this.deck.fields) {
      opts.push([f.key, `Spec: ${f.label}`]);
    }
    return opts;
  }

  autoMapHeaders() {
    this.mapping = {};
    const fieldByNorm = {};
    for (const f of this.deck.fields) {
      fieldByNorm[f.key.toLowerCase()] = f.key;
      fieldByNorm[f.label.toLowerCase()] = f.key;
    }

    this.headers.forEach((h, idx) => {
      const norm = h.toLowerCase().trim();
      if (['title', 'name', 'item'].includes(norm)) this.mapping[idx] = 'title';
      else if (norm === 'status') this.mapping[idx] = 'status';
      else if (['grail', 'favorite'].includes(norm)) this.mapping[idx] = 'favorite';
      else if (['purchase_price', 'purchase price', 'paid', 'price'].includes(norm)) this.mapping[idx] = 'purchase_price';
      else if (['estimated_value', 'estimated value', 'value'].includes(norm)) this.mapping[idx] = 'estimated_value';
      else if (['reference_url', 'reference url', 'url', 'link'].includes(norm)) this.mapping[idx] = 'reference_url';
      else if (fieldByNorm[norm]) this.mapping[idx] = fieldByNorm[norm];
      else this.mapping[idx] = '';
    });
  }

  renderModal() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: `Import CSV into ${this.deck.name}` });

    const fileSetting = new Setting(contentEl)
      .setName('Choose CSV file')
      .setDesc('First row must contain column headers');
    const fileInput = fileSetting.controlEl.createEl('input', {
      attr: { type: 'file', accept: '.csv,text/csv' }
    });
    fileInput.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const text = await f.text();
      const parsed = parseCsvText(text);
      if (parsed.length < 2) {
        new Notice('CSV needs at least a header row and one data row.');
        return;
      }
      this.headers = parsed[0];
      this.rows = parsed.slice(1);
      this.autoMapHeaders();
      this.renderModal();
    });

    if (this.headers.length > 0) {
      contentEl.createEl('p', { text: `Found ${this.rows.length} rows. Map columns to ${this.deck.name} fields:` });
      const mapList = contentEl.createDiv({ cls: 'cd-csv-map-list' });
      const targetOpts = this.getTargetOptions();

      this.headers.forEach((h, idx) => {
        const row = mapList.createDiv({ cls: 'cd-csv-map-row' });
        row.createSpan({ text: `${h} (e.g. "${(this.rows[0][idx] || '').slice(0, 28)}")` });
        const sel = row.createEl('select', { cls: 'cd-select' });
        for (const [val, lbl] of targetOpts) {
          const opt = sel.createEl('option', { value: val, text: lbl });
          if (this.mapping[idx] === val) opt.selected = true;
        }
        sel.addEventListener('change', (e) => {
          this.mapping[idx] = e.target.value;
        });
      });

      new Setting(contentEl).addButton((btn) => {
        btn.setButtonText(`Import ${this.rows.length} Items`)
          .setCta()
          .onClick(() => this.runImport());
      });
    }
  }

  async runImport() {
    await this.plugin.ensureFolder(this.deck.folder);
    const defaultStatus = (Array.isArray(this.deck.statuses) && this.deck.statuses[0]) || 'Owned';
    let created = 0;

    for (const r of this.rows) {
      const data = {};
      this.headers.forEach((_, idx) => {
        const target = this.mapping[idx];
        if (target && r[idx] !== undefined) {
          data[target] = r[idx];
        }
      });

      const title = String(data.title || '').trim();
      if (!title) continue;

      const status = String(data.status || defaultStatus).trim() || defaultStatus;
      const favRaw = String(data.favorite || '').toLowerCase();
      const favorite = ['true', 'yes', '1', 'y'].includes(favRaw);

      const lines = [
        '---',
        'typ: collectdeck',
        `deck: "${this.deck.name.replace(/"/g, '\\"')}"`,
        `title: "${title.replace(/"/g, '\\"')}"`,
        `status: "${status.replace(/"/g, '\\"')}"`,
        `favorite: ${favorite}`
      ];

      if (data.reference_url) {
        lines.push(`reference_url: "${String(data.reference_url).replace(/"/g, '\\"')}"`);
      }
      if (this.plugin.settings.enableValuation) {
        lines.push(`purchase_price: ${Number(data.purchase_price) || 0}`);
        lines.push(`estimated_value: ${Number(data.estimated_value) || 0}`);
      }
      lines.push(`added_date: "${todayISO()}"`, 'photos: []');

      for (const f of this.deck.fields) {
        const raw = data[f.key];
        if (f.type === 'checkbox') {
          lines.push(`${f.key}: ${['true', 'yes', '1'].includes(String(raw || '').toLowerCase())}`);
        } else if ((f.type === 'number' || f.type === 'currency') && raw !== undefined && raw !== '') {
          const num = Number(String(raw).replace(',', '.'));
          lines.push(`${f.key}: ${Number.isNaN(num) ? 0 : num}`);
        } else {
          const str = raw !== undefined && raw !== null ? String(raw).replace(/"/g, '\\"') : '';
          lines.push(`${f.key}: "${str}"`);
        }
      }

      lines.push('---', '', `# ${title}`, '', '## Collector Log', `- **${todayISO()}** [Imported]: Imported via CSV`, '');

      const safeName = sanitizeFileName(title);
      let targetPath = normalizePath(`${this.deck.folder}/${safeName}.md`);
      let counter = 2;
      while (this.app.vault.getAbstractFileByPath(targetPath)) {
        targetPath = normalizePath(`${this.deck.folder}/${safeName} ${counter}.md`);
        counter++;
      }
      await this.app.vault.create(targetPath, lines.join('\n'));
      created++;
    }

    new Notice(`Imported ${created} items into ${this.deck.name}`);
    this.close();
    if (this.onImported) setTimeout(() => this.onImported(), 150);
  }
}

class CollectDeckView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.statusFilter = 'All';
    this.grailsOnly = false;
    this.fieldFilters = {};
    this.searchQuery = '';
    this.sortBy = 'modified';
    this.selectedPath = null;
    this.activePhotoIndex = 0;
    this.confirmRemovePhoto = false;
    this.mobileMenuOpen = false;
  }

  getViewType() {
    return VIEW_TYPE_COLLECTDECK;
  }

  getDisplayText() {
    return 'CollectDeck';
  }

  getIcon() {
    return 'layers';
  }

  async onOpen() {
    this.render();
  }

  getActiveDeck() {
    const decks = this.plugin.settings.decks;
    if (!decks || decks.length === 0) return null;
    let found = decks.find((d) => d.id === this.plugin.settings.activeDeckId);
    if (!found) {
      found = decks[0];
      this.plugin.settings.activeDeckId = found.id;
    }
    return found;
  }

  getDeckStatuses(deck) {
    if (deck && Array.isArray(deck.statuses) && deck.statuses.length > 0) {
      return deck.statuses;
    }
    return DEFAULT_STATUSES;
  }

  getDeckItems(deck) {
    if (!deck || !deck.folder) return [];
    const files = this.plugin.getMarkdownFilesInFolder(deck.folder);

    const defaultStatus = this.getDeckStatuses(deck)[0] || 'Owned';
    const items = [];
    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      const fm = cache && cache.frontmatter ? { ...cache.frontmatter } : {};
      if (fm.typ === 'collectdeck-report') continue;
      items.push({
        file,
        fm,
        title: fm.title || file.basename,
        status: fm.status || defaultStatus,
        favorite: Boolean(fm.favorite),
        referenceUrl: fm.reference_url ? String(fm.reference_url).trim() : '',
        purchasePrice: Number(fm.purchase_price) || 0,
        estimatedValue: Number(fm.estimated_value) || 0,
        photos: this.extractPhotos(fm)
      });
    }
    return items;
  }

  findBacklinksForItem(targetDeck, targetItem) {
    const results = [];
    const targetNames = new Set([
      targetItem.title.toLowerCase(),
      targetItem.file.basename.toLowerCase()
    ]);

    for (const otherDeck of this.plugin.settings.decks) {
      if (otherDeck.id === targetDeck.id) continue;
      const linkFields = otherDeck.fields.filter(
        (f) => f.type === 'deck_link' && f.targetDeckId === targetDeck.id
      );
      if (linkFields.length === 0) continue;

      const otherItems = this.getDeckItems(otherDeck);
      for (const oi of otherItems) {
        for (const lf of linkFields) {
          const val = stripWikiLink(oi.fm[lf.key]).toLowerCase();
          if (val && targetNames.has(val)) {
            results.push({ deck: otherDeck, item: oi, fieldLabel: lf.label });
          }
        }
      }
    }
    return results;
  }

  async jumpToDeckItem(targetDeckId, itemNameOrPath) {
    const targetDeck = this.plugin.settings.decks.find((d) => d.id === targetDeckId);
    if (!targetDeck) return;
    const targetItems = this.getDeckItems(targetDeck);
    const clean = stripWikiLink(itemNameOrPath).toLowerCase();
    const match = targetItems.find(
      (i) =>
        i.file.path === itemNameOrPath ||
        i.title.toLowerCase() === clean ||
        i.file.basename.toLowerCase() === clean
    );
    if (!match) {
      new Notice(`Could not find "${stripWikiLink(itemNameOrPath)}" in ${targetDeck.name}`);
      return;
    }
    this.plugin.settings.activeDeckId = targetDeck.id;
    this.resetFilters();
    this.selectedPath = match.file.path;
    this.activePhotoIndex = 0;
    this.confirmRemovePhoto = false;
    await this.plugin.saveSettings();
    this.render();
  }

  extractPhotos(fm) {
    const list = [];
    if (Array.isArray(fm.photos)) {
      for (const p of fm.photos) {
        if (p) list.push(String(p));
      }
    } else if (typeof fm.photos === 'string' && fm.photos.trim()) {
      list.push(fm.photos.trim());
    }
    if (fm.cover) {
      const c = String(fm.cover).trim();
      if (c && !list.includes(c)) {
        list.unshift(c);
      }
    }
    return list;
  }

  resolvePhotoUrl(linkText, sourcePath) {
    if (!linkText) return null;
    const clean = stripWikiLink(linkText);
    if (!clean) return null;
    if (/^https?:\/\//i.test(clean)) return clean;
    const target = this.app.metadataCache.getFirstLinkpathDest(clean, sourcePath);
    if (target instanceof TFile) {
      return this.app.vault.getResourcePath(target);
    }
    return null;
  }

  async setItemCoverPhoto(item, photoIndex) {
    if (photoIndex <= 0 || photoIndex >= item.photos.length) return;
    const chosen = item.photos[photoIndex];
    const reordered = [chosen, ...item.photos.filter((_, i) => i !== photoIndex)];
    item.photos = reordered;
    await this.app.fileManager.processFrontMatter(item.file, (fm) => {
      fm.photos = reordered;
      if (fm.cover !== undefined) {
        fm.cover = chosen;
      }
    });
    this.activePhotoIndex = 0;
    this.confirmRemovePhoto = false;
    new Notice('Cover photo updated');
    setTimeout(() => this.render(), 100);
  }

  hasActiveFilters() {
    if (this.statusFilter !== 'All') return true;
    if (this.grailsOnly && this.plugin.settings.enableGrails !== false) return true;
    if (this.searchQuery.trim() !== '') return true;
    return Object.values(this.fieldFilters).some((v) => v && v !== '');
  }

  resetFilters() {
    this.statusFilter = 'All';
    this.grailsOnly = false;
    this.fieldFilters = {};
    this.searchQuery = '';
  }

  filterAndSortItems(items, deck) {
    const q = this.searchQuery.trim().toLowerCase();
    const grailsOn = this.plugin.settings.enableGrails !== false;
    const filtered = items.filter((item) => {
      if (this.statusFilter !== 'All' && item.status !== this.statusFilter) {
        return false;
      }
      if (grailsOn && this.grailsOnly && !item.favorite) {
        return false;
      }
      for (const [fKey, fVal] of Object.entries(this.fieldFilters)) {
        if (!fVal) continue;
        const actual = stripWikiLink(item.fm[fKey]);
        if (actual !== fVal) return false;
      }
      if (!q) return true;
      if (item.title.toLowerCase().includes(q)) return true;
      if (item.status.toLowerCase().includes(q)) return true;
      for (const field of deck.fields) {
        const val = item.fm[field.key];
        if (val !== undefined && val !== null && String(val).toLowerCase().includes(q)) {
          return true;
        }
      }
      return false;
    });

    const valuationOn = Boolean(this.plugin.settings.enableValuation);
    filtered.sort((a, b) => {
      if (grailsOn && this.sortBy === 'grails') {
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
        return a.title.localeCompare(b.title);
      }
      if (this.sortBy === 'name') {
        return a.title.localeCompare(b.title);
      }
      if (valuationOn && this.sortBy === 'value_desc') {
        return b.estimatedValue - a.estimatedValue;
      }
      if (valuationOn && this.sortBy === 'price_desc') {
        return b.purchasePrice - a.purchasePrice;
      }
      return b.file.stat.mtime - a.file.stat.mtime;
    });

    return filtered;
  }

  formatCurrency(num) {
    const sym = this.plugin.settings.currencySymbol || 'kr';
    return `${Math.round(num).toLocaleString()} ${sym}`;
  }

  async exportDeckCsv(deck, items) {
    const showValuation = Boolean(this.plugin.settings.enableValuation);
    const headers = ['Title', 'Status', 'Grail', ...deck.fields.map((f) => f.label)];
    if (showValuation) {
      headers.push('Purchase Price', 'Estimated Value');
    }
    headers.push('Reference URL', 'Added Date');

    const esc = (val) => {
      const s = val === undefined || val === null ? '' : String(val);
      if (/[",\r\n]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const rows = [headers.map(esc).join(',')];
    for (const it of items) {
      const row = [it.title, it.status, it.favorite ? 'Yes' : 'No'];
      for (const f of deck.fields) {
        row.push(stripWikiLink(it.fm[f.key]));
      }
      if (showValuation) {
        row.push(it.purchasePrice || 0, it.estimatedValue || 0);
      }
      row.push(it.referenceUrl || '', it.fm.added_date || '');
      rows.push(row.map(esc).join(','));
    }

    const csvContent = '\uFEFF' + rows.join('\r\n');
    const cleanDeck = sanitizeFileName(deck.name);
    const exportPath = normalizePath(`${deck.folder}/${cleanDeck}-export-${todayISO()}.csv`);
    const existing = this.app.vault.getAbstractFileByPath(exportPath);
    if (existing instanceof TFile) {
      await this.app.vault.modify(existing, csvContent);
    } else {
      await this.app.vault.create(exportPath, csvContent);
    }
    new Notice(`Exported CSV: ${exportPath}`);
  }

  async generateCatalogReport(deck, items) {
    const showValuation = Boolean(this.plugin.settings.enableValuation);
    const lines = [
      '---',
      'typ: collectdeck-report',
      `deck: "${deck.name.replace(/"/g, '\\"')}"`,
      `generated: "${todayISO()}"`,
      '---',
      '',
      `# ${deck.name} — Catalog & Insurance Summary`,
      '',
      `- **Generated:** ${todayISO()}`,
      `- **Total Items:** ${items.length}`,
      `- **Grails / Favorites:** ${items.filter((i) => i.favorite).length}`
    ];

    if (showValuation) {
      const totalPaid = items.reduce((a, b) => a + b.purchasePrice, 0);
      const totalVal = items.reduce((a, b) => a + b.estimatedValue, 0);
      lines.push(`- **Total Invested:** ${this.formatCurrency(totalPaid)}`);
      lines.push(`- **Total Estimated Value:** ${this.formatCurrency(totalVal)}`);
    }

    lines.push('', '## Inventory Table', '');
    const tableCols = ['Item', 'Status', ...deck.fields.slice(0, 4).map((f) => f.label)];
    if (showValuation) tableCols.push('Paid', 'Est. Value');

    lines.push(`| ${tableCols.join(' | ')} |`);
    lines.push(`| ${tableCols.map(() => '---').join(' | ')} |`);

    for (const it of items) {
      const star = it.favorite ? '★ ' : '';
      const cells = [
        `${star}[[${it.file.basename}|${it.title}]]`,
        it.status,
        ...deck.fields.slice(0, 4).map((f) => stripWikiLink(it.fm[f.key]).replace(/\|/g, '/'))
      ];
      if (showValuation) {
        cells.push(
          it.purchasePrice > 0 ? this.formatCurrency(it.purchasePrice) : '-',
          it.estimatedValue > 0 ? this.formatCurrency(it.estimatedValue) : '-'
        );
      }
      lines.push(`| ${cells.join(' | ')} |`);
    }

    const cleanDeck = sanitizeFileName(deck.name);
    const reportPath = normalizePath(`${deck.folder}/${cleanDeck} - Catalog Report.md`);
    const existing = this.app.vault.getAbstractFileByPath(reportPath);
    const md = lines.join('\n') + '\n';
    if (existing instanceof TFile) {
      await this.app.vault.modify(existing, md);
    } else {
      await this.app.vault.create(reportPath, md);
    }
    new Notice(`Created report: ${reportPath}`);
    const fileObj = this.app.vault.getAbstractFileByPath(reportPath);
    if (fileObj instanceof TFile) {
      await this.app.workspace.getLeaf(false).openFile(fileObj);
    }
  }

  render() {
    const container = this.contentEl;
    container.empty();
    container.addClass('cd-root');

    const cfg = this.plugin.settings;
    const activeDeck = this.getActiveDeck();
    const showStats = Boolean(cfg.showStatsBar);
    const showValuation = Boolean(cfg.enableValuation);
    const grailsOn = cfg.enableGrails !== false;

    const allItems = activeDeck ? this.getDeckItems(activeDeck) : [];
    const visibleItems = activeDeck ? this.filterAndSortItems(allItems, activeDeck) : [];

    // Mobile compact top bar (visible only on <= 768px)
    const mobileBar = container.createDiv({ cls: 'cd-mobile-bar' });
    mobileBar.createDiv({
      cls: 'cd-mobile-title',
      text: activeDeck ? `${activeDeck.name} (${visibleItems.length})` : 'CollectDeck'
    });
    const mobileActions = mobileBar.createDiv({ cls: 'cd-mobile-actions' });
    const mobileToggleBtn = mobileActions.createEl('button', {
      cls: 'cd-btn',
      text: this.mobileMenuOpen ? 'Hide menu ▲' : 'Menu ▼'
    });
    mobileToggleBtn.addEventListener('click', () => {
      this.mobileMenuOpen = !this.mobileMenuOpen;
      this.render();
    });
    if (activeDeck) {
      const mobileAddBtn = mobileActions.createEl('button', {
        cls: 'cd-btn cd-btn-primary',
        text: '+ Add'
      });
      mobileAddBtn.addEventListener('click', () => {
        new AddItemModal(this.app, this.plugin, activeDeck, (newPath) => {
          this.selectedPath = newPath;
          this.activePhotoIndex = 0;
          this.confirmRemovePhoto = false;
          this.render();
        }).open();
      });
    }

    // Collapsible chrome wrapper (always visible on desktop, collapsible on mobile)
    const chrome = container.createDiv({
      cls: 'cd-collapsible-chrome' + (this.mobileMenuOpen ? '' : ' is-collapsed-mobile')
    });

    // Header: Deck switcher + actions
    const header = chrome.createDiv({ cls: 'cd-header' });
    const tabs = header.createDiv({ cls: 'cd-deck-tabs' });

    for (const deck of cfg.decks) {
      const tabBtn = tabs.createEl('button', {
        cls: 'cd-deck-tab' + (activeDeck && deck.id === activeDeck.id ? ' is-active' : ''),
        text: deck.name
      });
      tabBtn.addEventListener('click', async () => {
        cfg.activeDeckId = deck.id;
        this.selectedPath = null;
        this.resetFilters();
        this.activePhotoIndex = 0;
        this.confirmRemovePhoto = false;
        this.mobileMenuOpen = false;
        await this.plugin.saveSettings();
        this.render();
      });
    }

    const newDeckBtn = tabs.createEl('button', {
      cls: 'cd-deck-tab cd-deck-tab-new',
      text: '+ New Deck'
    });
    newDeckBtn.addEventListener('click', () => {
      new NewDeckModal(this.app, this.plugin, () => this.render()).open();
    });

    const actions = header.createDiv({ cls: 'cd-header-actions' });
    if (activeDeck && cfg.showInsightsButton !== false) {
      const insightsBtn = actions.createEl('button', {
        cls: 'cd-btn',
        text: '📊 Insights'
      });
      insightsBtn.addEventListener('click', () => {
        const all = this.getDeckItems(activeDeck);
        new InsightsModal(this.app, this.plugin, activeDeck, all).open();
      });
    }

    if (activeDeck) {
      const editSchemaBtn = actions.createEl('button', {
        cls: 'cd-btn',
        text: 'Edit Schema'
      });
      editSchemaBtn.addEventListener('click', () => {
        new EditDeckModal(this.app, this.plugin, activeDeck, () => this.render()).open();
      });
    }

    const settingsBtn = actions.createEl('button', {
      cls: 'cd-btn',
      text: 'Settings'
    });
    settingsBtn.addEventListener('click', () => {
      if (this.app.setting && typeof this.app.setting.open === 'function') {
        this.app.setting.open();
        this.app.setting.openTabById(this.plugin.manifest.id);
      }
    });

    if (activeDeck) {
      const addItemBtn = actions.createEl('button', {
        cls: 'cd-btn cd-btn-primary',
        text: '+ Add Item'
      });
      addItemBtn.addEventListener('click', () => {
        new AddItemModal(this.app, this.plugin, activeDeck, (newPath) => {
          this.selectedPath = newPath;
          this.activePhotoIndex = 0;
          this.confirmRemovePhoto = false;
          this.render();
        }).open();
      });
    }

    if (!activeDeck) {
      const empty = container.createDiv({ cls: 'cd-main-pane' }).createDiv({ cls: 'cd-empty' });
      empty.createEl('h3', { text: 'No collections yet' });
      empty.createEl('p', { text: 'Create your first Deck to start cataloging.' });
      return;
    }

    // Optional Summary Stats strip
    if (showStats) {
      const statsBar = chrome.createDiv({ cls: 'cd-stats-bar' });
      this.renderStatPill(statsBar, 'Items', `${visibleItems.length} / ${allItems.length}`);
      if (grailsOn) {
        const grailCount = allItems.filter((i) => i.favorite).length;
        if (grailCount > 0) {
          this.renderStatPill(statsBar, 'Grails', String(grailCount));
        }
      }

      if (showValuation) {
        const totalInvested = visibleItems.reduce((acc, it) => acc + it.purchasePrice, 0);
        const totalEstValue = visibleItems.reduce((acc, it) => acc + it.estimatedValue, 0);
        const netDiff = totalEstValue - totalInvested;

        this.renderStatPill(statsBar, 'Invested', this.formatCurrency(totalInvested));
        this.renderStatPill(statsBar, 'Est. Value', this.formatCurrency(totalEstValue));
        const netClass = netDiff > 0 ? 'cd-stat-pos' : netDiff < 0 ? 'cd-stat-neg' : '';
        const netPrefix = netDiff > 0 ? '+' : '';
        this.renderStatPill(statsBar, 'Net', `${netPrefix}${this.formatCurrency(netDiff)}`, netClass);
      }
    }

    // Toolbar
    const toolbar = chrome.createDiv({ cls: 'cd-toolbar' });
    const statusPills = toolbar.createDiv({ cls: 'cd-status-pills' });

    const deckStatuses = this.getDeckStatuses(activeDeck);
    const extraUsed = Array.from(new Set(allItems.map((i) => i.status))).filter((s) => !deckStatuses.includes(s));
    const statusOptions = ['All', ...deckStatuses, ...extraUsed];

    for (const st of statusOptions) {
      const count = st === 'All' ? allItems.length : allItems.filter((i) => i.status === st).length;
      if (st !== 'All' && count === 0) continue;
      const pill = statusPills.createEl('button', {
        cls: 'cd-pill' + (!(grailsOn && this.grailsOnly) && this.statusFilter === st ? ' is-active' : ''),
        text: `${st} (${count})`
      });
      pill.addEventListener('click', () => {
        this.statusFilter = st;
        this.grailsOnly = false;
        this.render();
      });
    }

    if (grailsOn) {
      const totalGrails = allItems.filter((i) => i.favorite).length;
      if (totalGrails > 0 || this.grailsOnly) {
        const grailPill = statusPills.createEl('button', {
          cls: 'cd-pill' + (this.grailsOnly ? ' is-active' : ''),
          text: `★ Grails (${totalGrails})`
        });
        grailPill.addEventListener('click', () => {
          this.grailsOnly = !this.grailsOnly;
          this.render();
        });
      }
    }

    const controls = toolbar.createDiv({ cls: 'cd-controls' });

    const filterableFields = activeDeck.fields.filter(
      (f) => (f.type === 'select' && Array.isArray(f.options) && f.options.length > 0) || f.type === 'deck_link'
    );
    for (const sf of filterableFields.slice(0, 3)) {
      const usedValues = Array.from(
        new Set(allItems.map((i) => stripWikiLink(i.fm[sf.key])).filter(Boolean))
      );
      if (usedValues.length === 0) continue;

      const fSel = controls.createEl('select', { cls: 'cd-select' });
      fSel.createEl('option', { value: '', text: `${sf.label}: All` });
      for (const optVal of usedValues) {
        const optEl = fSel.createEl('option', { value: optVal, text: `${sf.label}: ${optVal}` });
        if (this.fieldFilters[sf.key] === optVal) optEl.selected = true;
      }
      fSel.addEventListener('change', (e) => {
        this.fieldFilters[sf.key] = e.target.value;
        this.render();
      });
    }

    const searchInput = controls.createEl('input', {
      cls: 'cd-search',
      attr: { type: 'search', placeholder: 'Search title, serial, specs...' }
    });
    searchInput.value = this.searchQuery;
    searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.renderBody(bodyEl, activeDeck);
    });

    if (this.hasActiveFilters()) {
      const resetBtn = controls.createEl('button', {
        cls: 'cd-btn',
        text: '↺ Reset'
      });
      resetBtn.addEventListener('click', () => {
        this.resetFilters();
        this.render();
      });
    }

    const sortSelect = controls.createEl('select', { cls: 'cd-select' });
    const sorts = [['modified', 'Sort: Recent']];
    if (grailsOn) sorts.push(['grails', 'Sort: Grails First']);
    sorts.push(['name', 'Sort: Name A-Z']);
    if (showValuation) {
      sorts.push(['value_desc', 'Sort: Value High-Low']);
      sorts.push(['price_desc', 'Sort: Price High-Low']);
    } else if (this.sortBy === 'value_desc' || this.sortBy === 'price_desc') {
      this.sortBy = 'modified';
    }
    if (!grailsOn && this.sortBy === 'grails') this.sortBy = 'modified';

    for (const [val, label] of sorts) {
      const opt = sortSelect.createEl('option', { value: val, text: label });
      if (this.sortBy === val) opt.selected = true;
    }
    sortSelect.addEventListener('change', (e) => {
      this.sortBy = e.target.value;
      this.renderBody(bodyEl, activeDeck);
    });

    if (cfg.showRandomButton !== false) {
      const randomBtn = controls.createEl('button', {
        cls: 'cd-btn',
        text: '🎲 Pick Random',
        attr: { title: 'Pick a random item from current view' }
      });
      randomBtn.addEventListener('click', () => {
        const pool = this.filterAndSortItems(this.getDeckItems(activeDeck), activeDeck);
        if (pool.length === 0) {
          new Notice('No items match current filter.');
          return;
        }
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        this.selectedPath = chosen.file.path;
        this.activePhotoIndex = 0;
        this.confirmRemovePhoto = false;
        this.mobileMenuOpen = false;
        new Notice(`Picked: ${chosen.title}`);
        this.render();
      });
    }

    const viewToggleBtn = controls.createEl('button', {
      cls: 'cd-btn',
      text: cfg.viewMode === 'grid' ? 'List View' : 'Grid View'
    });
    viewToggleBtn.addEventListener('click', async () => {
      cfg.viewMode = cfg.viewMode === 'grid' ? 'list' : 'grid';
      await this.plugin.saveSettings();
      this.render();
    });

    if (cfg.showCsvTools !== false) {
      const importCsvBtn = controls.createEl('button', {
        cls: 'cd-btn',
        text: 'Import CSV'
      });
      importCsvBtn.addEventListener('click', () => {
        new CsvImportModal(this.app, this.plugin, activeDeck, () => this.render()).open();
      });

      const csvBtn = controls.createEl('button', {
        cls: 'cd-btn',
        text: 'Export CSV'
      });
      csvBtn.addEventListener('click', () => this.exportDeckCsv(activeDeck, visibleItems));
    }

    if (cfg.showCatalogReportButton !== false) {
      const reportBtn = controls.createEl('button', {
        cls: 'cd-btn',
        text: 'Catalog Report'
      });
      reportBtn.addEventListener('click', () => this.generateCatalogReport(activeDeck, visibleItems));
    }

    const bodyEl = container.createDiv({ cls: 'cd-body' });
    this.renderBody(bodyEl, activeDeck);
  }

  renderStatPill(parent, label, value, extraClass = '') {
    const wrap = parent.createDiv({ cls: 'cd-stat-pill' });
    wrap.createSpan({ cls: 'cd-stat-label', text: label + ':' });
    wrap.createSpan({ cls: 'cd-stat-value ' + extraClass, text: value });
  }

  renderBody(bodyEl, deck) {
    bodyEl.empty();
    const allItems = this.getDeckItems(deck);
    const items = this.filterAndSortItems(allItems, deck);

    const mainPane = bodyEl.createDiv({ cls: 'cd-main-pane' });

    if (items.length === 0) {
      const empty = mainPane.createDiv({ cls: 'cd-empty' });
      empty.createEl('h3', { text: allItems.length === 0 ? `${deck.name} is empty` : 'No matching items' });
      empty.createEl('p', { text: `Notes folder: ${deck.folder}` });
      if (allItems.length === 0) {
        const addBtn = empty.createEl('button', {
          cls: 'cd-btn cd-btn-primary',
          text: '+ Add First Item'
        });
        addBtn.addEventListener('click', () => {
          new AddItemModal(this.app, this.plugin, deck, (newPath) => {
            this.selectedPath = newPath;
            this.activePhotoIndex = 0;
            this.confirmRemovePhoto = false;
            this.render();
          }).open();
        });
      } else {
        const resetBtn = empty.createEl('button', {
          cls: 'cd-btn',
          text: '↺ Reset Filters'
        });
        resetBtn.addEventListener('click', () => {
          this.resetFilters();
          this.render();
        });
      }
    } else if (this.plugin.settings.viewMode === 'list') {
      this.renderTable(mainPane, items, deck);
    } else {
      this.renderGrid(mainPane, items, deck);
    }

    const selectedItem = allItems.find((i) => i.file.path === this.selectedPath);
    if (selectedItem) {
      this.renderDetailDrawer(bodyEl, selectedItem, deck);
    }
  }

  renderGrid(parent, items, deck) {
    const grid = parent.createDiv({ cls: 'cd-grid' });
    const cardFields = deck.fields.filter((f) => f.showOnCard).slice(0, 3);
    const showValuation = Boolean(this.plugin.settings.enableValuation);
    const grailsOn = this.plugin.settings.enableGrails !== false;

    for (const item of items) {
      const card = grid.createDiv({
        cls: 'cd-card' + (this.selectedPath === item.file.path ? ' is-selected' : '')
      });

      const media = card.createDiv({ cls: 'cd-card-media' });
      const primaryUrl = item.photos.length > 0 ? this.resolvePhotoUrl(item.photos[0], item.file.path) : null;
      if (primaryUrl) {
        media.createEl('img', { attr: { src: primaryUrl, alt: item.title, loading: 'lazy' } });
      } else {
        const initials = item.title.slice(0, 3);
        media.createDiv({ cls: 'cd-card-placeholder', text: initials });
      }

      media.createSpan({ cls: 'cd-card-badge', text: item.status });
      if (grailsOn && item.favorite) {
        media.createSpan({ cls: 'cd-card-grail', text: '★ Grail' });
      }
      if (item.photos.length > 1) {
        media.createSpan({ cls: 'cd-card-photo-count', text: `${item.photos.length} photos` });
      }

      const content = card.createDiv({ cls: 'cd-card-content' });
      content.createDiv({ cls: 'cd-card-title', text: item.title });

      if (cardFields.length > 0) {
        const specs = content.createDiv({ cls: 'cd-card-specs' });
        for (const f of cardFields) {
          const rawVal = item.fm[f.key];
          if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
            const displayVal = f.type === 'checkbox'
              ? (rawVal ? f.label : '')
              : stripWikiLink(rawVal);
            if (displayVal) {
              specs.createSpan({ cls: 'cd-spec-chip', text: displayVal });
            }
          }
        }
      }

      if (showValuation && (item.purchasePrice > 0 || item.estimatedValue > 0)) {
        const footer = content.createDiv({ cls: 'cd-card-footer' });
        footer.createSpan({
          text: item.purchasePrice > 0 ? `Paid: ${this.formatCurrency(item.purchasePrice)}` : ''
        });
        footer.createSpan({
          text: item.estimatedValue > 0 ? `Val: ${this.formatCurrency(item.estimatedValue)}` : ''
        });
      }

      card.addEventListener('click', () => {
        this.selectedPath = item.file.path;
        this.activePhotoIndex = 0;
        this.confirmRemovePhoto = false;
        this.render();
      });
    }
  }

  renderTable(parent, items, deck) {
    const wrap = parent.createDiv({ cls: 'cd-table-wrap' });
    const table = wrap.createEl('table', { cls: 'cd-table' });
    const thead = table.createEl('thead');
    const headRow = thead.createEl('tr');
    const showValuation = Boolean(this.plugin.settings.enableValuation);
    const grailsOn = this.plugin.settings.enableGrails !== false;

    const cols = deck.fields.slice(0, 4);
    headRow.createEl('th', { text: 'Item' });
    headRow.createEl('th', { text: 'Status' });
    for (const c of cols) {
      headRow.createEl('th', { text: c.label });
    }
    if (showValuation) {
      headRow.createEl('th', { text: 'Paid' });
      headRow.createEl('th', { text: 'Value' });
    }

    const tbody = table.createEl('tbody');
    for (const item of items) {
      const tr = tbody.createEl('tr', {
        cls: this.selectedPath === item.file.path ? 'is-selected' : ''
      });
      tr.createEl('td', { text: (grailsOn && item.favorite ? '★ ' : '') + item.title });
      tr.createEl('td', { text: item.status });
      for (const c of cols) {
        const val = stripWikiLink(item.fm[c.key]);
        tr.createEl('td', { text: val });
      }
      if (showValuation) {
        tr.createEl('td', { text: item.purchasePrice > 0 ? this.formatCurrency(item.purchasePrice) : '-' });
        tr.createEl('td', { text: item.estimatedValue > 0 ? this.formatCurrency(item.estimatedValue) : '-' });
      }

      tr.addEventListener('click', () => {
        this.selectedPath = item.file.path;
        this.activePhotoIndex = 0;
        this.confirmRemovePhoto = false;
        this.render();
      });
    }
  }

  buildLookupQuery(item) {
    const parts = [];
    if (item.fm.brand) parts.push(String(item.fm.brand));
    if (item.fm.model) parts.push(String(item.fm.model));
    if (parts.length === 0) parts.push(item.title);
    if (item.fm.serial_number) parts.push(String(item.fm.serial_number));
    return parts.join(' ').trim();
  }

  async renderDetailDrawer(bodyEl, item, deck) {
    const drawer = bodyEl.createDiv({ cls: 'cd-drawer' });
    const cfg = this.plugin.settings;
    const showValuation = Boolean(cfg.enableValuation);

    // Top actions
    const topBar = drawer.createDiv({ cls: 'cd-drawer-top' });
    const leftBtns = topBar.createDiv({ cls: 'cd-drawer-top-left' });

    const openNoteBtn = leftBtns.createEl('button', {
      cls: 'cd-btn',
      text: 'Open Note'
    });
    openNoteBtn.addEventListener('click', () => {
      this.app.workspace.getLeaf(false).openFile(item.file);
    });

    if (cfg.enableGrails !== false) {
      const grailBtn = leftBtns.createEl('button', {
        cls: 'cd-btn cd-btn-grail' + (item.favorite ? ' is-active' : ''),
        text: item.favorite ? '★ Grail' : '☆ Grail'
      });
      grailBtn.addEventListener('click', async () => {
        const nextVal = !item.favorite;
        await this.app.fileManager.processFrontMatter(item.file, (fm) => {
          fm.favorite = nextVal;
        });
        new Notice(nextVal ? 'Marked as Grail' : 'Removed Grail mark');
        setTimeout(() => this.render(), 100);
      });
    }

    if (cfg.showLabelButton !== false) {
      const labelBtn = leftBtns.createEl('button', {
        cls: 'cd-btn',
        text: 'Label'
      });
      labelBtn.addEventListener('click', () => {
        new ArchiveLabelModal(this.app, deck, item).open();
      });
    }

    const closeBtn = topBar.createEl('button', {
      cls: 'cd-btn',
      text: 'Close'
    });
    closeBtn.addEventListener('click', () => {
      this.selectedPath = null;
      this.confirmRemovePhoto = false;
      this.render();
    });

    // Photo gallery
    const gallery = drawer.createDiv({ cls: 'cd-gallery' });
    const mainPhotoBox = gallery.createDiv({ cls: 'cd-gallery-main' });
    if (this.activePhotoIndex >= item.photos.length) {
      this.activePhotoIndex = 0;
    }
    const activePhotoLink = item.photos[this.activePhotoIndex];
    const activePhotoUrl = activePhotoLink ? this.resolvePhotoUrl(activePhotoLink, item.file.path) : null;

    const openLightbox = () => {
      if (!activePhotoUrl) return;
      new PhotoLightboxModal(
        this.app,
        item,
        item.photos,
        this.activePhotoIndex,
        (link, src) => this.resolvePhotoUrl(link, src),
        async (idx) => this.setItemCoverPhoto(item, idx)
      ).open();
    };

    if (activePhotoUrl) {
      mainPhotoBox.addClass('has-photo');
      mainPhotoBox.createEl('img', {
        attr: { src: activePhotoUrl, alt: item.title, title: 'Click to enlarge' }
      });
      mainPhotoBox.addEventListener('click', openLightbox);
    } else {
      mainPhotoBox.createDiv({ cls: 'cd-card-placeholder', text: 'No Photo' });
    }

    if (activePhotoUrl) {
      const galleryActions = gallery.createDiv({ cls: 'cd-gallery-actions' });
      if (this.activePhotoIndex === 0) {
        galleryActions.createSpan({ cls: 'cd-cover-status', text: '★ Cover image' });
      } else {
        const setCoverBtn = galleryActions.createEl('button', {
          cls: 'cd-btn',
          text: '★ Set as cover'
        });
        setCoverBtn.addEventListener('click', () => this.setItemCoverPhoto(item, this.activePhotoIndex));
      }

      const rightBtns = galleryActions.createDiv({ cls: 'cd-gallery-btn-group' });
      const enlargeBtn = rightBtns.createEl('button', {
        cls: 'cd-btn',
        text: 'Enlarge'
      });
      enlargeBtn.addEventListener('click', openLightbox);

      const removeBtn = rightBtns.createEl('button', {
        cls: 'cd-btn cd-btn-danger' + (this.confirmRemovePhoto ? ' is-confirming' : ''),
        text: this.confirmRemovePhoto ? 'Confirm remove' : 'Remove'
      });
      removeBtn.addEventListener('click', async () => {
        if (!this.confirmRemovePhoto) {
          this.confirmRemovePhoto = true;
          this.render();
          return;
        }
        const idxToRemove = this.activePhotoIndex;
        await this.app.fileManager.processFrontMatter(item.file, (fm) => {
          const updated = item.photos.filter((_, i) => i !== idxToRemove);
          fm.photos = updated;
          if (fm.cover !== undefined) {
            if (updated.length > 0) fm.cover = updated[0];
            else delete fm.cover;
          }
        });
        this.activePhotoIndex = 0;
        this.confirmRemovePhoto = false;
        new Notice('Photo unlinked');
        setTimeout(() => this.render(), 120);
      });
    }

    const thumbsRow = gallery.createDiv({ cls: 'cd-gallery-thumbs' });
    item.photos.forEach((pLink, idx) => {
      const thumbUrl = this.resolvePhotoUrl(pLink, item.file.path);
      const thumbWrap = thumbsRow.createDiv({
        cls: 'cd-thumb-wrap' + (idx === this.activePhotoIndex ? ' is-active' : '')
      });
      if (thumbUrl) {
        thumbWrap.createEl('img', { attr: { src: thumbUrl } });
      }
      if (idx === 0) {
        thumbWrap.createDiv({ cls: 'cd-thumb-cover-tag', text: 'Cover' });
      }
      thumbWrap.addEventListener('click', () => {
        this.activePhotoIndex = idx;
        this.confirmRemovePhoto = false;
        this.render();
      });
    });

    const fileInput = thumbsRow.createEl('input', {
      cls: 'cd-hidden-input',
      attr: { type: 'file', accept: 'image/*', multiple: 'multiple' }
    });
    const addPhotoBtn = thumbsRow.createEl('button', {
      cls: 'cd-btn',
      text: '+ Photo'
    });
    addPhotoBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      const addedLinks = [];
      for (const f of files) {
        const savedLink = await this.plugin.saveAttachmentFile(f, item.title, deck);
        if (savedLink) addedLinks.push(savedLink);
      }
      if (addedLinks.length > 0) {
        await this.app.fileManager.processFrontMatter(item.file, (fm) => {
          const existing = this.extractPhotos(fm);
          fm.photos = [...existing, ...addedLinks];
        });
        this.activePhotoIndex = item.photos.length;
        this.confirmRemovePhoto = false;
        new Notice(`Added ${addedLinks.length} compressed photo(s)`);
        setTimeout(() => this.render(), 150);
      }
    });

    // Core Fields: Title & Status
    const titleGroup = drawer.createDiv({ cls: 'cd-field-group' });
    titleGroup.createEl('label', { cls: 'cd-label', text: 'Title' });
    const titleInput = titleGroup.createEl('input', { cls: 'cd-input', attr: { type: 'text' } });
    titleInput.value = item.title;
    titleInput.addEventListener('change', async (e) => {
      const newTitle = e.target.value.trim();
      if (!newTitle || newTitle === item.title) return;
      await this.app.fileManager.processFrontMatter(item.file, (fm) => {
        fm.title = newTitle;
      });
      const safeName = sanitizeFileName(newTitle);
      const newPath = normalizePath(`${item.file.parent.path}/${safeName}.md`);
      if (newPath !== item.file.path && !this.app.vault.getAbstractFileByPath(newPath)) {
        await this.app.fileManager.renameFile(item.file, newPath);
        this.selectedPath = newPath;
      }
      setTimeout(() => this.render(), 120);
    });

    const statusGroup = drawer.createDiv({ cls: 'cd-field-group' });
    statusGroup.createEl('label', { cls: 'cd-label', text: 'Status' });
    const statusSelect = statusGroup.createEl('select', { cls: 'cd-select' });
    const deckStatuses = this.getDeckStatuses(deck);
    const allStatusChoices = deckStatuses.includes(item.status) ? deckStatuses : [item.status, ...deckStatuses];
    for (const st of allStatusChoices) {
      const opt = statusSelect.createEl('option', { value: st, text: st });
      if (item.status === st) opt.selected = true;
    }
    statusSelect.addEventListener('change', async (e) => {
      await this.app.fileManager.processFrontMatter(item.file, (fm) => {
        fm.status = e.target.value;
      });
      setTimeout(() => this.render(), 120);
    });

    // Optional Valuation row
    if (showValuation) {
      const valRow = drawer.createDiv({ cls: 'cd-field-row-2' });
      const paidGroup = valRow.createDiv({ cls: 'cd-field-group' });
      paidGroup.createEl('label', {
        cls: 'cd-label',
        text: `Purchase Price (${cfg.currencySymbol})`
      });
      const paidInput = paidGroup.createEl('input', { cls: 'cd-input', attr: { type: 'number', step: 'any' } });
      paidInput.value = item.purchasePrice || '';
      paidInput.addEventListener('change', async (e) => {
        const val = e.target.value === '' ? 0 : Number(e.target.value);
        await this.app.fileManager.processFrontMatter(item.file, (fm) => {
          fm.purchase_price = val;
        });
        setTimeout(() => this.render(), 120);
      });

      const estGroup = valRow.createDiv({ cls: 'cd-field-group' });
      estGroup.createEl('label', {
        cls: 'cd-label',
        text: `Est. Value (${cfg.currencySymbol})`
      });
      const estInput = estGroup.createEl('input', { cls: 'cd-input', attr: { type: 'number', step: 'any' } });
      estInput.value = item.estimatedValue || '';
      estInput.addEventListener('change', async (e) => {
        const val = e.target.value === '' ? 0 : Number(e.target.value);
        await this.app.fileManager.processFrontMatter(item.file, (fm) => {
          fm.estimated_value = val;
        });
        setTimeout(() => this.render(), 120);
      });
    }

    // Custom Schema Fields
    drawer.createDiv({ cls: 'cd-section-title', text: `${deck.name} Specs` });
    for (const field of deck.fields) {
      const fg = drawer.createDiv({ cls: 'cd-field-group' });
      fg.createEl('label', { cls: 'cd-label', text: field.label });
      const currentVal = item.fm[field.key];

      if (field.type === 'deck_link') {
        const targetDeck = cfg.decks.find((d) => d.id === field.targetDeckId);
        const linkRow = fg.createDiv({ cls: 'cd-link-field-row' });
        const sel = linkRow.createEl('select', { cls: 'cd-select' });
        sel.createEl('option', { value: '', text: targetDeck ? `-- Select from ${targetDeck.name} --` : '-- Target deck missing --' });

        const cleanCurrent = stripWikiLink(currentVal);
        const targetItems = targetDeck ? this.getDeckItems(targetDeck) : [];
        let matched = false;
        for (const ti of targetItems) {
          const optEl = sel.createEl('option', { value: ti.title, text: ti.title });
          if (cleanCurrent.toLowerCase() === ti.title.toLowerCase() || cleanCurrent.toLowerCase() === ti.file.basename.toLowerCase()) {
            optEl.selected = true;
            matched = true;
          }
        }
        if (cleanCurrent && !matched) {
          const fallbackOpt = sel.createEl('option', { value: cleanCurrent, text: `${cleanCurrent} (unmatched)` });
          fallbackOpt.selected = true;
        }

        sel.addEventListener('change', async (e) => {
          const chosen = e.target.value;
          await this.app.fileManager.processFrontMatter(item.file, (fm) => {
            fm[field.key] = chosen ? `[[${chosen}]]` : '';
          });
          setTimeout(() => this.render(), 120);
        });

        if (targetDeck && cleanCurrent) {
          const jumpBtn = linkRow.createEl('button', {
            cls: 'cd-btn',
            text: 'Jump ↗',
            attr: { title: `Open in ${targetDeck.name}` }
          });
          jumpBtn.addEventListener('click', () => this.jumpToDeckItem(targetDeck.id, cleanCurrent));
        }
      } else if (field.type === 'select') {
        const sel = fg.createEl('select', { cls: 'cd-select' });
        sel.createEl('option', { value: '', text: '-- Select --' });
        const opts = Array.isArray(field.options) ? field.options : [];
        for (const o of opts) {
          const optEl = sel.createEl('option', { value: o, text: o });
          if (String(currentVal || '') === o) optEl.selected = true;
        }
        sel.addEventListener('change', async (e) => {
          await this.app.fileManager.processFrontMatter(item.file, (fm) => {
            fm[field.key] = e.target.value;
          });
          setTimeout(() => this.render(), 120);
        });
      } else if (field.type === 'checkbox') {
        const cb = fg.createEl('input', { attr: { type: 'checkbox' } });
        cb.checked = Boolean(currentVal);
        cb.addEventListener('change', async (e) => {
          await this.app.fileManager.processFrontMatter(item.file, (fm) => {
            fm[field.key] = e.target.checked;
          });
          setTimeout(() => this.render(), 120);
        });
      } else {
        const inputType = field.type === 'number' || field.type === 'currency'
          ? 'number'
          : field.type === 'date'
          ? 'date'
          : 'text';
        const inp = fg.createEl('input', { cls: 'cd-input', attr: { type: inputType, step: 'any' } });
        inp.value = currentVal !== undefined && currentVal !== null ? String(currentVal) : '';
        inp.addEventListener('change', async (e) => {
          const raw = e.target.value;
          const parsed = (inputType === 'number' && raw !== '') ? Number(raw) : raw;
          await this.app.fileManager.processFrontMatter(item.file, (fm) => {
            fm[field.key] = parsed;
          });
          setTimeout(() => this.render(), 120);
        });
      }
    }

    // Cross-collection Backlinks
    const backlinks = this.findBacklinksForItem(deck, item);
    if (backlinks.length > 0) {
      drawer.createDiv({ cls: 'cd-section-title', text: 'Linked From Other Collections' });
      const blWrap = drawer.createDiv({ cls: 'cd-backlinks-list' });
      for (const bl of backlinks) {
        const blBtn = blWrap.createEl('button', {
          cls: 'cd-btn',
          text: `${bl.item.title} (${bl.deck.name}) ↗`
        });
        blBtn.addEventListener('click', () => this.jumpToDeckItem(bl.deck.id, bl.item.file.path));
      }
    }

    // Optional: Reference & Serial Lookup Tools
    const refUrlOn = cfg.showReferenceUrlField !== false;
    const dbLookupOn = cfg.showDatabaseLookupBtn !== false;
    const marketCompsOn = cfg.showMarketCompsBtn !== false;
    const anyRefItem = refUrlOn || dbLookupOn || marketCompsOn;

    if (cfg.showReferenceSection !== false && anyRefItem) {
      drawer.createDiv({ cls: 'cd-section-title', text: 'Reference & Serial Lookup' });
      if (refUrlOn) {
        const refGroup = drawer.createDiv({ cls: 'cd-field-group' });
        refGroup.createEl('label', { cls: 'cd-label', text: 'Reference / Database URL' });
        const refInput = refGroup.createEl('input', {
          cls: 'cd-input',
          attr: { type: 'url', placeholder: 'https://typewriterdatabase.com/...' }
        });
        refInput.value = item.referenceUrl;
        refInput.addEventListener('change', async (e) => {
          await this.app.fileManager.processFrontMatter(item.file, (fm) => {
            fm.reference_url = e.target.value.trim();
          });
          setTimeout(() => this.render(), 100);
        });
      }

      const hasOpenRef = refUrlOn && item.referenceUrl && /^https?:\/\//i.test(item.referenceUrl);
      if (hasOpenRef || dbLookupOn || marketCompsOn) {
        const lookupBar = drawer.createDiv({ cls: 'cd-lookup-bar' });
        if (hasOpenRef) {
          const openRefBtn = lookupBar.createEl('button', {
            cls: 'cd-btn cd-btn-primary',
            text: 'Open Reference ↗'
          });
          openRefBtn.addEventListener('click', () => window.open(item.referenceUrl, '_blank'));
        }

        const queryStr = encodeURIComponent(this.buildLookupQuery(item));
        if (dbLookupOn) {
          const template = (deck.lookupUrlTemplate && deck.lookupUrlTemplate.includes('{query}'))
            ? deck.lookupUrlTemplate
            : 'https://www.google.com/search?q={query}';
          const lookupBtn = lookupBar.createEl('button', {
            cls: 'cd-btn',
            text: 'Database Lookup ↗'
          });
          lookupBtn.addEventListener('click', () => {
            window.open(template.replace('{query}', queryStr), '_blank');
          });
        }

        if (marketCompsOn) {
          const soldBtn = lookupBar.createEl('button', {
            cls: 'cd-btn',
            text: 'Market Comps ↗'
          });
          soldBtn.addEventListener('click', () => {
            window.open(`https://www.ebay.com/sch/i.html?_nkw=${queryStr}&LH_Sold=1&LH_Complete=1`, '_blank');
          });
        }
      }
    }

    // Optional: Interactive Restoration & Parts Checklist + Provenance Callout
    const checklistOn = cfg.showChecklistSection !== false;
    const provenanceOn = cfg.showProvenanceButton !== false;
    if (checklistOn || provenanceOn) {
      drawer.createDiv({ cls: 'cd-section-title', text: 'Restoration & Parts Checklist' });

      if (checklistOn) {
        const tasks = await this.readChecklistTasks(item.file);
        const checkListEl = drawer.createDiv({ cls: 'cd-checklist' });
        tasks.forEach((task) => {
          const row = checkListEl.createDiv({
            cls: 'cd-check-item' + (task.done ? ' is-done' : '')
          });
          const cb = row.createEl('input', { attr: { type: 'checkbox' } });
          cb.checked = task.done;
          row.createSpan({ text: task.text });
          row.addEventListener('click', async () => {
            await this.toggleChecklistTask(item.file, task.lineIndex);
            this.render();
          });
        });

        const taskRow = drawer.createDiv({ cls: 'cd-log-row' });
        const taskInput = taskRow.createEl('input', {
          cls: 'cd-input',
          attr: { type: 'text', placeholder: 'e.g. Replace light seals / Polish nib...' }
        });
        const addTaskBtn = taskRow.createEl('button', {
          cls: 'cd-btn',
          text: '+ Task'
        });
        addTaskBtn.addEventListener('click', async () => {
          const txt = taskInput.value.trim();
          if (!txt) return;
          await this.appendChecklistTask(item.file, txt);
          taskInput.value = '';
          new Notice('Added checklist task');
          this.render();
        });
      }

      if (provenanceOn) {
        const provBtn = drawer.createEl('button', {
          cls: 'cd-btn',
          text: '+ Insert Provenance Callout in Note'
        });
        provBtn.addEventListener('click', async () => {
          const added = await this.ensureProvenanceCallout(item.file);
          new Notice(added ? 'Added collapsible Provenance callout' : 'Provenance callout already exists in note');
        });
      }
    }

    // Optional: Collector & Maintenance Log
    if (cfg.showMaintenanceLog !== false) {
      drawer.createDiv({ cls: 'cd-section-title', text: 'Collector & Maintenance Log' });
      const logForm = drawer.createDiv({ cls: 'cd-log-form' });
      const logRow = logForm.createDiv({ cls: 'cd-log-row' });

      const eventTypeSel = logRow.createEl('select', { cls: 'cd-select' });
      for (const ev of ['Service / Repair', 'Cleaned', 'Appraised / Graded', 'Tested / Used', 'Inked / Loaded', 'Note']) {
        eventTypeSel.createEl('option', { value: ev, text: ev });
      }

      const logNoteInput = logRow.createEl('input', {
        cls: 'cd-input',
        attr: { type: 'text', placeholder: 'e.g. Installed new ribbon...' }
      });

      const addLogBtn = logForm.createEl('button', {
        cls: 'cd-btn cd-btn-primary',
        text: '+ Log Event'
      });

      const logList = drawer.createDiv({ cls: 'cd-log-list' });
      const existingLogs = await this.readCollectorLogs(item.file);
      for (const line of existingLogs) {
        logList.createDiv({ cls: 'cd-log-item', text: line });
      }

      addLogBtn.addEventListener('click', async () => {
        const note = logNoteInput.value.trim();
        if (!note) return;
        const entry = `- **${todayISO()}** [${eventTypeSel.value}]: ${note}`;
        await this.appendCollectorLog(item.file, entry);
        if (cfg.mirrorToDailyNote) {
          await this.plugin.mirrorLogToDailyNote(deck.name, item.title, eventTypeSel.value, note);
        }
        logNoteInput.value = '';
        new Notice('Event logged');
        this.render();
      });
    }
  }

  async readChecklistTasks(file) {
    const text = await this.app.vault.read(file);
    const lines = text.split(/\r?\n/);
    const tasks = [];
    lines.forEach((line, idx) => {
      const m = line.match(/^(?:>\s*)?-\s+\[([ xX])\]\s+(.*)$/);
      if (m) {
        tasks.push({
          lineIndex: idx,
          done: m[1].toLowerCase() === 'x',
          text: m[2].trim()
        });
      }
    });
    return tasks;
  }

  async toggleChecklistTask(file, lineIndex) {
    const text = await this.app.vault.read(file);
    const lines = text.split(/\r?\n/);
    const target = lines[lineIndex];
    if (!target) return;
    if (/\[ \]/.test(target)) {
      lines[lineIndex] = target.replace('[ ]', '[x]');
    } else if (/\[[xX]\]/.test(target)) {
      lines[lineIndex] = target.replace(/\[[xX]\]/, '[ ]');
    }
    await this.app.vault.modify(file, lines.join('\n'));
  }

  async appendChecklistTask(file, taskText) {
    const text = await this.app.vault.read(file);
    const lines = text.split(/\r?\n/);
    const calloutIdx = lines.findIndex((l) => /^>\s*\[!todo\]-\s*Restoration/i.test(l.trim()));
    if (calloutIdx !== -1) {
      let insertAt = calloutIdx + 1;
      while (insertAt < lines.length && lines[insertAt].trim().startsWith('>')) {
        insertAt++;
      }
      lines.splice(insertAt, 0, `> - [ ] ${taskText}`);
      await this.app.vault.modify(file, lines.join('\n'));
      return;
    }

    const logIdx = lines.findIndex((l) => /^##\s+Collector Log/i.test(l.trim()));
    const block = [
      '> [!todo]- Restoration & Parts Checklist',
      `> - [ ] ${taskText}`,
      ''
    ];
    if (logIdx !== -1) {
      lines.splice(logIdx, 0, ...block);
      await this.app.vault.modify(file, lines.join('\n'));
    } else {
      const sep = text.endsWith('\n') ? '' : '\n';
      await this.app.vault.modify(file, `${text}${sep}\n${block.join('\n')}`);
    }
  }

  async ensureProvenanceCallout(file) {
    const text = await this.app.vault.read(file);
    if (/\[!info\]-\s*Provenance/i.test(text)) {
      return false;
    }
    const lines = text.split(/\r?\n/);
    const logIdx = lines.findIndex((l) => /^##\s+Collector Log/i.test(l.trim()));
    const block = [
      '> [!info]- Provenance & History',
      '> - **Previous Owner / Origin:** ',
      '> - **Date / Serial Verification:** ',
      '> - **Included Accessories / Box:** ',
      ''
    ];
    if (logIdx !== -1) {
      lines.splice(logIdx, 0, ...block);
      await this.app.vault.modify(file, lines.join('\n'));
    } else {
      const sep = text.endsWith('\n') ? '' : '\n';
      await this.app.vault.modify(file, `${text}${sep}\n${block.join('\n')}`);
    }
    return true;
  }

  async readCollectorLogs(file) {
    const text = await this.app.vault.read(file);
    const lines = text.split(/\r?\n/);
    const idx = lines.findIndex((l) => /^##\s+Collector Log/i.test(l.trim()));
    if (idx === -1) return [];
    const logs = [];
    for (let i = idx + 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith('## ')) break;
      if (line.startsWith('- ')) logs.push(line.slice(2));
    }
    return logs;
  }

  async appendCollectorLog(file, entryLine) {
    const text = await this.app.vault.read(file);
    const lines = text.split(/\r?\n/);
    const idx = lines.findIndex((l) => /^##\s+Collector Log/i.test(l.trim()));
    if (idx === -1) {
      const separator = text.endsWith('\n') ? '' : '\n';
      const updated = `${text}${separator}\n## Collector Log\n${entryLine}\n`;
      await this.app.vault.modify(file, updated);
    } else {
      lines.splice(idx + 1, 0, entryLine);
      await this.app.vault.modify(file, lines.join('\n'));
    }
  }
}

class AddItemModal extends Modal {
  constructor(app, plugin, deck, onCreated) {
    super(app);
    this.plugin = plugin;
    this.deck = deck;
    this.onCreated = onCreated;
    this.title = '';
    const statuses = (Array.isArray(deck.statuses) && deck.statuses.length > 0) ? deck.statuses : DEFAULT_STATUSES;
    this.status = statuses[0];
    this.favorite = false;
    this.referenceUrl = '';
    this.purchasePrice = '';
    this.estimatedValue = '';
    this.fieldValues = {};
    this.notes = '';
    this.selectedFiles = [];
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: `Add to ${this.deck.name}` });

    const cfg = this.plugin.settings;
    const showValuation = Boolean(cfg.enableValuation);
    const targetPhotoFolder = this.plugin.getDeckAttachmentsFolder(this.deck);
    const statuses = (Array.isArray(this.deck.statuses) && this.deck.statuses.length > 0) ? this.deck.statuses : DEFAULT_STATUSES;

    new Setting(contentEl)
      .setName('Item Name / Title')
      .addText((t) => {
        t.setPlaceholder('e.g. Olympia SM9 (1968)');
        t.onChange((v) => {
          this.title = v;
          this.updatePreview();
        });
      });

    new Setting(contentEl)
      .setName('Status')
      .addDropdown((d) => {
        for (const st of statuses) d.addOption(st, st);
        d.setValue(this.status);
        d.onChange((v) => {
          this.status = v;
          this.updatePreview();
        });
      });

    if (cfg.enableGrails !== false) {
      new Setting(contentEl)
        .setName('Mark as Grail / Favorite')
        .addToggle((tg) => {
          tg.onChange((v) => {
            this.favorite = v;
            this.updatePreview();
          });
        });
    }

    if (showValuation) {
      new Setting(contentEl)
        .setName(`Purchase Price (${cfg.currencySymbol})`)
        .addText((t) => {
          t.inputEl.type = 'number';
          t.onChange((v) => {
            this.purchasePrice = v;
            this.updatePreview();
          });
        });

      new Setting(contentEl)
        .setName(`Estimated Value (${cfg.currencySymbol})`)
        .addText((t) => {
          t.inputEl.type = 'number';
          t.onChange((v) => {
            this.estimatedValue = v;
            this.updatePreview();
          });
        });
    }

    for (const field of this.deck.fields) {
      const s = new Setting(contentEl).setName(field.label);
      if (field.type === 'deck_link') {
        const targetDeck = cfg.decks.find((d) => d.id === field.targetDeckId);
        const targetFiles = targetDeck ? this.plugin.getMarkdownFilesInFolder(targetDeck.folder) : [];
        s.addDropdown((d) => {
          d.addOption('', targetDeck ? `-- Select from ${targetDeck.name} --` : '-- Select --');
          for (const tf of targetFiles) {
            const fm = this.app.metadataCache.getFileCache(tf)?.frontmatter;
            if (fm && fm.typ === 'collectdeck-report') continue;
            const label = (fm && fm.title) ? fm.title : tf.basename;
            d.addOption(`[[${label}]]`, label);
          }
          d.onChange((v) => {
            this.fieldValues[field.key] = v;
            this.updatePreview();
          });
        });
      } else if (field.type === 'select') {
        s.addDropdown((d) => {
          d.addOption('', '-- Select --');
          for (const opt of field.options || []) d.addOption(opt, opt);
          d.onChange((v) => {
            this.fieldValues[field.key] = v;
            this.updatePreview();
          });
        });
      } else if (field.type === 'checkbox') {
        s.addToggle((tg) => {
          tg.onChange((v) => {
            this.fieldValues[field.key] = v;
            this.updatePreview();
          });
        });
      } else {
        s.addText((t) => {
          if (field.type === 'number' || field.type === 'currency') t.inputEl.type = 'number';
          if (field.type === 'date') t.inputEl.type = 'date';
          t.onChange((v) => {
            this.fieldValues[field.key] = v;
            this.updatePreview();
          });
        });
      }
    }

    if (cfg.showReferenceSection !== false && cfg.showReferenceUrlField !== false) {
      new Setting(contentEl)
        .setName('Reference URL (optional)')
        .addText((t) => {
          t.setPlaceholder('https://...');
          t.onChange((v) => {
            this.referenceUrl = v;
            this.updatePreview();
          });
        });
    }

    const photoSetting = new Setting(contentEl)
      .setName('Photos')
      .setDesc(`First image becomes cover. Auto-compressed to <= ${cfg.maxImageKb || 50} KB in: ${targetPhotoFolder}`);
    const fileInput = photoSetting.controlEl.createEl('input', {
      attr: { type: 'file', accept: 'image/*', multiple: 'multiple' }
    });
    fileInput.addEventListener('change', (e) => {
      this.selectedFiles = Array.from(e.target.files || []);
      this.updatePreview();
    });

    new Setting(contentEl)
      .setName('Initial Notes')
      .addTextArea((ta) => {
        ta.setPlaceholder('Provenance, quirks, condition details...');
        ta.onChange((v) => {
          this.notes = v;
          this.updatePreview();
        });
      });

    const previewDetails = contentEl.createEl('details');
    previewDetails.createEl('summary', { text: 'Preview YAML & Markdown' });
    this.previewEl = previewDetails.createDiv({ cls: 'cd-preview-box' });
    this.updatePreview();

    new Setting(contentEl).addButton((btn) => {
      btn.setButtonText('Create Item')
        .setCta()
        .onClick(() => this.createNote());
    });
  }

  buildMarkdownContent(photoLinks) {
    const cleanTitle = this.title.trim() || 'Untitled Item';
    const cfg = this.plugin.settings;
    const showValuation = Boolean(cfg.enableValuation);
    const lines = [
      '---',
      `typ: collectdeck`,
      `deck: "${this.deck.name.replace(/"/g, '\\"')}"`,
      `title: "${cleanTitle.replace(/"/g, '\\"')}"`,
      `status: "${this.status}"`
    ];

    if (cfg.enableGrails !== false) {
      lines.push(`favorite: ${Boolean(this.favorite)}`);
    }

    if (this.referenceUrl.trim()) {
      lines.push(`reference_url: "${this.referenceUrl.trim().replace(/"/g, '\\"')}"`);
    }

    if (showValuation) {
      lines.push(`purchase_price: ${this.purchasePrice !== '' ? Number(this.purchasePrice) : 0}`);
      lines.push(`estimated_value: ${this.estimatedValue !== '' ? Number(this.estimatedValue) : 0}`);
    }

    lines.push(`added_date: "${todayISO()}"`);

    if (photoLinks.length > 0) {
      lines.push('photos:');
      for (const pl of photoLinks) {
        lines.push(`  - "${pl}"`);
      }
    } else {
      lines.push('photos: []');
    }

    for (const f of this.deck.fields) {
      const raw = this.fieldValues[f.key];
      if (f.type === 'checkbox') {
        lines.push(`${f.key}: ${Boolean(raw)}`);
      } else if ((f.type === 'number' || f.type === 'currency') && raw !== undefined && raw !== '') {
        lines.push(`${f.key}: ${Number(raw)}`);
      } else {
        const strVal = raw !== undefined && raw !== null ? String(raw).replace(/"/g, '\\"') : '';
        lines.push(`${f.key}: "${strVal}"`);
      }
    }

    lines.push('---', '', `# ${cleanTitle}`, '');
    if (this.notes.trim()) {
      lines.push('## Notes', this.notes.trim(), '');
    }
    if (cfg.showMaintenanceLog !== false) {
      lines.push('## Collector Log', `- **${todayISO()}** [Added]: Added to ${this.deck.name}`, '');
    }
    return lines.join('\n');
  }

  updatePreview() {
    if (!this.previewEl) return;
    const fakeLinks = this.selectedFiles.map((f) => {
      const stem = f.name.replace(/\.[^.]+$/, '');
      return `[[${stem}.jpg]]`;
    });
    this.previewEl.setText(this.buildMarkdownContent(fakeLinks));
  }

  async createNote() {
    const cleanTitle = this.title.trim();
    if (!cleanTitle) {
      new Notice('Please enter an item title.');
      return;
    }

    await this.plugin.ensureFolder(this.deck.folder);
    const savedPhotoLinks = [];
    for (const file of this.selectedFiles) {
      const link = await this.plugin.saveAttachmentFile(file, cleanTitle, this.deck);
      if (link) savedPhotoLinks.push(link);
    }

    const safeName = sanitizeFileName(cleanTitle);
    let targetPath = normalizePath(`${this.deck.folder}/${safeName}.md`);
    let counter = 2;
    while (this.app.vault.getAbstractFileByPath(targetPath)) {
      targetPath = normalizePath(`${this.deck.folder}/${safeName} ${counter}.md`);
      counter++;
    }

    const content = this.buildMarkdownContent(savedPhotoLinks);
    await this.app.vault.create(targetPath, content);
    new Notice(`Created ${cleanTitle}`);
    this.close();
    if (this.onCreated) {
      setTimeout(() => this.onCreated(targetPath), 120);
    }
  }
}

class NewDeckModal extends Modal {
  constructor(app, plugin, onSaved) {
    super(app);
    this.plugin = plugin;
    this.onSaved = onSaved;
    this.deckName = '';
    this.folderPath = '';
    this.attachmentsFolder = '';
    this.presetKey = 'typewriters';
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Create New Collection Deck' });

    let folderTextComponent = null;
    let attachTextComponent = null;
    const baseAttach = normalizePath(this.plugin.settings.attachmentsFolder || '99 Obsidian/_Bilagor/09 Collections');

    new Setting(contentEl)
      .setName('Collection Name')
      .setDesc('e.g. Typewriters, Fountain Pens, Inks, Cameras, Watches')
      .addText((t) => {
        t.onChange((v) => {
          this.deckName = v;
          const clean = sanitizeFileName(v);
          if (!this.folderManuallyEdited && folderTextComponent) {
            const autoFolder = `Collections/${clean}`;
            this.folderPath = autoFolder;
            folderTextComponent.setValue(autoFolder);
          }
          if (attachTextComponent) {
            attachTextComponent.setPlaceholder(`Auto: ${baseAttach}/${clean}`);
          }
        });
      });

    new Setting(contentEl)
      .setName('Notes Folder')
      .setDesc('Markdown notes for this collection live here')
      .addText((t) => {
        folderTextComponent = t;
        t.setPlaceholder('Collections/...');
        t.onChange((v) => {
          this.folderManuallyEdited = true;
          this.folderPath = v;
        });
      });

    new Setting(contentEl)
      .setName('Photos Folder (optional override)')
      .setDesc('Leave blank to automatically use <Base Attachments Folder>/<Collection Name>')
      .addText((t) => {
        attachTextComponent = t;
        t.setPlaceholder(`Auto: ${baseAttach}/<Collection Name>`);
        t.onChange((v) => {
          this.attachmentsFolder = v;
        });
      });

    new Setting(contentEl)
      .setName('Starter Schema Preset')
      .setDesc('Includes tailored fields and statuses (editable anytime via Edit Schema)')
      .addDropdown((d) => {
        for (const [k, p] of Object.entries(DECK_PRESETS)) {
          d.addOption(k, p.label);
        }
        d.setValue(this.presetKey);
        d.onChange((v) => {
          this.presetKey = v;
        });
      });

    new Setting(contentEl).addButton((btn) => {
      btn.setButtonText('Create Deck')
        .setCta()
        .onClick(async () => {
          const name = this.deckName.trim();
          const folder = normalizePath(this.folderPath.trim() || `Collections/${sanitizeFileName(name)}`);
          if (!name) {
            new Notice('Enter a collection name');
            return;
          }
          const preset = DECK_PRESETS[this.presetKey] || DECK_PRESETS.blank;
          const id = `deck-${Date.now()}`;
          const newDeck = {
            id,
            name,
            folder,
            attachmentsFolder: this.attachmentsFolder.trim() ? normalizePath(this.attachmentsFolder.trim()) : '',
            statuses: [...(preset.statuses || DEFAULT_STATUSES)],
            lookupUrlTemplate: preset.lookupUrlTemplate || 'https://www.google.com/search?q={query}',
            fields: JSON.parse(JSON.stringify(preset.fields))
          };
          this.plugin.settings.decks.push(newDeck);
          this.plugin.settings.activeDeckId = id;
          await this.plugin.ensureFolder(folder);
          await this.plugin.saveSettings();
          new Notice(`Created collection: ${name}`);
          this.close();
          if (this.onSaved) this.onSaved();
        });
    });
  }
}

class EditDeckModal extends Modal {
  constructor(app, plugin, deck, onSaved) {
    super(app);
    this.plugin = plugin;
    this.deck = deck;
    this.onSaved = onSaved;
    this.draftName = deck.name;
    this.draftFolder = deck.folder;
    this.draftAttachmentsFolder = deck.attachmentsFolder || '';
    this.draftStatuses = (Array.isArray(deck.statuses) && deck.statuses.length > 0 ? deck.statuses : DEFAULT_STATUSES).join(', ');
    this.draftLookupTemplate = deck.lookupUrlTemplate || 'https://www.google.com/search?q={query}';
    this.draftFields = JSON.parse(JSON.stringify(deck.fields));
  }

  onOpen() {
    this.renderForm();
  }

  renderForm() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: `Edit Schema: ${this.deck.name}` });

    const baseAttach = normalizePath(this.plugin.settings.attachmentsFolder || '99 Obsidian/_Bilagor/09 Collections');

    new Setting(contentEl)
      .setName('Collection Name')
      .addText((t) => {
        t.setValue(this.draftName);
        t.onChange((v) => { this.draftName = v; });
      });

    new Setting(contentEl)
      .setName('Notes Folder')
      .addText((t) => {
        t.setValue(this.draftFolder);
        t.onChange((v) => { this.draftFolder = v; });
      });

    new Setting(contentEl)
      .setName('Photos Folder (optional override)')
      .setDesc('Leave blank to auto-nest under your Base Attachments Folder')
      .addText((t) => {
        t.setPlaceholder(`Auto: ${baseAttach}/${sanitizeFileName(this.draftName)}`);
        t.setValue(this.draftAttachmentsFolder);
        t.onChange((v) => { this.draftAttachmentsFolder = v; });
      });

    new Setting(contentEl)
      .setName('Custom Statuses (comma-separated)')
      .setDesc('Tailor status pills for this collection (e.g. Inked, Flushed, Stored, Wishlist)')
      .addText((t) => {
        t.setValue(this.draftStatuses);
        t.onChange((v) => { this.draftStatuses = v; });
      });

    new Setting(contentEl)
      .setName('Database Lookup URL Template')
      .setDesc('Use {query} where brand/model/title should be inserted')
      .addText((t) => {
        t.setPlaceholder('https://www.google.com/search?q={query}');
        t.setValue(this.draftLookupTemplate);
        t.onChange((v) => { this.draftLookupTemplate = v; });
      });

    contentEl.createEl('h3', { text: 'Custom Fields' });
    const list = contentEl.createDiv({ cls: 'cd-schema-list' });
    const otherDecks = this.plugin.settings.decks.filter((d) => d.id !== this.deck.id);

    this.draftFields.forEach((field, idx) => {
      const row = list.createDiv({ cls: 'cd-schema-row' });

      const labelInp = row.createEl('input', {
        cls: 'cd-input',
        attr: { type: 'text', placeholder: 'Field Label' }
      });
      labelInp.value = field.label;
      labelInp.addEventListener('change', (e) => {
        field.label = e.target.value.trim() || 'Field';
        field.key = slugifyKey(field.label);
      });

      const typeSel = row.createEl('select', { cls: 'cd-select' });
      for (const tp of ['text', 'number', 'currency', 'date', 'select', 'checkbox', 'deck_link']) {
        const opt = typeSel.createEl('option', { value: tp, text: tp === 'deck_link' ? 'Link to Deck' : tp });
        if (field.type === tp) opt.selected = true;
      }
      typeSel.addEventListener('change', (e) => {
        field.type = e.target.value;
        if (field.type === 'deck_link' && !field.targetDeckId && otherDecks.length > 0) {
          field.targetDeckId = otherDecks[0].id;
        }
        this.renderForm();
      });

      if (field.type === 'select') {
        const optsInp = row.createEl('input', {
          cls: 'cd-input',
          attr: { type: 'text', placeholder: 'Opt1, Opt2, Opt3' }
        });
        optsInp.value = Array.isArray(field.options) ? field.options.join(', ') : '';
        optsInp.addEventListener('change', (e) => {
          field.options = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
        });
      } else if (field.type === 'deck_link') {
        const deckSel = row.createEl('select', { cls: 'cd-select' });
        if (otherDecks.length === 0) {
          deckSel.createEl('option', { value: '', text: 'Create another deck first' });
        } else {
          for (const od of otherDecks) {
            const opt = deckSel.createEl('option', { value: od.id, text: `-> ${od.name}` });
            if (field.targetDeckId === od.id) opt.selected = true;
          }
          deckSel.addEventListener('change', (e) => {
            field.targetDeckId = e.target.value;
          });
        }
      } else {
        row.createSpan({ cls: 'cd-stat-label', text: field.key });
      }

      const cardToggle = row.createEl('label', { cls: 'cd-label', text: 'Card ' });
      const cb = cardToggle.createEl('input', { attr: { type: 'checkbox' } });
      cb.checked = Boolean(field.showOnCard);
      cb.addEventListener('change', (e) => {
        field.showOnCard = e.target.checked;
      });

      const rmBtn = row.createEl('button', { cls: 'cd-btn cd-btn-danger', text: 'Remove' });
      rmBtn.addEventListener('click', () => {
        this.draftFields.splice(idx, 1);
        this.renderForm();
      });
    });

    const addFieldBtn = contentEl.createEl('button', {
      cls: 'cd-btn',
      text: '+ Add Custom Field'
    });
    addFieldBtn.addEventListener('click', () => {
      this.draftFields.push({
        key: `field_${this.draftFields.length + 1}`,
        label: 'New Field',
        type: 'text',
        showOnCard: false
      });
      this.renderForm();
    });

    const footerSetting = new Setting(contentEl);
    if (this.plugin.settings.decks.length > 1) {
      footerSetting.addButton((b) => {
        b.setButtonText('Delete Deck')
          .setWarning()
          .onClick(async () => {
            this.plugin.settings.decks = this.plugin.settings.decks.filter((d) => d.id !== this.deck.id);
            this.plugin.settings.activeDeckId = this.plugin.settings.decks[0].id;
            await this.plugin.saveSettings();
            new Notice(`Removed deck ${this.deck.name} (notes kept in vault)`);
            this.close();
            if (this.onSaved) this.onSaved();
          });
      });
    }

    footerSetting.addButton((b) => {
      b.setButtonText('Save Schema')
        .setCta()
        .onClick(async () => {
          this.deck.name = this.draftName.trim() || this.deck.name;
          this.deck.folder = normalizePath(this.draftFolder.trim() || this.deck.folder);
          this.deck.attachmentsFolder = this.draftAttachmentsFolder.trim()
            ? normalizePath(this.draftAttachmentsFolder.trim())
            : '';
          const parsedStatuses = this.draftStatuses.split(',').map((s) => s.trim()).filter(Boolean);
          this.deck.statuses = parsedStatuses.length > 0 ? parsedStatuses : [...DEFAULT_STATUSES];
          this.deck.lookupUrlTemplate = this.draftLookupTemplate.trim() || 'https://www.google.com/search?q={query}';
          this.deck.fields = this.draftFields;
          await this.plugin.ensureFolder(this.deck.folder);
          await this.plugin.saveSettings();
          new Notice('Schema saved');
          this.close();
          if (this.onSaved) this.onSaved();
        });
    });
  }
}

class CollectDeckSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  addToggleSetting(containerEl, name, desc, key, redisplay = false) {
    new Setting(containerEl)
      .setName(name)
      .setDesc(desc)
      .addToggle((tg) => {
        tg.setValue(this.plugin.settings[key] !== false);
        tg.onChange(async (v) => {
          this.plugin.settings[key] = v;
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
          if (redisplay) this.display();
        });
      });
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'CollectDeck Settings' });

    containerEl.createEl('h3', { text: 'Attachments & Photo Compression' });

    new Setting(containerEl)
      .setName('Base attachments folder')
      .setDesc('Root folder for collection photos (e.g. 99 Obsidian/_Bilagor/09 Collections)')
      .addText((t) => {
        t.setPlaceholder('99 Obsidian/_Bilagor/09 Collections');
        t.setValue(this.plugin.settings.attachmentsFolder);
        t.onChange(async (v) => {
          this.plugin.settings.attachmentsFolder = v.trim() || '99 Obsidian/_Bilagor/09 Collections';
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName('Organize photos in subfolders per collection')
      .setDesc('Automatically saves photos into <Base folder>/<Collection Name>')
      .addToggle((tg) => {
        tg.setValue(this.plugin.settings.organizeAttachmentsByDeck !== false);
        tg.onChange(async (v) => {
          this.plugin.settings.organizeAttachmentsByDeck = v;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName('Max photo size (KB)')
      .setDesc('Uploaded images are automatically resized and JPEG-compressed below this limit')
      .addText((t) => {
        t.inputEl.type = 'number';
        t.setValue(String(this.plugin.settings.maxImageKb || 50));
        t.onChange(async (v) => {
          const parsed = Number(v);
          this.plugin.settings.maxImageKb = parsed >= 10 ? parsed : 50;
          await this.plugin.saveSettings();
        });
      });

    containerEl.createEl('h3', { text: 'Detail Panel Visibility' });

    this.addToggleSetting(
      containerEl,
      'Grail / Favorite badge & button',
      'Show ☆/★ Grail button, card star badge, and Grails filter pill',
      'enableGrails'
    );

    this.addToggleSetting(
      containerEl,
      'Archive / Box Label button',
      'Show the Label button in the detail drawer header',
      'showLabelButton'
    );

    this.addToggleSetting(
      containerEl,
      'Reference & Serial Lookup section',
      'Show external reference URL and lookup tools in the detail panel',
      'showReferenceSection',
      true
    );

    if (this.plugin.settings.showReferenceSection !== false) {
      this.addToggleSetting(
        containerEl,
        '  ↳ Reference / Database URL field',
        'Show editable URL input and Open Reference button',
        'showReferenceUrlField'
      );
      this.addToggleSetting(
        containerEl,
        '  ↳ Database Lookup button',
        'Show 1-click search button using each collection\'s lookup template',
        'showDatabaseLookupBtn'
      );
      this.addToggleSetting(
        containerEl,
        '  ↳ Market Comps button',
        'Show 1-click sold listings lookup button',
        'showMarketCompsBtn'
      );
    }

    this.addToggleSetting(
      containerEl,
      'Restoration & Parts Checklist',
      'Show interactive checkboxes and + Task input in the detail panel',
      'showChecklistSection'
    );

    this.addToggleSetting(
      containerEl,
      'Insert Provenance Callout button',
      'Show button to insert a collapsible Provenance & History callout in notes',
      'showProvenanceButton'
    );

    this.addToggleSetting(
      containerEl,
      'Collector & Maintenance Log',
      'Show the event log form and history at the bottom of the detail panel',
      'showMaintenanceLog'
    );

    containerEl.createEl('h3', { text: 'Toolbar, Header & Valuation' });

    new Setting(containerEl)
      .setName('Show summary stats bar')
      .setDesc('Show or hide the top summary strip (Items, Grails, Invested, Est. Value, Net)')
      .addToggle((tg) => {
        tg.setValue(Boolean(this.plugin.settings.showStatsBar));
        tg.onChange(async (v) => {
          this.plugin.settings.showStatsBar = v;
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
        });
      });

    new Setting(containerEl)
      .setName('Track prices & valuation')
      .setDesc('Show Purchase Price, Est. Value, Invested, and Net across cards, tables, forms, and stats')
      .addToggle((tg) => {
        tg.setValue(Boolean(this.plugin.settings.enableValuation));
        tg.onChange(async (v) => {
          this.plugin.settings.enableValuation = v;
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
          this.display();
        });
      });

    if (this.plugin.settings.enableValuation) {
      new Setting(containerEl)
        .setName('Currency symbol')
        .setDesc('Displayed next to purchase prices and estimated values')
        .addText((t) => {
          t.setPlaceholder('kr');
          t.setValue(this.plugin.settings.currencySymbol || 'kr');
          t.onChange(async (v) => {
            this.plugin.settings.currencySymbol = v.trim() || 'kr';
            await this.plugin.saveSettings();
            this.plugin.refreshViews();
          });
        });
    }

    this.addToggleSetting(
      containerEl,
      'Show Insights button',
      'Show the 📊 Insights analytics button in the header',
      'showInsightsButton'
    );

    this.addToggleSetting(
      containerEl,
      'Show Pick Random button',
      'Show the 🎲 Pick Random rotation button in the toolbar',
      'showRandomButton'
    );

    this.addToggleSetting(
      containerEl,
      'Show CSV Import & Export buttons',
      'Show Import CSV and Export CSV in the toolbar',
      'showCsvTools'
    );

    this.addToggleSetting(
      containerEl,
      'Show Catalog Report button',
      'Show the Catalog Report generator button in the toolbar',
      'showCatalogReportButton'
    );

    containerEl.createEl('h3', { text: 'Daily Note Logging' });

    new Setting(containerEl)
      .setName('Mirror logged events to Daily Note')
      .setDesc('Append collector log entries to today\'s daily note if it exists')
      .addToggle((tg) => {
        tg.setValue(Boolean(this.plugin.settings.mirrorToDailyNote));
        tg.onChange(async (v) => {
          this.plugin.settings.mirrorToDailyNote = v;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName('Daily notes folder')
      .addText((t) => {
        t.setPlaceholder('20 Dagbok & Logg');
        t.setValue(this.plugin.settings.dailyNotesFolder || '20 Dagbok & Logg');
        t.onChange(async (v) => {
          this.plugin.settings.dailyNotesFolder = v.trim() || '20 Dagbok & Logg';
          await this.plugin.saveSettings();
        });
      });

    containerEl.createEl('h3', { text: 'Configured Collections' });
    for (const deck of this.plugin.settings.decks) {
      new Setting(containerEl)
        .setName(deck.name)
        .setDesc(`Notes: ${deck.folder} | Photos: ${this.plugin.getDeckAttachmentsFolder(deck)}`);
    }
  }
}

class CollectDeckPlugin extends Plugin {
  async onload() {
    await this.loadSettings();

    this.addSettingTab(new CollectDeckSettingTab(this.app, this));
    this.registerView(VIEW_TYPE_COLLECTDECK, (leaf) => new CollectDeckView(leaf, this));

    this.addRibbonIcon('layers', 'Open CollectDeck', () => {
      this.activateView();
    });

    this.addCommand({
      id: 'open-collectdeck',
      name: 'Open CollectDeck',
      callback: () => this.activateView()
    });

    this.addCommand({
      id: 'add-collectdeck-item',
      name: 'Add item to active collection',
      callback: () => {
        const deck = this.settings.decks.find((d) => d.id === this.settings.activeDeckId) || this.settings.decks[0];
        if (!deck) {
          new Notice('Create a collection deck first.');
          return;
        }
        new AddItemModal(this.app, this, deck, () => this.refreshViews()).open();
      }
    });

    this.registerEvent(
      this.app.metadataCache.on('changed', (file) => {
        const isTracked = this.settings.decks.some((d) => file.path.startsWith(normalizePath(d.folder) + '/'));
        if (isTracked) this.refreshViews();
      })
    );
  }

  getMarkdownFilesInFolder(folderPath) {
    const clean = normalizePath(folderPath || '');
    if (!clean) return [];
    const abstract = this.app.vault.getAbstractFileByPath(clean);
    if (!(abstract instanceof TFolder)) return [];
    const results = [];
    Vault.recurseChildren(abstract, (child) => {
      if (child instanceof TFile && child.extension === 'md') {
        results.push(child);
      }
    });
    return results;
  }

  refreshViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_COLLECTDECK)) {
      if (leaf.view instanceof CollectDeckView) {
        leaf.view.render();
      }
    }
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_COLLECTDECK)[0];
    if (!leaf) {
      leaf = workspace.getLeaf('tab');
      await leaf.setViewState({ type: VIEW_TYPE_COLLECTDECK, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  getDeckAttachmentsFolder(deck) {
    if (deck && deck.attachmentsFolder && deck.attachmentsFolder.trim()) {
      return normalizePath(deck.attachmentsFolder.trim());
    }
    const base = normalizePath(this.settings.attachmentsFolder || '99 Obsidian/_Bilagor/09 Collections');
    if (deck && this.settings.organizeAttachmentsByDeck !== false) {
      return normalizePath(`${base}/${sanitizeFileName(deck.name)}`);
    }
    return base;
  }

  async ensureFolder(folderPath) {
    const clean = normalizePath(folderPath);
    if (!clean) return;
    const parts = clean.split('/');
    let current = '';
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(current)) {
        await this.app.vault.createFolder(current);
      }
    }
  }

  async saveAttachmentFile(browserFile, itemTitle, deck) {
    try {
      const folder = this.getDeckAttachmentsFolder(deck);
      await this.ensureFolder(folder);
      const maxBytes = (Number(this.settings.maxImageKb) || 50) * 1024;
      const maxDim = Number(this.settings.maxImageDimension) || 720;
      const compressedBuf = await compressImageFile(browserFile, maxBytes, maxDim);
      const base = sanitizeFileName(`${itemTitle}-${Date.now()}`);
      const targetPath = normalizePath(`${folder}/${base}.jpg`);
      await this.app.vault.createBinary(targetPath, compressedBuf);
      return `[[${base}.jpg]]`;
    } catch (err) {
      console.error('CollectDeck photo upload error:', err);
      new Notice('Could not save photo.');
      return null;
    }
  }

  async mirrorLogToDailyNote(deckName, itemTitle, eventType, note) {
    const folder = normalizePath(this.settings.dailyNotesFolder || '20 Dagbok & Logg');
    const dailyPath = normalizePath(`${folder}/${todayISO()}.md`);
    const file = this.app.vault.getAbstractFileByPath(dailyPath);
    if (!(file instanceof TFile)) return;
    const current = await this.app.vault.read(file);
    const line = `- **CollectDeck** (${deckName}) — [[${itemTitle}]] [${eventType}]: ${note}`;
    const sep = current.endsWith('\n') ? '' : '\n';
    await this.app.vault.modify(file, `${current}${sep}${line}\n`);
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    if (!Array.isArray(this.settings.decks) || this.settings.decks.length === 0) {
      this.settings.decks = JSON.parse(JSON.stringify(DEFAULT_SETTINGS.decks));
    }
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

module.exports = CollectDeckPlugin;