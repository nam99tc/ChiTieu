"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { CATEGORIES, guessCategory, type Rule } from "@/lib/categories";
import { parseEntry } from "@/lib/parse";
import Mic from "./mic";
import { addExpenses } from "./actions";

export default function QuickAdd({ today, rules, amount }: { today: string; rules: Rule[]; amount: number | null }) {
  const [text, setText] = useState(amount ? `${amount.toLocaleString("vi-VN")}đ ` : "");
  const [day, setDay] = useState(today);
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { items, errors } = parseEntry(text);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!amount || !input.current) return;
    input.current.focus();
    input.current.setSelectionRange(input.current.value.length, input.current.value.length);
  }, [amount]);

  const save = () =>
    start(async () => {
      try {
        const e = await addExpenses(text, day, day === today ? "" : time);
        setError(e);
        if (!e) {
          // Otherwise a reload would offer the same amount again.
          if (amount) window.history.replaceState(null, "", "/");
          setText(""); setDay(today); setTime(""); }
      } catch {
        setError("Chưa lưu được, kiểm tra mạng rồi bấm lại nhé.");
      }
    });

  return (
    <section className="add">
      <label className="field">Vừa chi gì?
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="caphe 100k, mua đậu 10k" ref={input} autoCapitalize="none" maxLength={5000} />
      </label>
      <Mic onText={(said) => setText((t) => `${t.trimEnd()} ${said}`.trim())} onKeyboard={() => input.current?.focus()} />
      {!text && <p className="hint">Chưa nhớ là khoản gì thì gõ mỗi số tiền, bổ sung sau.</p>}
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
