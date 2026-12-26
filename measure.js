import { date, iso, addDays, id } from "./models.js";
export const cycles = ["daily", "weekly", "monthly", "quarterly", "annual"];
export function bounds(period, day) {
  const d = date(day),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  if (period === "daily") return [day, day];
  if (period === "weekly") {
    const a = addDays(day, -((d.getUTCDay() + 6) % 7));
    return [a, addDays(a, 6)];
  }
  const n = period === "annual" ? 12 : period === "quarterly" ? 3 : 1,
    a = m - (m % n);
  return [
    iso(new Date(Date.UTC(y, a, 1))),
    iso(new Date(Date.UTC(y, a + n, 0))),
  ];
}
import { dates, milestones } from "./schedule.js";
const periods = new WeakMap();
export function clearSchedule(g) {
  periods.delete(g);
}
export function due(g, d) {
  if (d < g.start || d > g.end) return 0;
  const [a, b] =
    g.type === "habit" || g.rule
      ? bounds(g.cycle ?? "weekly", d)
      : [g.start, g.end];
  const n =
    g.type === "habit" || g.rule
      ? g.frequency
      : g.type === "milestone"
        ? g.steps.length || 1
        : 1;
  const first = a < g.start ? g.start : a,
    last = b > g.end ? g.end : b;
  if (g.rule) {
    if (!periods.has(g)) periods.set(g, new Map());
    const ranges = periods.get(g);
    if (!ranges.has(first)) ranges.set(first, dates(g, first, last));
    const list = ranges.get(first),
      j = list.indexOf(d);
    return j < 0
      ? 0
      : Math.ceil((n * (j + 1)) / list.length) -
          Math.ceil((n * j) / list.length);
  }
  const days = (date(last) - date(first)) / 86400000 + 1,
    i = (date(d) - date(first)) / 86400000;
  if (g.type !== "habit")
    return Math.floor((n * (i + 1)) / days) - Math.floor((n * i) / days);
  return Math.ceil((n * (i + 1)) / days) - Math.ceil((n * i) / days);
}
export const credit = (t) =>
  t.amount ??
  (t.status === "completed"
    ? (t.quantity ?? 1)
    : t.status === "partial"
      ? (t.quantity ?? 1) / 2
      : 0);
export function logActual(s, g, day, value, notes) {
  date(day);
  if (
    g.archived ||
    day < g.start ||
    day > g.end ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1e12
  )
    throw Error("Invalid range");
  if (
    g.type === "milestone" &&
    (!milestones(g).has(day) || ![0, 1].includes(value))
  )
    throw Error("Invalid milestone");
  if (g.type === "qualitative" && ![0, 1].includes(value))
    throw Error("Invalid range");
  let t = s.tasks.find((t) => t.goalId === g.id && t.date === day);
  if (!t) {
    t = {
      id: id(),
      goalId: g.id,
      areaId: g.areaId,
      date: day,
      week: bounds("weekly", day)[0],
      month: day.slice(0, 7),
      quarter: day.slice(0, 4) + "-Q" + Math.ceil(+day.slice(5, 7) / 3),
      title: g.title,
      kind: g.type === "habit" ? "habit" : "task",
      minutes: g.minutes,
      cost: 0,
      indicator: g.indicator,
      target: null,
      extra: true,
    };
    s.tasks.push(t);
  }
  if (g.type === "milestone")
    t.title = g.steps[milestones(g).get(day)] ?? g.title;
  t.amount = value;
  t.notes = notes;
  t.status =
    value === 0 ? "rest" : value < (t.quantity ?? 1) ? "partial" : "completed";
}
export function summary(s, g, from, to) {
  const a = from < g.start ? g.start : from,
    b = to > g.end ? g.end : to;
  if (a > b) return null;
  const tasks = s.tasks.filter(
    (t) =>
      t.goalId === g.id &&
      t.date >= (g.type === "habit" ? a : g.start) &&
      t.date <= b,
  );
  const base = {
    title: g.title,
    unit: g.unit || "",
    scheduled: tasks.filter((t) => !t.extra && t.date >= a).length,
    archived: !!g.archived,
  };
  if (g.type === "numeric") {
    const x = (s.progressEntries ?? [])
      .filter((x) => x.goalId === g.id && x.date <= b)
      .reverse()
      .sort((u, v) => v.date.localeCompare(u.date))[0];
    return {
      ...base,
      observed: x?.date ?? null,
      target: g.target,
      actual: x?.value ?? null,
      percent: x?.percent ?? null,
    };
  }
  let target = 0;
  if (g.type === "habit") {
    for (let d = a; ; d = addDays(d, 1)) {
      target += due(g, d);
      if (d === b) break;
    }
  } else target = g.type === "milestone" ? g.steps.length || 1 : 1;
  if (g.type !== "habit") {
    const done = tasks.filter((t) => t.status === "completed");
    const actual =
      g.type === "qualitative"
        ? Number(done.length > 0)
        : new Set(
            done.map((t) => milestones(g).get(t.date)).filter((i) => i != null),
          ).size;
    return { ...base, target, actual, percent: (100 * actual) / target };
  }
  const total = tasks.reduce((n, t) => n + credit(t), 0),
    actual = g.type === "habit" ? total : Math.min(target, total);
  return {
    ...base,
    target,
    actual,
    percent: target ? Math.min(100, (100 * actual) / target) : null,
  };
}
