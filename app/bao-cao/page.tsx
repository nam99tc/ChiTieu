import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { dayKey, todayVN } from "@/lib/date";
import { db } from "@/lib/db";
import { comparable, groupEntries, parsePeriod, periodLabel, periodRange, shiftPeriod, sum } from "@/lib/report";
import { CategoryDonut, DayBars } from "./charts";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ ky?: string | string[] }> }) {
  await requireUser();
  const today = todayVN();
  const period = parsePeriod((await searchParams).ky, today);
  const yearly = period.length === 4;
  const previous = shiftPeriod(period, -1);

  const [entries, before] = await Promise.all([
    db.expense.findMany({ where: { spentOn: periodRange(period) } }),
    db.expense.findMany({ where: { spentOn: periodRange(previous) } }),
  ]);
  const total = sum(entries);
  const groups = groupEntries(entries);
  const compared = sum(comparable(before, period, today));
  const diff = total - compared;
  const people = [...new Set(entries.map((e) => e.paidBy))]
    .map((name) => ({ name, total: sum(entries.filter((e) => e.paidBy === name)) }))
    .sort((a, b) => b.total - a.total);

  const months = yearly
    ? Array.from({ length: 12 }, (_, i) => {
        const id = `${period}-${String(i + 1).padStart(2, "0")}`;
        return { id, n: i + 1, total: sum(entries.filter((e) => dayKey(e.spentOn).startsWith(id))) };
      })
    : [];
  const active = months.filter((m) => m.total > 0);
  const peak = Math.max(1, ...months.map((m) => m.total));
  const days = yearly ? [] : Array.from({ length: (periodRange(period).lt.getTime() - periodRange(period).gte.getTime()) / 864e5 }, () => 0);
  if (!yearly) for (const e of entries) days[e.spentOn.getUTCDate() - 1] += e.amount;
  // Fixed category order keeps neighbouring slice colours easy to tell apart.
  const slices = CATEGORIES.flatMap((c) => groups.filter((g) => g.id === c.id));
  const sameYear = today.startsWith(period.slice(0, 4));

  return (
    <>
      <header><h1>Báo cáo</h1><Link href="/">Về sổ</Link></header>

      <div className="tabs">
        <Link href={`/bao-cao?ky=${yearly ? (sameYear ? today.slice(0, 7) : `${period}-12`) : period}`} aria-current={!yearly ? "page" : undefined}>Tháng</Link>
        <Link href={`/bao-cao?ky=${period.slice(0, 4)}`} aria-current={yearly ? "page" : undefined}>Năm</Link>
      </div>

      <section>
        <nav>
          <Link href={`/bao-cao?ky=${previous}`} aria-label={periodLabel(previous)}>‹</Link>
          <h2>{periodLabel(period)}</h2>
          <Link href={`/bao-cao?ky=${shiftPeriod(period, 1)}`} aria-label={periodLabel(shiftPeriod(period, 1))}>›</Link>
        </nav>
        <p className="total">{vnd(total)}</p>
        {compared > 0 && total > 0 && (
          <p className="hint center">
            {diff === 0 ? "Bằng" : `${diff > 0 ? "Nhiều hơn" : "Ít hơn"} ${vnd(Math.abs(diff))} so với`}{" "}
            {periodLabel(previous).toLowerCase()}{today.startsWith(period) && ", tính tới cùng ngày"}
          </p>
        )}
        {active.length > 1 && <p className="hint center">Trung bình {vnd(Math.round(total / active.length))} mỗi tháng có chi</p>}
      </section>

      {entries.length === 0 && <p className="hint center">Chưa ghi khoản nào.</p>}

      {yearly && total > 0 && (
        <section>
          <h2>Từng tháng</h2>
          <div className="chart">
            {months.map((m) => (
              <Link key={m.id} href={`/bao-cao?ky=${m.id}`} title={`Tháng ${m.n}: ${vnd(m.total)}`} aria-label={`Tháng ${m.n}: ${vnd(m.total)}`}>
                <span><i style={{ height: `${(m.total / peak) * 100}%` }} /></span>{m.n}
              </Link>
            ))}
          </div>
          <ul className="list">
            {active.map((m) => (
              <li key={m.id}><Link href={`/bao-cao?ky=${m.id}`}><span>Tháng {m.n}</span><b>{vnd(m.total)}</b></Link></li>
            ))}
          </ul>
        </section>
      )}

      {!yearly && total > 0 && (
        <section>
          <h2>Từng ngày</h2>
          <DayBars key={period} days={days} month={Number(period.slice(5))} />
        </section>
      )}

      {groups.length > 0 && (
        <section>
          <h2>Theo khoản</h2>
          <CategoryDonut key={period} slices={slices.map(({ id, label, color, total }) => ({ id, label, color, total }))} />
          {groups.map((g) => (
            <details key={g.id} className="group">
              <summary>
                <span><i style={{ background: g.color }} />{g.label} <small>{Math.round((g.total / total) * 100)}%</small></span><b>{vnd(g.total)}</b>
                <div><div style={{ width: `${(g.total / total) * 100}%`, background: g.color }} /></div>
              </summary>
              <ul className="list">
                {g.items.map((i) => (
                  <li key={i.key}>
                    <Link href={`/bao-cao/chi-tiet?${new URLSearchParams({ ky: period, nhom: g.id, khoan: i.key })}`}>
                      <span>{i.label}<small>{i.count} lần</small></span><b>{vnd(i.total)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </section>
      )}

      {people.length > 1 && (
        <section>
          <h2>Ai chi</h2>
          <ul className="list">{people.map((p) => <li key={p.name}><div><span>{p.name}</span><b>{vnd(p.total)}</b></div></li>)}</ul>
        </section>
      )}
    </>
  );
}
