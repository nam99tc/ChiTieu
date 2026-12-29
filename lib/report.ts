import { CATEGORIES, itemOf } from "./categories";
import { dayKey, shiftMonth } from "./date";

export type Entry = { note: string; amount: number; category: string | null; paidBy: string; spentOn: Date };
export type ItemGroup = { key: string; label: string; total: number; count: number };
export type CategoryGroup = { id: string; label: string; color: string; total: number; items: ItemGroup[] };

export const parsePeriod = (value: unknown, today: string): string =>
  typeof value === "string" && /^20\d{2}(-(0[1-9]|1[0-2]))?$/.test(value) ? value : today.slice(0, 7);

export const shiftPeriod = (period: string, by: number) =>
  period.length === 4 ? String(Number(period) + by) : shiftMonth(period, by);

export const periodLabel = (period: string) =>
  period.length === 4 ? `Năm ${period}` : `Tháng ${Number(period.slice(5))}/${period.slice(0, 4)}`;

export function periodRange(period: string) {
  const start = (p: string) => new Date(p.length === 4 ? `${p}-01-01` : `${p}-01`);
  return { gte: start(period), lt: start(shiftPeriod(period, 1)) };
}

export const sum = (rows: { amount: number }[]) => rows.reduce((t, e) => t + e.amount, 0);

export const categoryOf = (e: { category: string | null }) => e.category ?? "other";

/** An unfinished period is compared with the same stretch of the previous one. */
export function comparable<T extends Entry>(previous: T[], period: string, today: string): T[] {
  if (!today.startsWith(period)) return previous;
  return previous.filter((e) => dayKey(e.spentOn).slice(period.length) <= today.slice(period.length));
}

export function groupEntries(entries: Entry[]): CategoryGroup[] {
  return CATEGORIES.map((c) => {
    const rows = entries.filter((e) => categoryOf(e) === c.id);
    const items = new Map<string, ItemGroup>();
    for (const e of rows) {
      const { key, label } = itemOf(e.note);
      const item = items.get(key) ?? { key, label, total: 0, count: 0 };
      item.total += e.amount;
      item.count += 1;
      items.set(key, item);
    }
    return { id: c.id, label: c.label, color: c.color, total: sum(rows), items: [...items.values()].sort((a, b) => b.total - a.total) };
  })
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
}
