// Small Korean-language helpers. Pure functions, no DOM, so they are easy to test.

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

export function isHangulSyllable(ch) {
  if (!ch) return false;
  const code = ch.codePointAt(0);
  return code >= HANGUL_START && code <= HANGUL_END;
}

export function containsHangul(text) {
  return [...text].some(isHangulSyllable);
}

/** True if the last Hangul syllable of `word` ends in a final consonant (batchim). */
export function hasBatchim(word) {
  const chars = [...word].filter(isHangulSyllable);
  if (chars.length === 0) throw new Error(`No Hangul syllable in "${word}"`);
  const last = chars[chars.length - 1].codePointAt(0);
  return (last - HANGUL_START) % 28 !== 0;
}

/** Subject particle: 이 after a final consonant, 가 after a vowel. 머리 -> 머리가, 눈 -> 눈이 */
export function subjectParticle(word) {
  return hasBatchim(word) ? "이" : "가";
}

export function attachSubject(word) {
  return word + subjectParticle(word);
}
