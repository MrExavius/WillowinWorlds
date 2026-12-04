# WillowinWorlds typography

Commissioner is the primary family for headings, navigation, controls, prose and legal text. Bellota Text appears in the Nature Seed introduction. Dela Gothic One appears in the Paint Blasters promotional headline. Commissioner also handles numerical and presentation roles; Manrope and Montserrat are not downloaded.

The whole English homepage follows the current published willowinworlds.com layout, including the header, section order, backgrounds, illustrations, dimensions, spacing, weights and cards. Its family changes to Commissioner. Arabic and other tall scripts receive enough headline leading for their marks; English homepage leading stays unchanged. Existing artwork, copy, links and controls remain in place.

## Sources of truth

- `site/css/typography.css`: semantic family, size, weight, leading, tracking and variable-axis tokens; page and script role assignments. Display/H1/H2/H3/H4 use weights 900/800/750/700/650. Dense reading sections have a smaller heading scale. Body text uses 400 in light mode and 420 in dark mode, with language-specific leading.
- `tools/font-sources.json`: official Google Fonts source URLs, exact original-file checksums and script/locale mapping.
- `tools/prepare-fonts.py`: builds `site/css/fonts.css`, hashed WOFF2 files, coverage metadata and bundled OFL notices. All four Commissioner axes remain available: `wght` 100-900, `slnt` -12-0, `FLAR` 0-100 and `VOLM` 0-100. Standard weight stays controlled by `font-weight`; the other axes use role presets. BlastBlast uses a small slant, while Vacuum Shot uses stronger flare.
- `site/assets/fonts/manifest.json`: emitted binary checksums, byte sizes, cmap ranges, weights, axes and license filenames.
- `tools/font-config.mjs`: selects one primary preload by locale and the Paint Blasters accent preload where that family is used. The locale renderer rewrites these URLs with the existing path rules.

The complete font set is 31 WOFF2 files (3,299,360 bytes across all scripts). A fresh English support page requests one Commissioner file (122,084 bytes). Nature Seed additionally requests Bellota Text regular (30,488 bytes); Paint Blasters additionally requests Dela Gothic One (21,576 bytes). Fonts are served from the site, use `font-display: swap` and `unicode-range`, and have no external font-CDN connection. Closed language menus use `display: none` so their native-language labels do not download every script's font before the menu opens. Local Arial/Liberation Sans fallbacks have measured width and vertical-metric adjustments.

## Language coverage

Commissioner covers the site's Latin languages, Vietnamese, Greek and extended Cyrillic, including the tested Tatar/Bashkir letters `Әә Өө Үү Җҗ Ңң Һһ Ғғ Ҡҡ Ҙҙ Ҫҫ Ёё`. Noto Sans Arabic covers Arabic/Persian/Urdu; matching Noto Sans families cover Armenian, Bengali, Devanagari, Hebrew and Thai. Japanese, Korean, Simplified Chinese and Traditional Chinese use their corresponding Noto Sans families. Accent roles fall back to the primary script stack where the decorative family would be incomplete. RTL direction remains owned by the existing locale generator.

`node tools/font-check.mjs` checks the actual exported coverage against letters and marks in all 41 translation dictionaries, the extended Cyrillic sample, binary hashes, four Commissioner axes, notices, local-only CSP and English-page preload/style contracts. It is included in `node tools/quality-check.mjs`.

## Updating fonts or copy

Font generation is an explicit maintenance command, separate from the normal build. Use a Python environment with FontTools 4.68.0 and Brotli; neither normal builds nor CI install packages or call the network.

```bash
python tools/prepare-fonts.py --source-dir /path/to/font-source
```

For a fresh source cache, `--download` explicitly fetches the listed public original files and notices. Every downloaded file must match its committed checksum. Updating an upstream font requires a deliberate source/checksum update.

shortcut: CJK subsets contain the current site's translated characters and common punctuation. After adding CJK copy or native language labels, rebuild the fonts from their original files, then regenerate locales. The coverage check fails when new letters are missing. Extra characters typed by visitors can use the platform fallback. Other Noto families retain their complete original cmap and variable axes.

```bash
node tools/localize-site.mjs
node tools/quality-check.mjs
node tools/build-minified.mjs
```

Before/after browser captures cover the home, Nature Seed, Paint Blasters, press kit, support and legal pages at 1440px and 390px. The browser smoke also covers all 42 support-page languages, English public pages and selected 320px/dark layouts. These are Brave/Chromium lab checks, not a claim of cross-browser conformance or field Core Web Vitals.
