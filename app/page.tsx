import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { dayKey, shiftMonth, todayVN } from "@/lib/date";
import { db } from "@/lib/db";
import { newestFirst, toRow } from "@/lib/expenses";
import { logout } from "./actions";
import ExpenseRow from "./expense-row";
import KeepFresh from "./keep-fresh";
import QuickAdd from "./quick-add";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

export default async function Home({ searchParams }: { searchParams: Promise<{ m?: string | string[] }> }) {
  const user = await requireUser();
  const { m } = await searchParams;
  const today = todayVN();
  const month = typeof m === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(m) ? m : today.slice(0, 7);

  const [expenses, unclear, rules] = await Promise.all([
    db.expense.findMany({
      where: { spentOn: { gte: new Date(`${month}-01`), lt: new Date(`${shiftMonth(month, 1)}-01`) } },
      orderBy: newestFirst,
    }),
    db.expense.findMany({ where: { category: null }, orderBy: newestFirst }),
    db.categoryRule.findMany(),
  ]);
  const notice = unclear
    .filter((e) => e.noticeHash && !e.note && e.paidBy === user)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  const others = unclear.filter((e) => e !== notice);
  const sum = (rows: typeof expenses) => rows.reduce((t, e) => t + e.amount, 0);
  const total = sum(expenses);
  const groups = [...CATEGORIES, { id: null, label: "Chưa rõ", color: "#a8ada6" }]
    .map((c) => ({ ...c, total: sum(expenses.filter((e) => e.category === c.id)) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  const days = [...new Set(expenses.map((e) => dayKey(e.spentOn)))];

  return (
    <>
      <KeepFresh />
      <header>
        <h1>Sổ chi tiêu</h1>
        <form action={logout}><button className="link">{user} · Thoát</button></form>
      </header>

      <QuickAdd key={today} today={today} rules={rules} notice={notice ? toRow(notice) : null} />

      {others.length > 0 && (
        <section className="unclear">
          <h2>Còn {others.length} khoản chưa rõ</h2>
          <ul>{others.map((e) => <ExpenseRow key={e.id} row={toRow(e)} />)}</ul>
        </section>
      )}

      <Link className="tip" href={`/bao-cao?ky=${month}`}>Xem báo cáo tháng, năm</Link>
      <Link className="tip" href="/iphone">Tự mở sổ khi đóng app ngân hàng: cài cho iPhone</Link>

      <section>
        <nav>
          <Link href={`/?m=${shiftMonth(month, -1)}`} aria-label="Tháng trước">‹</Link>
          <h2>Tháng {Number(month.slice(5))}/{month.slice(0, 4)}</h2>
          <Link href={`/?m=${shiftMonth(month, 1)}`} aria-label="Tháng sau">›</Link>
        </nav>
        <p className="total">{vnd(total)}</p>
        <ul className="groups">
          {groups.map((g) => (
            <li key={g.label}>
              <span>{g.label}</span><b>{vnd(g.total)}</b>
              <div><div style={{ width: `${(g.total / total) * 100}%`, background: g.color }} /></div>
            </li>
          ))}
        </ul>
      </section>

      {days.length === 0 && <p className="hint">Tháng này chưa ghi khoản nào.</p>}
      {days.map((d) => {
        const rows = expenses.filter((e) => dayKey(e.spentOn) === d);
        return (
          <section key={d}>
            <h3><span>{d === today ? "Hôm nay" : `${d.slice(8)}/${d.slice(5, 7)}`}</span><span>{vnd(sum(rows))}</span></h3>
            <ul>{rows.map((e) => <ExpenseRow key={e.id} row={toRow(e)} />)}</ul>
          </section>
        );
      })}
    </>
  );
}
