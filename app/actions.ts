"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, isConfigured, members, requireUser, startSession } from "@/lib/auth";
import { guessCategory, isCategory, rulePhrase } from "@/lib/categories";
import { isTime, nowVN, parseDay, todayVN } from "@/lib/date";
import { db } from "@/lib/db";
import { describeNotice, saveEntry } from "@/lib/expenses";
import { MAX_AMOUNT } from "@/lib/parse";

const MAX_FAILURES = 20;

export async function login(_: string, form: FormData): Promise<string> {
  if (!isConfigured()) return "Web thiếu APP_PASSWORD, hoặc SESSION_SECRET chưa đủ 32 ký tự.";
  const user = String(form.get("user") ?? "");

  // Recorded before checking, so parallel guesses cannot slip past the limit.
  const attempt = await db.loginFailure.create({ data: {} });
  const recent = await db.loginFailure.count({ where: { at: { gte: new Date(Date.now() - 864e5) } } });
  if (recent > MAX_FAILURES) {
    await db.loginFailure.deleteMany({ where: { id: attempt.id } });
    return "Nhập sai quá nhiều lần, thử lại sau 24 giờ nhé.";
  }
  if (!members().includes(user)) return "Tên không khớp, tải lại trang rồi thử lại nhé.";
  const password = String(form.get("password") ?? "");
  if (!checkPassword(password)) {
    // Lengths only, to spot a wrong value in the hosting settings without logging it.
    console.warn(`Login failed: typed ${password.trim().length} characters, APP_PASSWORD has ${process.env.APP_PASSWORD?.trim().length}`);
    return "Sai mật khẩu, thử lại nhé.";
  }
  await db.loginFailure.deleteMany();
  await startSession(user);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function addExpenses(text: string, day: string, time: string, noticeId: string | null): Promise<string | null> {
  const paidBy = await requireUser();
  const spentOn = parseDay(day);
  if (!spentOn) return "Ngày chưa đúng.";
  if (time && !isTime(time)) return "Giờ chưa đúng.";
  if (noticeId) {
    const handled = await describeNotice(noticeId, text);
    if (handled) {
      revalidatePath("/", "layout");
      return handled.error;
    }
  }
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
  const category = input.category || guessCategory(note, await db.categoryRule.findMany());
  if (!spentOn) return "Ngày chưa đúng.";
  if (input.time && !isTime(input.time)) return "Giờ chưa đúng.";
  if (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > MAX_AMOUNT) return "Số tiền chưa đúng.";
  if (category && !isCategory(category)) return "Nhóm chưa đúng.";

  const before = await db.expense.findUnique({ where: { id } });
  if (!before) return "Khoản này đã bị xoá.";
  await db.expense.update({ where: { id }, data: { note, amount: input.amount, spentOn, spentTime: input.time || null, category } });

  const phrase = rulePhrase(note);
  if (input.category && category && phrase && category !== before.category) {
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
