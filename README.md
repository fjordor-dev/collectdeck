# CollectDeck

A local-first collection catalog and custom database for Obsidian. Organize physical collections—typewriters, fountain pens, inks, analog cameras, watches, trading cards, vinyl pressings, minerals, mechanical keyboards, or anything else—inside ordinary Markdown notes with YAML frontmatter.

## Screenshots

![Collection Grid & Detail Drawer](assets/table-view.png)
![Custom Table View](assets/list-view.png)
![Live Schema Editor](assets/schema-editor.png)
![Add Item & Markdown Preview](assets/add-preview.png)

## Features

- **Multiple Collections (Decks):** Switch between independent collections via top tabs, each mapped to its own vault folder and optional photo subfolder.
- **Custom Schema Editor:** Define custom fields per collection (`text`, `number`, `currency`, `date`, `select`, `checkbox`, and `deck_link`), pick up to 3 fields to show on cards, and tailor custom statuses per collection.
- **Cross-Deck Linking & Backlinks:** Link items across collections (for example, link a fountain pen to the exact ink it is currently loaded with) with 1-click jumping and automatic backlinks.
- **Multi-Photo Gallery & Lightbox:** Attach multiple local photos per item, choose a cover photo, view images in a keyboard-navigable lightbox, and auto-compress uploads below a configurable KB limit (default 50 KB).
- **Collector Tools (All Optional):**
  - Grail / Favorite marking and `Pick Random` rotation picker.
  - Dynamic field filters and instant reset.
  - Reference URLs, custom per-deck database lookup templates, and market comps links.
  - Collapsible Provenance callouts, interactive Restoration & Parts checklists, and timestamped Maintenance Logs (with optional Daily Note mirroring).
  - Collector Insights dashboard, Archive/Box Labels, CSV Import & Export, and Markdown Catalog Reports.
- **Optional Valuation:** Hide prices, purchase history, and the summary stats bar completely if your hobby is not about money.
- **Mobile Ready:** Collapsible mobile menu, 2-column card grid, and full-screen detail drawer on small screens.

## Installation

### From Obsidian Community Plugins
1. Open **Settings -> Community plugins** in Obsidian.
2. Click **Browse** and search for **CollectDeck**.
3. Click **Install**, then **Enable**.

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/fjordor-dev/collectdeck/releases).
2. Place them in `<vault>/.obsidian/plugins/collectdeck/`.
3. Reload Obsidian and enable **CollectDeck** in **Settings -> Community plugins**.

## License

MIT

---

## Part of the Deck Suite

A collection of local-first visual library and workflow plugins for Obsidian — vibe-coded with AI assistance.

- **[ReadDeck](https://github.com/fjordor-dev/readdeck)** — Visual book library & built-in EPUB reader
- **[WatchDeck](https://github.com/fjordor-dev/watchdeck)** — Visual movie & TV series library
- **[SpinDeck](https://github.com/fjordor-dev/spindeck)** — Visual music library & listening log
- **[RecipeDeck](https://github.com/fjordor-dev/recipedeck)** — Visual recipe library & kitchen companion
- **[PlantDeck](https://github.com/fjordor-dev/plantdeck)** — Visual indoor plant library & care tracker
- **[GameDeck](https://github.com/fjordor-dev/gamedeck)** — Visual video game library & play log
- **[CollectDeck](https://github.com/fjordor-dev/collectdeck)** — Local-first collection catalog & custom database
- **[HealthDeck](https://github.com/fjordor-dev/healthdeck)** — Local-first personal health journal & medical log
- **[ConfigDeck](https://github.com/fjordor-dev/configdeck)** — Plugin notes, profiles, secret scrubber, diffs & portable vault snapshots
