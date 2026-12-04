# WillowinWorlds Quality Checks

Local checks:

- Minimum for source changes: render locales, run `node tools/quality-check.mjs`, then `node tools/build-minified.mjs`. Add a short browser check for changed interactions; the full screenshot matrix is optional unless layout changes require it.
- `node tools/localize-site.mjs` (render the 41 localized `site/<locale>/` directories locally from `tools/locales/*.json` without calling translation APIs; required after a clean checkout for local preview and before running checks)
- `node tools/quality-check.mjs` (includes `node tools/localize-site.mjs --check`, which fails if `tools/locales/*.json` or rendered pages are out of sync with the English sources)
- `node tools/link-check.mjs`
- `node tools/font-check.mjs` (local WOFF2 hashes/notices, actual letter/mark coverage for all languages, Commissioner axes and font preload/CSP contracts; included in the quality check)
- `node tools/visual-check.mjs`
- `node tools/css-coverage-audit.mjs`
- `node tools/seo-check.mjs`
- `node tools/build-minified.mjs`
- `node tools/update-sitemap-lastmod.mjs`

Links and form drafts:

- Home links use `./` from root-level pages and `../` from game pages, including localized copies. The home entry in `site/app-registry.js` uses `./` too. The language switcher links to canonical home directories, and `seo-check.mjs` rejects internal links to `index.html`.
- `link-check.mjs` checks same-page `#id` links, including percent-encoded IDs. Empty `#`, text-fragment directives and CSS document fragment references keep their browser semantics.
- Form drafts save pending edits on `pagehide`. Clearing a draft cancels its pending save; clearing browser data also clears the current request form so it cannot save the deleted draft again.
- Trust Hub email links stay within the existing 1,900-character budget, truncate on Unicode code-point boundaries and retain the full message for Copy.

Typography:

- The shared type roles, conditional fonts, script fallbacks and explicit font-subset maintenance commands are documented in [TYPOGRAPHY.md](TYPOGRAPHY.md). Font generation uses existing local FontTools/Brotli only when explicitly invoked; normal builds and checks do not download fonts or call translation services.

Deployment model:

- Production (GitHub Pages, branch `35`) renders the 41 localized `site/<locale>/` directories during the workflow (`node tools/localize-site.mjs` using the committed `tools/locales/*.json`, no network/translation calls) and publishes the assembled `site/` folder minus `dist/`, `_headers` and `_redirects`. Rendered `site/<locale>/` directories are ignored in `.gitignore` and not tracked in Git. `site/` tracks only English sources, shared assets, `languages.json`, `sitemap.xml`, `rss.xml`, `llms.txt`, and root metadata; tooling lives in `tools/`, hosting snippets in `deploy/`, documentation in `docs/`, and generated output in `reports/` and `dist/`, all at the repo root. `dist` is a build check only and is never deployed. `.github/workflows/pages.yml` renders locales and runs `node tools/quality-check.mjs` before every deploy (Node 22).
- `_headers`, `_redirects` and `deploy/*` are not applied by GitHub Pages; only the meta CSP in each page is. See `SECURITY.md`.
- `node tools/security-check.mjs` requires exactly one future `Expires:` in `.well-known/security.txt`, so it fails once that date passes. Renew it (RFC 9116: less than a year ahead) before then.
- `node tools/seo-check.mjs` fails if any public text file under `site/` (except `dist/` and `reports/`) contains the legacy singular domain, the misspelled studio name or a mailbox at the studio domain. Use the contact email from `tools/localization-config.mjs`.

Devlog publishing:

- Add the newest item inside the game's `#devlog .update-list` with `data-devlog-entry`, `data-published="YYYY-MM-DD"`, and a matching `<time datetime="YYYY-MM-DD">`.
- Run `node tools/sync-devlogs.mjs` to refresh the homepage fallback, `rss.xml`, `llms.txt`, game `dateModified` values and sitemap devlog dates.
- Production builds derive the homepage, RSS, machine-readable studio guide, game structured-data dates and sitemap dates directly from the newest dated game-page entries. `node tools/sync-devlogs.mjs --check` fails CI when checked-in output is stale.

Lab game pages:

- Prototype game pages (`games/<slug>.html`) are listed in `labPages` in `tools/localization-config.mjs` (file, path, kind `game-upcoming`, priority, changefreq, plus name, genre and status) and are part of `localizedPages`. The English page is the hand-written source; `localize-site.mjs` generates `<lang>/games/<slug>.html` for every locale with the hreflang cluster, language picker, share links and runtime i18n like the flagship game pages.
- Game names (and the partner studio name) are protected terms and stay untranslated. A game title split over several elements is marked `translate="no"` on each text-only span, so the generator leaves it alone.
- Every localized home and press kit links the lab page of its own language (`games/<slug>.html`, no `hreflang` attribute). The `In development` and `Genre` labels and the lab intro line of `llms.txt` (`labIntro` in the config) are translated runtime strings.
- `sitemap.xml` keeps one hand-written English `<url>` per page (with `lastmod`) before the generated `localized-pages` block; the generator adds the hreflang cluster to it and the localized entries after it. Update `lastmod` when a page changes.
- `seo-check.mjs` applies the metadata, canonical, robots, hreflang and VideoGame JSON-LD contract to every language, checks that each home shows a matching "In development" card (English also genre and status), that no home or press-kit link overrides the page language, and that `llms.txt` and every localized guide list the page. `security-check.mjs` scans the English pages like other pages and `link-check.mjs` walks every HTML file. `css/upcoming-game.css` and `css/home-lab.css` are in the security-check and build lists.
- Adding a page: add it to `labPages`, add the card to `index.html#in-development`, add the English sitemap entry, run `node tools/sync-devlogs.mjs`, then `node tools/localize-site.mjs` (new strings need translations first).

SEO publishing:

- Keep every indexable page title, description, canonical URL and social preview unique and factual.
- Do not add prices, ratings, reviews, release dates or availability claims unless they are public and verifiable.
- `node tools/seo-check.mjs` validates the metadata contract, JSON-LD, sitemap coverage, devlog freshness links, AI-search crawler access and generated `llms.txt` guide.
- Keep `llms.txt` factual and concise. It is generated output: edit game source pages or the profiles in `tools/devlog-data.mjs`, then run the sync command instead of editing the file by hand.

External checks after deployment:

- Lighthouse desktop and mobile.
- WebPageTest with a mobile connection profile.
- WAVE accessibility scan.
- Keyboard-only and screen reader smoke test.
- SecurityHeaders.com and Google CSP Evaluator.
- OWASP ZAP baseline scan on staging or production.
- Google Rich Results Test for home, press kit and every game page.
- Search Console sitemap submission, canonical inspection and indexing review.
- Verify public pages are reachable by legitimate OAI-SearchBot, PerplexityBot and Claude-SearchBot requests at the CDN/WAF layer; robots.txt permission alone cannot override an upstream bot block.
- Real Android and iOS device checks.
