import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPainSentence, matchesQuery } from "../site/src/sentence.js";

const data = JSON.parse(readFileSync(new URL("../site/data/phrases.json", import.meta.url), "utf8"));

test("pain sentence: head since yesterday, 7/10", () => {
  const s = buildPainSentence({ part: "head", duration: "yesterday", severity: 7 }, data);
  assert.equal(s.ko, "어제부터 머리가 아파요. 통증은 10점 만점에 7점이에요.");
  assert.equal(s.en, "My head has been hurting since yesterday. The pain is 7 out of 10.");
  assert.equal(s.rom, "eojebuteo meoriga apayo. Tongjeungeun sipjeom manjeome chiljeomieyo.");
});

test("pain sentence picks the right particle for a final consonant", () => {
  const s = buildPainSentence({ part: "knee", duration: "month", severity: 10 }, data);
  assert.equal(s.ko, "한 달 넘게 무릎이 아파요. 통증은 10점 만점에 10점이에요.");
});

test("pain sentence returns null while a choice is missing", () => {
  assert.equal(buildPainSentence({ part: "head", duration: null, severity: 3 }, data), null);
});

test("every body part x duration x severity combination builds", () => {
  for (const p of data.bodyParts) for (const d of data.durations) for (const s of data.severity) {
    const out = buildPainSentence({ part: p.id, duration: d.id, severity: s.n }, data);
    assert.ok(out && out.ko && out.en && out.rom);
  }
});

test("search matches Korean, English and romanization", () => {
  const p = { ko: "화장실이 어디예요?", en: "Where is the restroom?", rom: "hwajangsiri eodiyeyo?" };
  assert.ok(matchesQuery("화장실", p));
  assert.ok(matchesQuery("RESTROOM", p));
  assert.ok(matchesQuery("eodiyeyo", p));
  assert.ok(!matchesQuery("pharmacy", p));
  assert.ok(matchesQuery("", p));
});
