import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import {
  gameDevlogSources,
  loadLatestDevlogs,
  parseDevlogEntries,
  renderLlmsTxt,
  siteRoot
} from "./devlog-data.mjs";
import {
  alternateLinks,
  contactEmail,
  englishOnlyPages,
  labPages,
  localizedPages,
  locales,
  outputFile,
  pageUrl,
  siteOrigin,
  sourceLocale
} from "./localization-config.mjs";

const pages = Object.freeze([
  ...locales.flatMap(locale => localizedPages.map(source => ({
    file: outputFile(locale, source),
    sourceFile: source.file,
    canonical: pageUrl(locale, source),
    locale,
    source,
    game: source.kind === "game" || source.kind === "game-upcoming",
    upcoming: source.kind === "game-upcoming",
    policy: source.kind === "policy",
    englishOnly: false
  }))),
  ...englishOnlyPages.map(source => ({
    file: source.file,
    sourceFile: source.file,
    canonical: pageUrl(sourceLocale, source),
    locale: sourceLocale,
    source,
    game: false,
    upcoming: false,
    policy: false,
    englishOnly: true
  })),
  { file: "404.html", locale: sourceLocale, indexable: false }
]);

const errors = [];
const pageLinks = new Map(pages
  .filter(page => page.indexable !== false)
  .map(page => [page.canonical, new Set()]));
const titles = new Map();
const descriptions = new Map();
const latestDevlogs = await loadLatestDevlogs();
const latestByFile = new Map(latestDevlogs.map(update => [update.file, update]));
const compactScriptLocales = new Set(["zh-hans", "zh-hant", "ja", "ko", "th"]);
const studioId = `${siteOrigin}/#studio`;
// Patterns are written so that this file does not match itself (it is scanned too).
const forbiddenPublicStrings = [
  { label: "legacy public domain (singular)", pattern: /willowinworld\.com/gi },
  { label: "misspelled studio name", pattern: /wilowinworl[d]/gi },
  { label: "mailbox at the studio domain, which has no mailbox", pattern: /[\p{L}\p{N}_.+-]+@willowinworlds\.com/giu }
];
const migrationTextExtensions = new Set([".conf", ".css", ".htaccess", ".html", ".js", ".json", ".md", ".mjs", ".txt", ".webmanifest", ".xml"]);
const migrationTextNames = new Set(["_headers", "_redirects"]);
const migrationSkippedDirectories = new Set(["dist", "reports"]);

function fail(file, message) {
  errors.push(`${file}: ${message}`);
}

function attr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}=(["'])([\\s\\S]*?)\\1`, "i"));
  return match?.[2] || "";
}

function meta(html, key, value) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  return tags.find(tag => attr(tag, key).toLowerCase() === value.toLowerCase());
}

function text(value) {
  return (value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function structuredObjects(html, file) {
  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const objects = [];
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script[1]);
      objects.push(...(Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : [parsed]));
    } catch (error) {
      fail(file, `invalid JSON-LD (${error.message})`);
    }
  }
  return objects;
}

function sameOriginUrls(value) {
  if (typeof value === "string") return value.startsWith(`${siteOrigin}/`) ? [value] : [];
  return value && typeof value === "object" ? Object.values(value).flatMap(sameOriginUrls) : [];
}

function hasType(object, type) {
  const types = Array.isArray(object?.["@type"]) ? object["@type"] : [object?.["@type"]];
  return types.includes(type);
}

async function migrationTextFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory() && migrationSkippedDirectories.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await migrationTextFiles(path));
    } else if (entry.isFile() && (migrationTextExtensions.has(extname(entry.name)) || migrationTextNames.has(entry.name))) {
      files.push(path);
    }
  }
  return files;
}

for (const file of await migrationTextFiles(siteRoot)) {
  const content = await readFile(file, "utf8");
  for (const { label, pattern } of forbiddenPublicStrings) {
    for (const match of content.matchAll(pattern)) {
      const line = content.slice(0, match.index).split("\n").length;
      fail(relative(siteRoot, file), `line ${line} contains ${label}: ${match[0]}`);
    }
  }
}

for (const page of pages) {
  const html = await readFile(join(siteRoot, page.file), "utf8");
  const isIndexable = page.indexable !== false;
  const title = text(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]);
  const description = attr(meta(html, "name", "description") || "", "content");
  const robots = attr(meta(html, "name", "robots") || "", "content").toLowerCase();
  const canonicalTags = (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || []);
  const h1Count = (html.match(/<h1\b/gi) || []).length;

  if (isIndexable && !page.englishOnly) {
    const summary = html.match(/<nav class="language-switcher[^"]*"[^>]*>\s*<details>\s*(<summary\b[^>]*>)/)?.[1] || "";
    if (!attr(summary, "aria-label").startsWith(page.locale.shortLabel)) {
      fail(page.file, "language control name must include the visible language code");
    }
  }

  if (["games/blastblast.html", "games/vacuum-shot.html"].includes(page.sourceFile)) {
    const grid = html.match(/<section\b[^>]*\bid="worlds"[^>]*>([\s\S]*?)<\/section>/)?.[1] || "";
    const shots = [...grid.matchAll(/<a class="capture-link" href="([^"]+)">\s*(<img\b[^>]*>)/g)];
    if (shots.length !== 30 || new Set(shots.map(shot => shot[1])).size !== 30 ||
        new Set(shots.map(shot => attr(shot[2], "src"))).size !== 30 ||
        shots.some(([, , image]) => !attr(image, "alt") || attr(image, "loading") !== "lazy")) {
      fail(page.file, "expected 30 distinct world captures with labelled, lazy-loaded previews");
    }
    const log = html.match(/<section\b[^>]*\bid="devlog"[^>]*>([\s\S]*?)<\/section>/)?.[1] || "";
    const months = [...log.matchAll(/<time datetime="2026-(\d\d)(?:-\d\d)?">[^<]+<\/time>/g)];
    if (months.length !== 12 || months.some(([, month], index) => Number(month) !== index + 1)) {
      fail(page.file, "expected the 2026 development timeline in calendar order");
    }
  }
  if (page.sourceFile === "games/nature-seed.html") {
    const gallery = html.match(/<details\b([^>]*\bid="levels"[^>]*)>([\s\S]*?)<\/details>/);
    const content = gallery?.[2] || "";
    const links = [...content.matchAll(/<a\b[^>]*href="([^"]*nature-seed-levels\/[^"]+)"[^>]*>(\d+)<\/a>/g)];
    const images = content.match(/<img\b[^>]*nature-seed-levels\/[^>]+>/g) || [];
    if (!gallery || /\bopen\b/.test(gallery[1]) || images.length !== 100 || links.length !== 100) {
      fail(page.file, "expected a collapsed gallery with 100 images and 100 links");
    } else {
      const viewerLinks = content.match(/<a\b[^>]*class="level-(?:original|full)"[^>]*>/g) || [];
      if (viewerLinks.length !== 2 || viewerLinks.some(tag => attr(tag, "href") !== links[0][1])) {
        fail(page.file, "both gallery viewer links must default to the first level");
      }
      images.forEach((tag, i) => {
        const [anchor, href, number] = links[i];
        const expected = `/assets/nature-seed-levels/level-${String(i + 1).padStart(3, "0")}.jpg`;
        if (new URL(href, page.canonical).pathname !== expected || number !== String(i + 1)
            || attr(tag, "src") !== href || attr(tag, "loading") !== "lazy"
            || !attr(tag, "alt") || attr(tag, "alt") !== attr(anchor, "aria-label")) {
          fail(page.file, `check level ${i + 1} image, label and link`);
        }
      });
    }
    if (/restored-level-|nature-level-painted/.test(html)) fail(page.file, "remove completed level artwork");
  }
  const links = pageLinks.get(page.canonical);
  if (links && /lost[ -]?stars?\b/i.test(html)) fail(page.file, "keep the hidden 404 game off public pages");
  for (const anchor of html.match(/<a\b[^>]*>/gi) || []) {
    const href = attr(anchor, "href");
    if (!href || !links) continue;
    const target = new URL(href, page.canonical);
    if (target.origin !== siteOrigin) continue;
    if (target.pathname.endsWith("/index.html")) {
      fail(page.file, `home link must use its canonical directory URL: ${href}`);
    }
    if (target.pathname === "/404.html") fail(page.file, "do not link players to the error page");
    const destination = siteOrigin + target.pathname;
    if (!pageLinks.has(destination) || attr(anchor, "hreflang")) continue;
    if (target.search) fail(page.file, `use a canonical link before a player selects a filter: ${href}`);
    links.add(destination);
  }

  if (attr(html.match(/<html\b[^>]*>/i)?.[0] || "", "lang") !== page.locale.htmlLang) {
    fail(page.file, `html lang must be ${page.locale.htmlLang}`);
  }
  if (isIndexable && attr(html.match(/<html\b[^>]*>/i)?.[0] || "", "dir") !== page.locale.direction) {
    fail(page.file, `html dir must be ${page.locale.direction}`);
  }
  if (!title) fail(page.file, "missing title");
  if (h1Count !== 1) fail(page.file, `expected exactly one h1, found ${h1Count}`);
  if (meta(html, "name", "keywords")) fail(page.file, "meta keywords must not be used");

  if (!isIndexable) {
    if (!robots.includes("noindex")) fail(page.file, "non-indexable page must declare noindex");
    if (canonicalTags.length) fail(page.file, "404 must not declare a canonical URL");
    continue;
  }

  if (!description) fail(page.file, "missing meta description");
  if (attr(meta(html, "http-equiv", "content-language") || "", "content") !== page.locale.htmlLang) {
    fail(page.file, `content-language must be ${page.locale.htmlLang}`);
  }
  const compactScript = compactScriptLocales.has(page.locale.code);
  const minimumTitleLength = compactScript ? 8 : (page.locale.code === sourceLocale.code ? 20 : 15);
  const maximumTitleLength = page.locale.code === sourceLocale.code ? 75 : 110;
  const minimumDescriptionLength = compactScript ? 30 : (page.locale.code === sourceLocale.code ? 70 : 50);
  const maximumDescriptionLength = page.locale.code === sourceLocale.code ? 180 : 250;
  if (title.length < minimumTitleLength || title.length > maximumTitleLength) {
    fail(page.file, `title length ${title.length} is outside ${minimumTitleLength}-${maximumTitleLength}`);
  }
  if (description.length < minimumDescriptionLength || description.length > maximumDescriptionLength) {
    fail(page.file, `description length ${description.length} is outside ${minimumDescriptionLength}-${maximumDescriptionLength}`);
  }
  const titleKey = `${page.locale.code}:${title}`;
  const descriptionKey = `${page.locale.code}:${description}`;
  if (titles.has(titleKey)) fail(page.file, `duplicates title from ${titles.get(titleKey)}`);
  if (descriptions.has(descriptionKey)) fail(page.file, `duplicates description from ${descriptions.get(descriptionKey)}`);
  titles.set(titleKey, page.file);
  descriptions.set(descriptionKey, page.file);

  const robotsDirectives = robots.split(",").map(directive => directive.trim());
  if (!robotsDirectives.includes("index") || !robotsDirectives.includes("follow") || robotsDirectives.some(directive => ["noindex", "nofollow", "none"].includes(directive))) {
    fail(page.file, "robots must include index and follow, without noindex, nofollow or none");
  }
  if (canonicalTags.length !== 1 || attr(canonicalTags[0] || "", "href") !== page.canonical) {
    fail(page.file, "canonical must be unique and self-referencing");
  }

  const alternateTags = (html.match(/<link\b[^>]*rel=["']alternate["'][^>]*hreflang=["'][^"']+["'][^>]*>/gi) || []);
  if (alternateTags.length) fail(page.file, "hreflang must use the authoritative sitemap cluster, not duplicate HTML-head clusters");

  for (const property of ["og:type", "og:site_name", "og:locale", "og:title", "og:description", "og:image", "og:image:alt", "og:url"]) {
    if (!attr(meta(html, "property", property) || "", "content")) fail(page.file, `missing ${property}`);
  }
  if (attr(meta(html, "property", "og:url") || "", "content") !== page.canonical) fail(page.file, "og:url must match canonical");
  if (attr(meta(html, "property", "og:locale") || "", "content") !== page.locale.ogLocale) fail(page.file, `og:locale must be ${page.locale.ogLocale}`);
  for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"]) {
    if (!attr(meta(html, "name", name) || "", "content")) fail(page.file, `missing ${name}`);
  }

  const objects = structuredObjects(html, page.file);
  for (const url of new Set(sameOriginUrls(objects))) {
    const target = decodeURIComponent(new URL(url).pathname.replace(/\/$/, "/index.html")).slice(1);
    if (!existsSync(join(siteRoot, target))) fail(page.file, `structured data URL does not exist: ${url}`);
  }
  const organization = objects.find(object => hasType(object, "Organization") && object?.["@id"] === studioId);
  if (page.source.kind === "home" && organization?.url !== `${siteOrigin}/`) {
    fail(page.file, "Organization must preserve one canonical studio URL across locales");
  }
  if (page.game) {
    const game = objects.find(object => hasType(object, "VideoGame"));
    const source = gameDevlogSources.find(candidate => candidate.file === page.sourceFile);
    const isReleased = source?.status === "Released";
    if (!game) fail(page.file, "missing VideoGame JSON-LD");
    if (!isReleased && objects.some(object => hasType(object, "SoftwareApplication") || hasType(object, "WebApplication") || hasType(object, "MobileApplication"))) fail(page.file, "unreleased game must not claim SoftwareApplication rich-result data");
    if (objects.some(object => hasType(object, "FAQPage"))) fail(page.file, "game FAQ schema must not diverge from visible FAQ content");
    if (game?.["@id"] !== `${page.canonical}#game`) fail(page.file, "VideoGame @id must be canonical#game");
    if (game?.author?.["@id"] !== studioId) fail(page.file, "VideoGame author must reference #studio");
    if (game?.publisher?.["@id"] !== studioId) fail(page.file, "VideoGame publisher must reference #studio");
    if (game?.inLanguage !== page.locale.htmlLang) fail(page.file, `VideoGame inLanguage must be ${page.locale.htmlLang}`);
    if (page.upcoming) {
      // Lab updates live on each game page, outside the flagship RSS feed.
      if (html.includes('id="devlog"')) {
        const [latest] = parseDevlogEntries(html, page.source);
        if (game?.dateModified !== latest.published) fail(page.file, "dateModified must match the newest dated devlog");
      }
      // The game name is never translated; the status is, so it is exact on the English page only.
      if (game?.name !== page.source.name) fail(page.file, `VideoGame name must be ${page.source.name}`);
      if (page.locale.code === sourceLocale.code && game?.creativeWorkStatus !== page.source.status) {
        fail(page.file, `VideoGame creativeWorkStatus must be ${page.source.status}`);
      }
    } else {
      if (page.locale.code === sourceLocale.code) {
        if (source?.pageCanonical !== page.canonical) fail(page.file, "AI profile canonical must match the page canonical");
        if (game?.creativeWorkStatus !== source?.status) fail(page.file, "AI profile status must match VideoGame creativeWorkStatus");
        if (JSON.stringify(game?.genre) !== JSON.stringify(source?.genres)) fail(page.file, "AI profile genres must match VideoGame genres");
      }
      const latest = latestByFile.get(page.sourceFile);
      if (game?.dateModified !== latest?.published) fail(page.file, "dateModified must match the newest dated devlog");
    }
  }

  if (page.policy) {
    const firstCardHeading = html.match(/<article class=["']detail-card["']><h([1-6])\b/i)?.[1];
    if (firstCardHeading !== "2") fail(page.file, "policy detail cards must begin at h2");
  }
}

// A language switcher must not hide an orphan in the local navigation.
for (const locale of locales) {
  const home = pageUrl(locale, localizedPages[0]);
  const localPages = pages.filter(page => page.locale === locale && page.indexable !== false);
  const localUrls = new Set(localPages.map(page => page.canonical));
  const reachable = new Set([home]);
  for (const url of reachable) {
    for (const link of pageLinks.get(url)) {
      if (localUrls.has(link)) reachable.add(link);
    }
  }
  for (const page of localPages) {
    if (!reachable.has(page.canonical)) fail(page.file, `unreachable from ${home}`);
  }
}

const sitemap = await readFile(join(siteRoot, "sitemap.xml"), "utf8");
const blocks = new Map([...sitemap.matchAll(/<url>[\s\S]*?<\/url>/g)].map(([block]) => [
  block.match(/<loc>([^<]+)<\/loc>/)?.[1], block
]));
const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const canonicals = new Set(pages.filter(page => page.indexable !== false).map(page => page.canonical));
for (const loc of sitemapLocs) {
  if (!canonicals.delete(loc)) fail("sitemap.xml", `duplicate or non-canonical URL: ${loc}`);
}
for (const missing of canonicals) fail("sitemap.xml", `missing ${missing}`);
if (!/xmlns:xhtml=["']http:\/\/www\.w3\.org\/1999\/xhtml["']/.test(sitemap)) {
  fail("sitemap.xml", "missing XHTML namespace for multilingual alternates");
}
for (const page of pages.filter(page => page.indexable !== false)) {
  const block = blocks.get(page.canonical) || "";
  const images = [...block.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(match => match[1]);
  if (images.length !== new Set(images).size || images.length > 1000) fail(page.file, "check sitemap image count and duplicates");
  for (const url of images) {
    if (!url.startsWith(`${siteOrigin}/assets/`) || !existsSync(join(siteRoot, decodeURIComponent(new URL(url).pathname)))) {
      fail(page.file, `missing or external sitemap image ${url}`);
    }
  }
  if (page.locale === sourceLocale && (page.game || page.file === "press-kit.html") && !images.length) {
    fail(page.file, "missing sitemap images");
  }
  if (page.file === "games/nature-seed.html") {
    for (let number = 1; number <= 100; number++) {
      const file = `level-${String(number).padStart(3, "0")}.jpg`;
      if (!images.includes(`${siteOrigin}/assets/nature-seed-levels/${file}`)) fail(page.file, `missing ${file} in sitemap`);
    }
  }
  const alternateTags = block?.match(/<xhtml:link\b[^>]*\/>/g) || [];
  if (page.englishOnly) {
    if (alternateTags.length) fail("sitemap.xml", `${page.canonical} is English-only and must not declare multilingual hreflang alternates`);
    if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(block || "")) fail("sitemap.xml", `${page.canonical} needs a YYYY-MM-DD lastmod`);
    continue;
  }
  const expectedAlternates = alternateLinks(page.source);
  for (const expected of expectedAlternates) {
    const match = alternateTags.find(tag => attr(tag, "hreflang") === expected.hreflang);
    if (!match || attr(match, "href") !== expected.href || attr(match, "rel") !== "alternate") {
      fail("sitemap.xml", `${page.canonical} missing reciprocal hreflang ${expected.hreflang}`);
    }
  }
  if (alternateTags.length !== expectedAlternates.length) {
    fail("sitemap.xml", `${page.canonical} expected ${expectedAlternates.length} hreflang links, found ${alternateTags.length}`);
  }
}
if (sitemapLocs.some(loc => loc.endsWith("/404.html"))) fail("sitemap.xml", "must not include 404.html");
for (const page of pages.filter(page => page.upcoming)) {
  const block = blocks.get(page.canonical);
  if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(block || "")) fail("sitemap.xml", `${page.canonical} needs a YYYY-MM-DD lastmod`);
}

// The "In development" cards of every home must match the lab page list: name, link to the same-language
// lab page (no hreflang override) and, on the English home, genre and status.
for (const locale of locales) {
  const homeFile = outputFile(locale, localizedPages[0]);
  const homeHtml = await readFile(join(siteRoot, homeFile), "utf8");
  for (const page of labPages) {
    const card = homeHtml.match(new RegExp(`<a\\b[^>]*\\bhref="${page.path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>[\\s\\S]*?<\\/a>`))?.[0] || "";
    if (!card) {
      fail(homeFile, `missing In development card linking to ${page.path}`);
      continue;
    }
    if (/\bhreflang=/i.test(card.match(/^<a\b[^>]*>/)[0])) fail(homeFile, `${page.path} card must not override the page language with hreflang`);
    if (!text(card).includes(page.name)) fail(homeFile, `${page.path} card must show its name: ${page.name}`);
    if (locale.code !== sourceLocale.code) continue;
    if (!text(card).includes(page.genre)) fail(homeFile, `${page.path} card must show its genre: ${page.genre}`);
    if (text(card.match(/<span class="status-pill[^"]*">([^<]*)<\/span>/)?.[1]) !== page.status) {
      fail(homeFile, `${page.path} card status pill must read: ${page.status}`);
    }
  }
}

// The press kit links the same lab pages; its links must not override the page language either.
const labPaths = new Set(labPages.map(page => page.path));
for (const locale of locales) {
  const pressFile = outputFile(locale, localizedPages.find(page => page.kind === "press"));
  for (const tag of (await readFile(join(siteRoot, pressFile), "utf8")).match(/<a\b[^>]*>/g) || []) {
    if (labPaths.has(attr(tag, "href")) && /\bhreflang=/i.test(tag)) fail(pressFile, `${attr(tag, "href")} link must not override the page language with hreflang`);
  }
}

for (const update of latestByFile.values()) {
  const loc = update.canonical.replace(/#devlog$/, "");
  const block = blocks.get(loc);
  const lastmod = block?.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  const modified = update.pageUpdated > update.published ? update.pageUpdated : update.published;
  if (lastmod !== modified) fail("sitemap.xml", `${loc} lastmod must match its latest page or devlog change`);
}

const llms = await readFile(join(siteRoot, "llms.txt"), "utf8");
if (llms !== renderLlmsTxt(latestDevlogs)) fail("llms.txt", "must be regenerated from the canonical game devlogs");
if ((llms.match(/^# /gm) || []).length !== 1 || !llms.startsWith("# WillowinWorlds\n")) {
  fail("llms.txt", "must begin with one H1 naming WillowinWorlds");
}
if (!/^> WillowinWorlds is an independent mobile game studio/m.test(llms)) {
  fail("llms.txt", "must include a concise studio summary blockquote");
}
for (const game of gameDevlogSources) {
  if (!llms.includes(`[${game.name}](${game.pageCanonical})`)) fail("llms.txt", `missing canonical ${game.name} game link`);
  if (!llms.includes(`Genres: ${game.genres.join(", ")}.`)) fail("llms.txt", `missing factual ${game.name} genres`);
  if (!llms.includes(`Current status: ${game.status}.`)) fail("llms.txt", `missing factual ${game.name} status`);
}
for (const page of labPages) {
  if (!llms.includes(`[${page.name}](${pageUrl(sourceLocale, page)}): Genre: ${page.genre}. Current status: ${page.status}.`)) {
    fail("llms.txt", `missing In development entry for ${page.name}`);
  }
}
for (const update of latestDevlogs) {
  if (!llms.includes(`](${update.canonical}): Published ${update.published}.`)) {
    fail("llms.txt", `missing current dated ${update.name} devlog link`);
  }
}
for (const requiredUrl of [
  `${siteOrigin}/press-kit.html`,
  `${siteOrigin}/asset-usage.html`,
  `${siteOrigin}/rss.xml`,
  `${siteOrigin}/sitemap.xml`,
  `${siteOrigin}/languages.json`,
  `mailto:${contactEmail}`
]) {
  if (!llms.includes(`](${requiredUrl})`)) fail("llms.txt", `missing official resource ${requiredUrl}`);
}

const robotsTxt = await readFile(join(siteRoot, "robots.txt"), "utf8");
for (const crawler of ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "ChatGPT-User", "Perplexity-User", "Claude-User"]) {
  const group = robotsTxt
    .split(/\n\s*\n/)
    .find(candidate => new RegExp(`^User-agent:\\s*${crawler}$`, "mi").test(candidate));
  if (!group) {
    fail("robots.txt", `missing explicit public access group for ${crawler}`);
    continue;
  }
  if (!/^Allow:\s*\/$/mi.test(group)) fail("robots.txt", `${crawler} must be allowed on public pages`);
  if (/^Disallow:\s*\/$/mi.test(group)) fail("robots.txt", `${crawler} must not be blocked site-wide`);
  for (const protectedPath of ["/private/", "/admin/", "/api/"]) {
    if (!new RegExp(`^Disallow:\\s*${protectedPath.replaceAll("/", "\\/")}$`, "mi").test(group)) {
      fail("robots.txt", `${crawler} must preserve the ${protectedPath} restriction`);
    }
  }
}
const wildcardGroup = robotsTxt
  .split(/\n\s*\n/)
  .find(candidate => /^User-agent:\s*\*$/mi.test(candidate));
if (!wildcardGroup) {
  fail("robots.txt", "missing wildcard crawler group");
} else {
  if (!/^Allow:\s*\/$/mi.test(wildcardGroup)) fail("robots.txt", "wildcard crawlers must be allowed on public pages");
  for (const protectedPath of ["/private/", "/admin/", "/api/"]) {
    if (!new RegExp(`^Disallow:\\s*${protectedPath.replaceAll("/", "\\/")}$`, "mi").test(wildcardGroup)) {
      fail("robots.txt", `wildcard crawlers must preserve the ${protectedPath} restriction`);
    }
  }
}
if (!robotsTxt.split(/\r?\n/).includes(`Sitemap: ${siteOrigin}/sitemap.xml`)) {
  fail("robots.txt", "missing canonical sitemap declaration");
}
if (!robotsTxt.includes(`${siteOrigin}/llms.txt`)) {
  fail("robots.txt", "missing llms.txt discovery comment");
}
if (!robotsTxt.includes(`${siteOrigin}/languages.json`)) {
  fail("robots.txt", "missing multilingual discovery index comment");
}

const redirects = await readFile(join(siteRoot, "_redirects"), "utf8");
if (!/^\/index\.html\s+\/\s+301!$/m.test(redirects)) {
  fail("_redirects", "missing permanent English /index.html normalization");
}
if (!/^\/:locale\/index\.html\s+\/:locale\/\s+301!$/m.test(redirects)) {
  fail("_redirects", "missing permanent localized /index.html normalization");
}

let languageIndex;
try {
  languageIndex = JSON.parse(await readFile(join(siteRoot, "languages.json"), "utf8"));
} catch (error) {
  fail("languages.json", `invalid or missing language index (${error.message})`);
}
if (languageIndex) {
  if (languageIndex.defaultLanguage !== sourceLocale.htmlLang) fail("languages.json", "defaultLanguage must identify English");
  if (languageIndex.languages?.length !== locales.length) fail("languages.json", `expected ${locales.length} language records`);
  const homes = new Set();
  for (const locale of locales) {
    const record = languageIndex.languages?.find(candidate => candidate.code === locale.htmlLang);
    if (!record) {
      fail("languages.json", `missing ${locale.htmlLang}`);
      continue;
    }
    const expectedHome = pageUrl(locale, localizedPages[0]);
    const expectedLlms = locale.code === sourceLocale.code
      ? `${siteOrigin}/llms.txt`
      : `${siteOrigin}/${locale.code}/llms.txt`;
    if (record.hreflang !== locale.hreflang) fail("languages.json", `${locale.htmlLang} has incorrect hreflang`);
    if (record.direction !== locale.direction) fail("languages.json", `${locale.htmlLang} has incorrect direction`);
    if (record.home !== expectedHome) fail("languages.json", `${locale.htmlLang} has incorrect home URL`);
    if (record.llms !== expectedLlms) fail("languages.json", `${locale.htmlLang} has incorrect AI guide URL`);
    if (homes.has(record.home)) fail("languages.json", `${locale.htmlLang} duplicates a home URL`);
    homes.add(record.home);
  }
}

for (const locale of locales.filter(candidate => candidate.code !== sourceLocale.code)) {
  const file = `${locale.code}/llms.txt`;
  let localizedLlms = "";
  try {
    localizedLlms = await readFile(join(siteRoot, file), "utf8");
  } catch (error) {
    fail(file, `missing localized AI guide (${error.message})`);
    continue;
  }
  if (!localizedLlms.startsWith(`# WillowinWorlds - ${locale.label}\n`)) fail(file, "must identify its native language");
  if (/___WILLOW_|__W\d+\s*__/.test(localizedLlms)) fail(file, "contains leaked translation placeholders");
  for (const game of gameDevlogSources) {
    const gamePage = localizedPages.find(page => page.file === game.file);
    if (!localizedLlms.includes(`](${pageUrl(locale, gamePage)})`)) fail(file, `missing localized ${game.name} link`);
  }
  for (const page of labPages) {
    if (!localizedLlms.includes(`[${page.name}](${pageUrl(locale, page)}):`)) fail(file, `missing localized In development entry for ${page.name}`);
  }
}

if (errors.length) {
  console.error(`SEO contract failed with ${errors.length} issue(s):`);
  errors.forEach(error => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`SEO and AI-discovery contract passed for ${pages.length} public HTML pages (${labPages.length} lab game pages per language) across ${locales.length} languages, multilingual sitemap.xml, robots.txt, languages.json and localized AI guides.`);
