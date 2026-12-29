import { describe, expect, it } from "vitest";
import { parseBankAmount, parseBankNotice, parseEntry } from "./parse";
import { guessCategory, rulePhrase } from "./categories";

describe("parseEntry", () => {
  it.each([
    ["caphe 100k", "caphe", 100_000],
    ["đi bigC 230k", "đi bigC", 230_000],
    ["mua đậu 10", "mua đậu", 10_000],
    ["230k", "", 230_000],
    ["50.000đ gửi xe", "gửi xe", 50_000],
    ["xăng 80000", "xăng", 80_000],
    ["tủ lạnh 1tr2", "tủ lạnh", 1_200_000],
    ["học phí 1tr250", "học phí", 1_250_000],
    ["tiền nhà 3,5 triệu", "tiền nhà", 3_500_000],
    ["điện 1.200k", "điện", 1_200_000],
    ["iphone 15 20tr", "iphone 15", 20_000_000],
    ["mua 5 đậu 10k", "mua 5 đậu", 10_000],
    ["đi bigC hai trăm ba mươi nghìn", "đi bigC", 230_000],
    ["cho ba hai trăm nghìn", "cho ba", 200_000],
    ["cà phê năm mươi lăm nghìn", "cà phê", 55_000],
    ["cà phê một trăm", "cà phê", 100_000],
    ["tủ lạnh một triệu hai", "tủ lạnh", 1_200_000],
    ["tiền nhà ba triệu rưỡi", "tiền nhà", 3_500_000],
    ["học phí 1 triệu 250 nghìn", "học phí", 1_250_000],
    ["Học phí một triệu hai trăm năm mươi nghìn", "Học phí", 1_250_000],
    ["iphone 15 hai mươi triệu", "iphone 15", 20_000_000],
    ["tiền điện tháng mười hai 500k", "tiền điện tháng mười hai", 500_000],
  ])("%s", (text, note, amount) => {
    expect(parseEntry(text)).toEqual({ items: [{ note, amount }], errors: [] });
  });

  it("splits several items and reports the ones without an amount", () => {
    const r = parseEntry("caphe 100k, mua đậu 10k\nmua bánh kẹo; nhà 1,5tr");
    expect(r.items.map((i) => i.amount)).toEqual([100_000, 10_000, 1_500_000]);
    expect(r.errors).toEqual(["mua bánh kẹo"]);
  });

  it("rejects zero and oversized amounts", () => {
    expect(parseEntry("a 0k, b 9999tr").errors).toHaveLength(2);
  });
});

describe("parseBankAmount", () => {
  it.each([
    ["230,000 VND", 230_000], ["1.250.000", 1_250_000], ["-50,000.00 VND", 50_000], ["230000", 230_000],
    ["", null], ["abc", null], [undefined, null], ["99999999999999", null],
  ])("%s", (value, amount) => expect(parseBankAmount(value)).toBe(amount));

  it("leaves room for the note after a filled-in amount", () => {
    expect(parseEntry("230.000đ đi bigC").items).toEqual([{ note: "đi bigC", amount: 230_000 }]);
  });
});

// Made-up messages in common layouts; replace with real samples when available.
describe("parseBankNotice", () => {
  it.each([
    ["(TPBank): 29/12/26;12:28 TK: xx01 PS:-230.000VND SD: 5.230.000VND ND: an trua", 230_000],
    ["TK 03xx88|GD: -35,000VND 29/12/26 12:28|SD: 1,234,567VND|ND: cafe", 35_000],
    ["Số dư cuối: 9,000,000 VND. Số tiền GD: -1,250,000 VND", 1_250_000],
    ["Tài khoản của bạn bị trừ 50.000đ lúc 12:28. Số dư 900.000đ", 50_000],
  ])("%s", (text, amount) => expect(parseBankNotice(text)).toEqual({ kind: "out", amount }));

  it("ignores incoming money and messages without an amount", () => {
    expect(parseBankNotice("PS:+500.000VND SD: 5.730.000VND").kind).toBe("in");
    expect(parseBankNotice("Bạn có giao dịch mới").kind).toBe("unknown");
    expect(parseBankNotice("Số dư: 5.730.000VND").kind).toBe("unknown");
  });
});

describe("guessCategory", () => {
  it.each([
    ["caphe", "food"],
    ["đi bigC", "market"],
    ["mua đậu", "market"],
    ["mua bánh kẹo thắp hương", "family"],
    ["mua banh keo thap huong", "family"],
    ["", null],
    ["cho bạn vay", "other"],
  ])("%s", (note, category) => expect(guessCategory(note)).toBe(category));

  it("prefers what the couple taught it", () => {
    const learned = [{ phrase: rulePhrase("Cà phê"), category: "other" }];
    expect(guessCategory("ca phe sáng", learned)).toBe("other");
  });
});
