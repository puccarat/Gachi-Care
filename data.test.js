import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { containsHangul, hasBatchim } from "../site/src/korean.js";

const data = JSON.parse(readFileSync(new URL("../site/data/phrases.json", import.meta.url), "utf8"));
const allPhrases = [...data.phrases, ...data.emergency];
const ROM = /^[a-z0-9 ,.?!'~-]+$/i;

test("ids are unique across phrases, emergency phrases and replies", () => {
  const ids = [...allPhrases, ...data.replies].map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("every phrase has Korean, English and romanization in the right scripts", () => {
  for (const p of [...allPhrases, ...data.replies]) {
    assert.ok(containsHangul(p.ko), `${p.id}: ko must contain Hangul`);
    assert.ok(!containsHangul(p.en), `${p.id}: en must not contain Hangul`);
    assert.ok(p.rom && ROM.test(p.rom), `${p.id}: rom must be plain Latin letters`);
  }
});

test("phrases have a valid speaker and category", () => {
  const cats = new Set(data.categories.map((c) => c.id));
  for (const p of data.phrases) {
    assert.ok(["patient", "staff"].includes(p.who), `${p.id}: who`);
    assert.ok(cats.has(p.cat), `${p.id}: unknown category ${p.cat}`);
  }
  for (const p of data.emergency) assert.equal(p.who, "patient");
});

test("every category has at least one phrase", () => {
  for (const c of data.categories) assert.ok(data.phrases.some((p) => p.cat === c.id), `empty category ${c.id}`);
});

test("sentences end with punctuation", () => {
  for (const p of allPhrases) assert.match(p.ko, /[.?]$/, `${p.id}: ko`);
});

test("body part romanization agrees with the Korean particle (ga vs. i)", () => {
  for (const b of data.bodyParts) {
    const endsGa = b.rom_subj.endsWith("ga");
    assert.equal(endsGa, !hasBatchim(b.ko), `${b.id}: ${b.ko} -> ${b.rom_subj}`);
  }
});

test("severity scale covers 1 to 10 exactly once", () => {
  assert.deepEqual(data.severity.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("checklist items have both languages", () => {
  for (const item of [...data.conditions, ...data.allergies, ...data.bodyParts]) {
    assert.ok(containsHangul(item.ko) && item.en, item.id);
  }
});
