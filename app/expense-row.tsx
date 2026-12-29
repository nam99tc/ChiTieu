"use client";
import { useRef, useState, useTransition } from "react";
import { CATEGORIES } from "@/lib/categories";
import { formatWhen } from "@/lib/date";
import Mic from "./mic";
import { deleteExpense, updateExpense } from "./actions";

export type Row = { id: string; note: string; amount: number; category: string | null; paidBy: string; day: string; time: string | null };

export default function ExpenseRow({ row, startOpen = false }: { row: Row; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const noteInput = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const cat = CATEGORIES.find((c) => c.id === row.category);

  const save = (form: FormData) =>
    start(async () => {
      try {
        const e = await updateExpense(row.id, {
          note: String(form.get("note")),
          amount: Number(form.get("amount")),
          day: String(form.get("day")),
          time: String(form.get("time")),
          category: String(form.get("category")),
        });
        setError(e);
        if (!e) setOpen(false);
      } catch {
        setError("Chưa lưu được, thử lại nhé.");
      }
    });

  const remove = () =>
    start(async () => {
      try { await deleteExpense(row.id); } catch { setError("Chưa xoá được, thử lại nhé."); }
    });

  return (
    <li className="expense">
      <button className="summary" aria-expanded={open} onClick={() => { setOpen(!open); setConfirming(false); }}>
        <i style={{ background: cat?.color ?? "transparent" }} />
        <span>{row.note || "Chưa ghi chú"}
          <small>{cat?.label ?? "Chưa rõ"} · {row.paidBy}</small>
          <small>{formatWhen(row.day, row.time)}</small>
        </span>
        <b>{row.amount.toLocaleString("vi-VN")}đ</b>
      </button>
      {open && (
        <form onSubmit={(e) => { e.preventDefault(); save(new FormData(e.currentTarget)); }}>
          <label className="field">{row.note ? "Ghi chú" : "Mua gì thế?"}<input ref={noteInput} name="note" defaultValue={row.note} maxLength={500} /></label>
          <Mic onKeyboard={() => noteInput.current?.focus()} onText={(said) => {
            if (noteInput.current) noteInput.current.value = `${noteInput.current.value.trimEnd()} ${said}`.trim();
          }} />
          <label className="field">Nhóm
            <select name="category" defaultValue={row.category ?? ""}>
              <option value="">Tự xếp theo ghi chú</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="field">Số tiền (đồng)<input name="amount" type="number" min={1} step={1} required defaultValue={row.amount} /></label>
          <div className="row when">
            <label className="field">Ngày<input name="day" type="date" required defaultValue={row.day} /></label>
            <label className="field">Giờ<input name="time" type="time" defaultValue={row.time ?? ""} /></label>
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="row">
            <button type="button" className="danger" disabled={pending} onClick={() => (confirming ? remove() : setConfirming(true))}>
              {confirming ? "Bấm lần nữa để xoá" : "Xoá"}
            </button>
            <button className="primary" disabled={pending}>Lưu</button>
          </div>
        </form>
      )}
    </li>
  );
}
