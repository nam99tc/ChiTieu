import { memberFromToken } from "@/lib/auth";
import { nowVN, parseDay, todayVN } from "@/lib/date";
import { saveEntry } from "@/lib/expenses";

const reply = (text: string, status = 200) =>
  new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

// Called by the iPhone shortcut, which shows the plain-text reply as a notification.
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const user = memberFromToken(token);
  if (!user) return reply("Mã chưa đúng, lấy lại mã trong Sổ chi tiêu.", 401);
  const body = await req.json().catch(() => null);
  if (typeof body?.text !== "string") return reply("Chưa có nội dung.", 400);
  const result = await saveEntry(body.text, user, parseDay(todayVN())!, nowVN());
  if (!result.ok) return reply(result.error, 400);
  return reply(`Đã ghi ${result.count} khoản, ${result.total.toLocaleString("vi-VN")}đ`);
}
