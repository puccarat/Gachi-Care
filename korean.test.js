import { test } from "node:test";
import assert from "node:assert/strict";
import { hasBatchim, subjectParticle, attachSubject, containsHangul } from "../site/src/korean.js";

test("hasBatchim detects a final consonant", () => {
  assert.equal(hasBatchim("눈"), true);
  assert.equal(hasBatchim("무릎"), true);
  assert.equal(hasBatchim("머리"), false);
  assert.equal(hasBatchim("어깨"), false);
});

test("subject particle follows the final sound", () => {
  assert.equal(subjectParticle("머리"), "가");
  assert.equal(subjectParticle("가슴"), "이");
  assert.equal(attachSubject("얼굴"), "얼굴이");
  assert.equal(attachSubject("귀"), "귀가");
});

test("only the last Hangul syllable matters", () => {
  assert.equal(attachSubject("혈압 약"), "혈압 약이");
});

test("hasBatchim rejects text without Hangul", () => {
  assert.throws(() => hasBatchim("head"));
});

test("containsHangul", () => {
  assert.equal(containsHangul("hello"), false);
  assert.equal(containsHangul("hello 안녕"), true);
});
