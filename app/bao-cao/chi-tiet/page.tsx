import Link from "next/link";
import ExpenseRow from "@/app/expense-row";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, itemOf } from "@/lib/categories";
import { todayVN } from "@/lib/date";
import { db } from "@/lib/db";
import { newestFirst, toRow } from "@/lib/expenses";
import { categoryOf, parsePeriod, periodLabel, periodRange, sum } from "@/lib/report";

type Params = Promise<Record<"ky" | "nhom" | "khoan", string | string[] | undefined>>;

export default async function DetailPage({ searchParams }: { searchParams: Params }) {
  await requireUser();
  const { ky, nhom, khoan } = await searchParams;
  const period = parsePeriod(ky, todayVN());
  const all = await db.expense.findMany({
    where: { spentOn: periodRange(period) },
    orderBy: newestFirst,
  });
  const rows = all.filter((e) => categoryOf(e) === nhom && itemOf(e.note).key === khoan);
  const category = CATEGORIES.find((c) => c.id === nhom);

  return (
    <>
      <header>
        <h1>{rows[0] ? itemOf(rows[0].note).label : "Chi tiết"}</h1>
        <Link href={`/bao-cao?ky=${period}`}>Về báo cáo</Link>
      </header>
      <section>
        <p className="hint center">{category && `${category.label} · `}{periodLabel(period)}</p>
        <p className="total">{sum(rows).toLocaleString("vi-VN")}đ</p>
        <ul>
          {rows.map((e) => <ExpenseRow key={e.id} row={toRow(e)} />)}
        </ul>
        {rows.length === 0 && <p className="hint center">Không còn khoản nào ở đây.</p>}
      </section>
    </>
  );
}
