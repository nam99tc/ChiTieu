import "server-only";
import type { Expense } from "@prisma/client";
import type { Row } from "@/app/expense-row";
import { guessCategory } from "./categories";
import { dayKey } from "./date";
import { db } from "./db";
import { parseEntry } from "./parse";

export type SaveResult = { ok: true; count: number; total: number } | { ok: false; error: string };

export async function saveEntry(text: string, paidBy: string, spentOn: Date, spentTime: string | null): Promise<SaveResult> {
  const { items, errors } = parseEntry(text.slice(0, 5000));
  if (errors.length) return { ok: false, error: `Chưa thấy số tiền ở: ${errors.join(", ")}` };
  if (!items.length) return { ok: false, error: "Chưa có khoản nào." };
  const rules = await db.categoryRule.findMany();
  await db.expense.createMany({
    data: items.map((i) => ({ ...i, paidBy, spentOn, spentTime, category: guessCategory(i.note, rules) })),
  });
  return { ok: true, count: items.length, total: items.reduce((t, i) => t + i.amount, 0) };
}

export const newestFirst = [
  { spentOn: "desc" as const },
  { spentTime: { sort: "desc" as const, nulls: "last" as const } },
  { createdAt: "desc" as const },
];

export const toRow = (e: Expense): Row => ({
  id: e.id, note: e.note, amount: e.amount, category: e.category, paidBy: e.paidBy, day: dayKey(e.spentOn), time: e.spentTime,
});
