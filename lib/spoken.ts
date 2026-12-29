// Vietnamese amounts written as words, which is how iPhone dictation may return them.
const DIGITS: Record<string, number> = {
  một: 1, mốt: 1, hai: 2, ba: 3, bốn: 4, tư: 4, năm: 5, lăm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9,
};
const D = `(?:${Object.keys(DIGITS).join("|")})`;
const TENS = `(?:${D} mươi(?: ${D})?|mười(?: ${D})?)`;
const HUNDREDS = `(?:${D} trăm(?: (?:linh|lẻ) ${D}| ${TENS}| rưỡi)?)`;
const N = `(?:${HUNDREDS}|${TENS}|${D})`;
const THOUSANDS = `${N} (?:nghìn|ngàn)`;
const SPOKEN = new RegExp(
  `(?<![\\p{L}\\d])(?:${N} triệu(?: rưỡi| ${THOUSANDS}| ${N})?|${THOUSANDS}|${HUNDREDS}|${TENS})(?![\\p{L}\\d])`,
  "giu",
);

function small(words: string[]): number {
  let total = 0;
  let last = 0;
  for (const w of words) {
    if (w === "trăm") { total += last * 100; last = 0; }
    else if (w === "mươi") { total += last * 10; last = 0; }
    else if (w === "mười") total += 10;
    else if (w === "rưỡi") total += 50;
    else last = DIGITS[w] ?? 0;
  }
  return total + last;
}

function value(phrase: string): number {
  const [head, rest] = phrase.toLowerCase().includes("triệu")
    ? phrase.toLowerCase().split("triệu").map((s) => s.trim())
    : ["", phrase.toLowerCase()];
  const millions = head ? small(head.split(" ")) * 1_000_000 : 0;
  if (!rest) return millions;
  if (rest === "rưỡi") return millions + 500_000;
  const n = small(rest.replace(/ ?(nghìn|ngàn)/, "").split(" "));
  // "một triệu hai" is 1.2 million; "hai trăm" on its own is 200 thousand.
  return millions + (millions && n < 10 ? n * 100_000 : n * 1000);
}

export function findSpoken(text: string): { amount: number; index: number; length: number } | null {
  const m = [...text.matchAll(SPOKEN)].at(-1);
  return m ? { amount: value(m[0]), index: m.index, length: m[0].length } : null;
}
