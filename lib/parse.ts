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
  // "100 000" is one number.
  const joined = parts.map((p) => p.trim().replace(/(?<![\d.,])\d{1,3}(?: 000)+(?!\d)/g, (n) => n.replaceAll(" ", "")));
  for (const part of joined.filter(Boolean)) {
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

/** Reads an amount copied from a banking screen, such as "230,000 VND" or "1.250.000". */
export function parseBankAmount(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/[.,]\d{2}(?!\d)/, "").replace(/\D/g, "");
  const amount = Number(digits);
  return digits && amount > 0 && amount <= MAX_AMOUNT ? amount : null;
}

export type BankNotice = { kind: "out"; amount: number } | { kind: "in" } | { kind: "unknown" };

const NUMBER = String.raw`\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?(?!\d)|\d+(?!\d)`;
const CURRENCY = String.raw`(?:VNĐ|VND|đồng|đ|₫)(?!\p{L})`;
const MONEY = String.raw`(?:${CURRENCY}\s*(${NUMBER})|(${NUMBER})\s*${CURRENCY})`;
const BALANCE = new RegExp(String.raw`(?<!\p{L})(?:số dư|so du|SD|SDC)(?:\s(?:cuối|còn|hiện tại|khả dụng|mới|là|TK|tài khoản))*\s*[:=]?\s*[+-]?${MONEY}`, "giu");
const BARE_BALANCE = /(?<!\p{L})(?:số dư|so du|SD|SDC)(?:\s(?:cuối|còn|hiện tại|khả dụng|mới|là))*\s*[:=]?\s*\d{1,3}(?:[.,]\d{3})+/giu;
const SIGNED = new RegExp(String.raw`(?<![\d\p{L}])([+\-−–])\s*(?:${MONEY}|(\d{1,3}(?:[.,]\d{3})+)(?!\d))`, "gu");
const NOT_A_PAYMENT = /(?<!\p{L})(?:OTP|mã xác thực|ưu đãi|khuyến m[ãạ]i|voucher|quà tặng|nhắc nợ|đến hạn)(?!\p{L})/iu;
const INCOMING = /(?<!\p{L})(?:(?<!xác )nhận|hoàn tiền|hoàn trả|ghi có|cộng tiền|được cộng)(?!\p{L})/iu;
const OUTGOING = /(?<!\p{L})(?:ghi nợ|trừ|chuyển|thanh toán|rút tiền)(?!\p{L})/iu;

/**
 * Finds the money leaving the account. Banks word this differently, so anything ambiguous
 * is "unknown": a missing entry is easier to notice than a wrong amount.
 */
export function parseBankNotice(text: string): BankNotice {
  const clean = text.normalize("NFC").replace(BALANCE, " ").replace(BARE_BALANCE, " ");
  const signed = [...clean.matchAll(SIGNED)];
  if (signed.length) {
    const amounts = new Set(signed.map((m) => `${m[1] === "+" ? "+" : "-"}${parseBankAmount(m[2] ?? m[3] ?? m[4])}`));
    if (amounts.size > 1) return { kind: "unknown" };
    if (signed[0][1] === "+") return { kind: "in" };
    const amount = parseBankAmount(signed[0][2] ?? signed[0][3] ?? signed[0][4]);
    return amount ? { kind: "out", amount } : { kind: "unknown" };
  }
  if (NOT_A_PAYMENT.test(clean)) return { kind: "unknown" };
  if (INCOMING.test(clean)) return { kind: "in" };
  const amounts = new Set([...clean.matchAll(new RegExp(MONEY, "gu"))].map((m) => parseBankAmount(m[1] ?? m[2])));
  const [amount] = amounts;
  return amounts.size === 1 && amount && OUTGOING.test(clean) ? { kind: "out", amount } : { kind: "unknown" };
}
