import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fontAccentPreloadForLocale, fontFamiliesForLocale, fontManifest, fontPreloadForLocale } from "./font-config.mjs";
import { locales, localizedPages } from "./localization-config.mjs";

const site = new URL("../site/", import.meta.url);
const faceCss = await readFile(new URL("css/fonts.css", site), "utf8");
assert(!/https?:\/\//i.test(faceCss), "Font faces must use local assets");
assert.equal((faceCss.match(/font-display:\s*swap/g) || []).length, fontManifest.faces.length);
for (const face of fontManifest.faces) {
  const data = await readFile(new URL(`assets/fonts/${face.file}`, site));
  assert.equal(data.toString("ascii", 0, 4), "wOF2", face.file);
  assert.equal(data.length, face.bytes, face.file);
  assert.equal(createHash("sha256").update(data).digest("hex"), face.sha256, face.file);
  assert(faceCss.includes(face.file), `Missing font face: ${face.file}`);
  const license = await readFile(new URL(`assets/fonts/${face.license}`, site), "utf8");
  assert(/SIL OPEN FONT LICENSE/i.test(license), face.license);
  if (face.family === "Commissioner") {
    assert.deepEqual(Object.keys(face.axes).sort(), ["FLAR", "VOLM", "slnt", "wght"]);
    assert.equal(face.axes.wght[2], 900);
  }
}

const glyphsByFamily = new Map();
for (const face of fontManifest.faces) {
  if (!glyphsByFamily.has(face.family)) glyphsByFamily.set(face.family, new Set());
  const glyphs = glyphsByFamily.get(face.family);
  for (const [a, b] of face.coverage) for (let point = a; point <= b; point++) glyphs.add(point);
}
const hasGlyph = (families, point) => families.some(family => glyphsByFamily.get(family)?.has(point));
for (const character of "ӘәӨөҮүҖҗҢңҺһҒғҠҡҘҙҪҫЁё") {
  assert(hasGlyph(["Commissioner"], character.codePointAt(0)), `Extended Cyrillic: ${character}`);
}
function* strings(value) {
  if (typeof value === "string") yield value;
  else if (value && typeof value === "object") for (const item of Object.values(value)) yield* strings(item);
}
const missingByLocale = [];
for (const locale of locales) {
  const families = fontFamiliesForLocale(locale.code);
  const content = locale.code === "en" ? "WillowinWorlds" : [...strings(JSON.parse(await readFile(new URL(`locales/${locale.code}.json`, import.meta.url), "utf8")))].join("");
  const missing = [...new Set(content)].filter(character => /[\p{L}\p{M}]/u.test(character) && !/\p{Default_Ignorable_Code_Point}/u.test(character) && !hasGlyph(families, character.codePointAt(0)));
  if (missing.length) missingByLocale.push(`${locale.code}: ${missing.join("")}`);
  await readFile(new URL(fontPreloadForLocale(locale.code), site));
}
assert.deepEqual(missingByLocale, [], "Missing letters/marks by locale");
assert.equal(fontAccentPreloadForLocale("ar", "games/paint-blasters.html"), null);
assert.equal(fontAccentPreloadForLocale("tt", "games/paint-blasters.html"), null);
assert.equal(fontAccentPreloadForLocale("en", "index.html"), null);
assert(fontAccentPreloadForLocale("en", "games/paint-blasters.html").includes("delagothicone"));
for (const path of [...localizedPages.map(page => page.file), "404.html"]) {
  const html = await readFile(new URL(path, site), "utf8");
  assert(/font-src 'self'\s*;/.test(html), `${path}: local-font CSP`);
  assert.equal((html.match(/data-font-preload/g) || []).length, 1, `${path}: one primary font preload`);
  assert(/crossorigin/.test(html.match(/<link\b[^>]*data-font-preload[^>]*>/)?.[0] || ""), `${path}: font preload credentials`);
  assert(html.includes("css/fonts.css") && html.includes("css/typography.css"), `${path}: shared typography`);
}
console.log(`Local font contract passed: ${fontManifest.faces.length} WOFF2 faces, ${locales.length} languages, extended Tatar/Bashkir Cyrillic and local-only CSP.`);
