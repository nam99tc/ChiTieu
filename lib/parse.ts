import { findSpoken } from "./spoken";

export type ParsedItem = { note: string; amount: number };
export type ParseResult = { items: ParsedItem[]; errors: string[] };

export const MAX_AMOUNT = 2_000_000_000;

const AMOUNT =
  /(?<![\d.,])(\d+(?:[.,]\d+)*)\s*(?:(triệu|trieu|tr|củ)(\d{1,3})?|(nghìn|nghin|ngàn|ngan|k)|(vnđ|vnd|đồng|đ|d))?(?![\p{L}\d])/giu;

const MIXED = /(?<![\d.,])(\d+)\s*(?:triệu|trieu|tr)\s+(?:(rưỡi)|(\d{1,3})(?:\s*(?:nghìn|nghin|ngàn|ngan|k))?)(?![\p{L}\d])/iu;

const isGrouped = (raw: string) => /^\d{1,3}([.,]\d{3})+$/.test(raw);

function toAmount(m: RegExpMatchArray): number {
  const [, raw, million, tail, thousand, dong] = m;
  const decimal = Number(raw.replace(",", "."));
  const whole = isGrouped(raw) ? Number(raw.replace(/[.,]/g, "")) : decimal;
  if (million) return Math.round((decimal + (tail ? Number(`0.${tail}`) : 0)) * 1_000_000);
  if (thousand) return Math.round(whole * 1000);
  if (dong) return Math.round(whole);
  // People write "caphe 100" meaning 100k.
  return Math.round(whole < 1000 ? whole * 1000 : whole);
}

function findAmount(part: string): { amount: number; index: number; length: number } | null {
  const mixed = part.match(MIXED);
  if (mixed) {
    const tail = mixed[2] ? 500_000 : Number(mixed[3]) * (mixed[3].length === 1 ? 100_000 : 1000);
    return { amount: Number(mixed[1]) * 1_000_000 + tail, index: mixed.index!, length: mixed[0].length };
  }
  const found = [...part.matchAll(AMOUNT)];
  const withUnit = found.filter((m) => m[2] || m[4] || m[5]).at(-1);
  const spoken = withUnit ? null : findSpoken(part);
  if (spoken) return spoken;
  const match = withUnit ?? found.at(-1);
  return match ? { amount: toAmount(match), index: match.index, length: match[0].length } : null;
}

export function parseEntry(text: string): ParseResult {
  const items: ParsedItem[] = [];
  const errors: string[] = [];
  // A comma between two digits is a decimal or grouping mark, not a separator.
  const parts = text.normalize("NFC").split(/[\n;]|,(?!\d)|(?<!\d),/);
  for (const part of parts.map((p) => p.trim()).filter(Boolean)) {
    const match = findAmount(part);
    if (!match || !(match.amount > 0 && match.amount <= MAX_AMOUNT)) {
      errors.push(part);
      continue;
    }
    const note = (part.slice(0, match.index) + " " + part.slice(match.index + match.length))
      .replace(/\s+/g, " ")
      .replace(/^[\s:\-–]+|[\s:\-–]+$/g, "");
    items.push({ note, amount: match.amount });
  }
  return { items, errors };
}
