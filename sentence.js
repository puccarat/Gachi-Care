import { attachSubject } from "./korean.js";

/**
 * Build the Korean / English / romanized sentences for the pain builder.
 * Everything comes from reviewed data (data/phrases.json); nothing is machine translated.
 */
export function buildPainSentence({ part, duration, severity }, data) {
  const p = data.bodyParts.find((x) => x.id === part);
  const d = data.durations.find((x) => x.id === duration);
  const s = data.severity.find((x) => x.n === severity);
  if (!p || !d || !s) return null;

  return {
    ko: `${d.ko} ${attachSubject(p.ko)} 아파요. 통증은 10점 만점에 ${s.n}점이에요.`,
    en: `My ${p.en} has been hurting ${d.en}. The pain is ${s.n} out of 10.`,
    rom: `${d.rom} ${p.rom_subj} apayo. Tongjeungeun sipjeom manjeome ${s.rom}jeomieyo.`,
  };
}

const normalize = (t) => t.toLowerCase().replace(/[-'’.,?!]/g, "").trim();

/** Search across Korean, English and romanization. */
export function matchesQuery(query, phrase) {
  const q = normalize(query);
  if (!q) return true;
  return normalize(`${phrase.ko} ${phrase.en} ${phrase.rom}`).includes(q);
}
