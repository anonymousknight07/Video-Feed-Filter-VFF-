/**
 * Turns any text into a canonical, comparable form (guide Phase 5, step A).
 * Used by the popup, the storage layer and the engine so keys and text compare equal.
 */
export function normalize(input: string): string {
  let s = input.normalize('NFKC').toLowerCase(); // fold look-alikes, case-insensitive
  s = s.normalize('NFD').replace(/\p{M}/gu, ''); // remove accents / combining marks
  s = s.replace(/['‘’`]/g, ''); // delete apostrophes so "Elon's" stays one token
  s = s.replace(/[^\p{L}\p{N}]+/gu, ' '); // punctuation -> single space
  return s.trim();
}
