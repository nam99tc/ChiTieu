"use client";
import { useState } from "react";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

type Slice = { id: string; label: string; color: string; total: number };

export function CategoryDonut({ slices }: { slices: Slice[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const total = slices.reduce((t, s) => t + s.total, 0);
  const current = slices.find((s) => s.id === picked);
  const R = 76;
  const round = 2 * Math.PI * R;
  let start = 0;

  return (
    <div className="donut">
      <svg viewBox="0 0 200 200" role="img" aria-label={slices.map((s) => `${s.label} ${Math.round((s.total / total) * 100)}%`).join(", ")}>
        {slices.map((s) => {
          const length = (s.total / total) * round;
          const offset = -start;
          start += length;
          const visible = slices.length > 1 ? Math.max(length - 2, 0.5) : length;
          return (
            <circle key={s.id} cx="100" cy="100" r={R} fill="none" strokeWidth={picked === s.id ? 34 : 28}
              style={{ stroke: s.color }} strokeDasharray={`${visible} ${round - visible}`} strokeDashoffset={offset}
              transform="rotate(-90 100 100)" onClick={() => setPicked(picked === s.id ? null : s.id)}>
              <title>{`${s.label}: ${vnd(s.total)}`}</title>
            </circle>
          );
        })}
      </svg>
      <p aria-live="polite">
        <small>{current?.label ?? "Tổng"}</small>
        <b>{vnd(current?.total ?? total)}</b>
        {current && <small>{Math.round((current.total / total) * 100)}%</small>}
      </p>
    </div>
  );
}

export function DayBars({ days, month }: { days: number[]; month: number }) {
  const peak = Math.max(...days);
  const [picked, setPicked] = useState(days.indexOf(peak));
  return (
    <>
      <p className="hint" aria-live="polite">
        Ngày {picked + 1}/{month}: <b>{vnd(days[picked])}</b>{days[picked] === peak && ", cao nhất tháng"}
      </p>
      <div className="chart days" style={{ gridTemplateColumns: `repeat(${days.length}, 1fr)` }}>
        {days.map((total, i) => (
          <button key={i} title={`Ngày ${i + 1}: ${vnd(total)}`} aria-label={`Ngày ${i + 1}: ${vnd(total)}`}
            aria-pressed={i === picked} onClick={() => setPicked(i)}>
            <span><i style={{ height: `${(total / peak) * 100}%` }} /></span>
            <em>{i === 0 || (i + 1) % 5 === 0 ? i + 1 : ""}</em>
          </button>
        ))}
      </div>
    </>
  );
}
