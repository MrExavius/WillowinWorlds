import { readFileSync } from "node:fs";

export const fontManifest = JSON.parse(readFileSync(new URL("../site/assets/fonts/manifest.json", import.meta.url), "utf8"));
const sources = JSON.parse(readFileSync(new URL("./font-sources.json", import.meta.url), "utf8"));
export const scriptFonts = new Map(sources.families.flatMap(entry => (entry.locales || []).map(locale => [locale, entry.family])));

export function fontFamiliesForLocale(code) {
  return ["Commissioner", scriptFonts.get(code)].filter(Boolean);
}

export function fontPreloadForLocale(code) {
  const family = scriptFonts.get(code) || "Commissioner";
  const subset = ["bg", "kk", "ru", "tt", "uk"].includes(code) ? "cyrillic" : code === "el" ? "greek" : "latin";
  const face = fontManifest.faces.find(face => face.family === family && (family !== "Commissioner" || face.subset === subset));
  if (!face) throw new Error(`No primary font for locale ${code}`);
  return `assets/fonts/${face.file}`;
}

export function fontAccentPreloadForLocale(code, pageFile) {
  if (pageFile !== "games/paint-blasters.html" || scriptFonts.has(code) || ["el", "kk", "tt", "uk"].includes(code)) return null;
  const subset = ["bg", "ru"].includes(code) ? "cyrillic" : "latin";
  const face = fontManifest.faces.find(face => face.family === "Dela Gothic One" && face.subset === subset);
  return `assets/fonts/${face.file}`;
}
