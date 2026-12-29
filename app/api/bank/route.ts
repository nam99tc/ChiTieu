import { memberFromToken } from "@/lib/auth";
import { saveFromNotice } from "@/lib/expenses";
import { parseBankNotice } from "@/lib/parse";

const reply = (text: string, status = 200) =>
  new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

// Receives a bank app's notification text from an iPhone automation. The text itself is not stored.
export async function POST(req: Request) {
  const user = memberFromToken(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  if (!user) return reply("Mã chưa đúng, lấy lại mã trong Sổ chi tiêu.", 401);
  const body = await req.json().catch(() => null);
  if (typeof body?.text !== "string" || !body.text.trim()) return reply("Thông báo không có nội dung.", 400);
  const notice = parseBankNotice(body.text.slice(0, 2000));
  if (notice.kind === "in") return reply("Tiền vào, không ghi.");
  if (notice.kind === "unknown") return reply("Không thấy số tiền bị trừ trong thông báo.", 422);
  const saved = await saveFromNotice(body.text, notice.amount, user);
  return reply(saved ? `Đã ghi ${notice.amount.toLocaleString("vi-VN")}đ, mở sổ điền mua gì nhé.` : "Khoản này đã ghi rồi.");
}
