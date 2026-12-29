import "server-only";
import { createHash } from "node:crypto";
import type { Expense } from "@prisma/client";
import type { Row } from "@/app/expense-row";
import { guessCategory } from "./categories";
import { dayKey, nowVN, parseDay, todayVN } from "./date";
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

/** Two phones may report the same transfer, or one phone may report it twice. */
export async function saveFromNotice(text: string, amount: number, paidBy: string): Promise<boolean> {
  const noticeHash = createHash("sha256").update(text.replace(/\s+/g, " ").trim()).digest("hex");
  const since = new Date(Date.now() - 10 * 60_000);
  if (await db.expense.findFirst({ where: { noticeHash, createdAt: { gte: since } } })) return false;
  await db.expense.create({
    data: { amount, note: "", category: null, paidBy, spentOn: parseDay(todayVN())!, spentTime: nowVN(), noticeHash },
  });
  return true;
}

/**
 * Replaces a bank payment with what it was spent on, possibly split into several items.
 * Returns null when the text is about something else, i.e. the totals differ.
 */
export async function describeNotice(id: string, text: string): Promise<{ error: string | null } | null> {
  const notice = await db.expense.findUnique({ where: { id } });
  const { items, errors } = parseEntry(text.slice(0, 5000));
  if (!notice || notice.note || errors.length) return null;
  if (items.reduce((t, i) => t + i.amount, 0) !== notice.amount) return null;
  if (items.some((i) => !i.note)) return { error: "Ghi thêm mua gì sau số tiền nhé." };
  const rules = await db.categoryRule.findMany();
  const { paidBy, spentOn, spentTime, noticeHash } = notice;
  const saved = await db.$transaction(async (tx) => {
    const { count } = await tx.expense.deleteMany({ where: { id, note: "" } });
    if (!count) return false;
    await tx.expense.createMany({
      data: items.map((i) => ({ ...i, paidBy, spentOn, spentTime, noticeHash, category: guessCategory(i.note, rules) })),
    });
    return true;
  });
  return { error: saved ? null : "Khoản này vừa được ghi trên máy khác rồi." };
}
