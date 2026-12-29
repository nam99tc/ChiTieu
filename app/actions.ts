"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, members, requireUser, startSession } from "@/lib/auth";
import { isCategory, rulePhrase } from "@/lib/categories";
import { isTime, nowVN, parseDay, todayVN } from "@/lib/date";
import { db } from "@/lib/db";
import { saveEntry } from "@/lib/expenses";
import { MAX_AMOUNT } from "@/lib/parse";

export async function login(_: string, form: FormData): Promise<string> {
  const user = String(form.get("user") ?? "");
  if (!members().includes(user) || !checkPassword(String(form.get("password") ?? ""))) {
    await new Promise((r) => setTimeout(r, 1000));
    return "Sai mật khẩu, thử lại nhé.";
  }
  await startSession(user);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function addExpenses(text: string, day: string, time: string): Promise<string | null> {
  const paidBy = await requireUser();
  const spentOn = parseDay(day);
  if (!spentOn) return "Ngày chưa đúng.";
  if (time && !isTime(time)) return "Giờ chưa đúng.";
  const result = await saveEntry(text, paidBy, spentOn, time || (day === todayVN() ? nowVN() : null));
  if (!result.ok) return result.error;
  revalidatePath("/", "layout");
  return null;
}

export async function updateExpense(
  id: string,
  input: { note: string; amount: number; day: string; time: string; category: string },
): Promise<string | null> {
  await requireUser();
  const spentOn = parseDay(input.day);
  const note = input.note.trim().slice(0, 500);
  const category = input.category || null;
  if (!spentOn) return "Ngày chưa đúng.";
  if (input.time && !isTime(input.time)) return "Giờ chưa đúng.";
  if (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > MAX_AMOUNT) return "Số tiền chưa đúng.";
  if (category && !isCategory(category)) return "Nhóm chưa đúng.";

  const before = await db.expense.findUnique({ where: { id } });
  if (!before) return "Khoản này đã bị xoá.";
  await db.expense.update({ where: { id }, data: { note, amount: input.amount, spentOn, spentTime: input.time || null, category } });

  const phrase = rulePhrase(note);
  if (category && phrase && category !== before.category) {
    await db.categoryRule.upsert({ where: { phrase }, create: { phrase, category }, update: { category } });
  }
  revalidatePath("/", "layout");
  return null;
}

export async function deleteExpense(id: string) {
  await requireUser();
  await db.expense.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
}
