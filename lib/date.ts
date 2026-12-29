export const todayVN = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

export function parseDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && dayKey(d) === value ? d : null;
}

export const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

export const nowVN = () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }).format(new Date());

export const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const formatWhen = (day: string, time: string | null) =>
  `${day.split("-").reverse().join("/")}${time ? ` ${time}` : ", chưa rõ giờ"}`;
