import { describe, expect, it } from "vitest";
import { itemOf } from "./categories";
import { comparable, groupEntries, parsePeriod, periodRange, shiftPeriod } from "./report";

const entry = (note: string, amount: number, category: string | null, day = "2026-12-01") =>
  ({ note, amount, category, paidBy: "Vợ", spentOn: new Date(day) });

describe("itemOf", () => {
  it.each([
    ["caphe", "cà phê sáng", "đi cafe với bạn", "uống Ca Phe"],
    ["đi bigC", "BigC", "big c mua đồ", "winmart"],
    ["xăng", "đổ xăng", "xang xe"],
    ["mua gấu bông", "gau bong", "Gấu bông"],
  ])("groups %s with its variants", (...notes) => {
    expect(new Set(notes.map((n) => itemOf(n).key)).size).toBe(1);
  });

  it("keeps different things apart", () => {
    expect(itemOf("cà phê").key).not.toBe(itemOf("trà sữa").key);
    expect(itemOf("gấu bông").key).not.toBe(itemOf("cây cảnh").key);
  });
});

describe("report", () => {
  it("totals items and puts entries without a category under other", () => {
    const groups = groupEntries([entry("caphe", 30, "food"), entry("cà phê", 20, "food"), entry("", 10, null)]);
    expect(groups.map((g) => [g.id, g.total])).toEqual([["food", 50], ["other", 10]]);
    expect(groups[0].items).toEqual([{ key: "ca phe", label: "Cà phê", total: 50, count: 2 }]);
  });

  it("handles month and year periods", () => {
    expect(parsePeriod("2026-13", "2026-12-29")).toBe("2026-12");
    expect(shiftPeriod("2026-12", 1)).toBe("2027-01");
    expect(shiftPeriod("2026", -1)).toBe("2025");
    expect(periodRange("2026").lt.toISOString().slice(0, 10)).toBe("2027-01-01");
  });

  it("compares an unfinished month up to the same day only", () => {
    const prev = [entry("a", 1, null, "2026-11-10"), entry("b", 2, null, "2026-11-25")];
    expect(comparable(prev, "2026-12", "2026-12-15")).toHaveLength(1);
    expect(comparable(prev, "2026-12", "2027-01-02")).toHaveLength(2);
  });
});
