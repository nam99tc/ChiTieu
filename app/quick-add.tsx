"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Row } from "./expense-row";
import { CATEGORIES, guessCategory, type Rule } from "@/lib/categories";
import { formatWhen } from "@/lib/date";
import { parseEntry } from "@/lib/parse";
import { addExpenses } from "./actions";

const prefill = (notice: Row | null) => (notice ? `${notice.amount.toLocaleString("vi-VN")}đ ` : "");

/** `notice` is a payment the bank reported that nobody has described yet. */
export default function QuickAdd({ today, rules, notice }: { today: string; rules: Rule[]; notice: Row | null }) {
  const [text, setText] = useState(() => prefill(notice));
  const [day, setDay] = useState(today);
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();
  const { items, errors } = parseEntry(text);
  const filled = useRef(prefill(notice));
  const doneId = useRef<string | null>(null);

  // A payment can arrive while the page is open: fill the box, but never over something being typed.
  useEffect(() => {
    if (notice && notice.id === doneId.current) return;
    const next = prefill(notice);
    const previous = filled.current;
    filled.current = next;
    setText((t) => (t.trim() === "" || t === previous ? next : t));
  }, [notice?.id, round]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () =>
    start(async () => {
      try {
        const e = await addExpenses(text, day, day === today ? "" : time, notice?.id ?? null);
        setError(e);
        if (!e) {
          // A different total means this was another purchase, so the bank amount is still waiting.
          if (notice && items.reduce((t, i) => t + i.amount, 0) === notice.amount) doneId.current = notice.id;
          setText(""); setDay(today); setTime("");
          setRound((n) => n + 1);
        }
      } catch {
        setError("Chưa lưu được, kiểm tra mạng rồi bấm lại nhé.");
      }
    });

  return (
    <section className="add">
      <label className="field">Vừa chi gì?
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="caphe 100k, mua đậu 10k" autoCapitalize="none" maxLength={5000} />
      </label>
      {notice && <p className="hint">Ngân hàng trừ {notice.amount.toLocaleString("vi-VN")}đ, {formatWhen(notice.day, notice.time)}. Ghi thêm mua gì sau số tiền nhé.</p>}
      {!text && !notice && <p className="hint">Chưa nhớ là khoản gì thì gõ mỗi số tiền, bổ sung sau.</p>}
      {items.length > 0 && (
        <ul className="preview" aria-live="polite">
          {items.map((i, n) => {
            const id = guessCategory(i.note, rules);
            return (
              <li key={n}>
                <span>{i.note || "Chưa ghi chú"} <small>{CATEGORIES.find((c) => c.id === id)?.label ?? "Chưa rõ"}</small></span>
                <b>{i.amount.toLocaleString("vi-VN")}đ</b>
              </li>
            );
          })}
        </ul>
      )}
      {errors.length > 0 && <p className="hint">Chưa thấy số tiền: {errors.join(", ")}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {day !== today && (
        <label className="field">Lúc mấy giờ? Không nhớ thì để trống
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      )}
      <div className="row when">
        <input type="date" aria-label="Ngày chi" value={day} max={today} onChange={(e) => setDay(e.target.value)} />
        <button className="primary" onClick={save} disabled={pending || !items.length || errors.length > 0}>
          {pending ? "Đang lưu…" : items.length > 1 ? `Lưu ${items.length} khoản` : "Lưu"}
        </button>
      </div>
    </section>
  );
}
