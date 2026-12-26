import { milestones } from "./schedule.js";
import { due as dueAmount } from "./measure.js";
import { date, addDays, iso, modes, id } from "./models.js";
export function plan(s, from, to) {
  date(from);
  date(to);
  if (to < from) throw Error("Invalid range");
  if ((date(to) - date(from)) / 86400000 > 366)
    throw Error("Plan at most 367 days");
  const p = s.profile;
  const factor = modes[p.mode];
  if (!factor) throw Error("Invalid mode");
  const tasks = [],
    warnings = [];
  const usage = new Map(),
    areaUsage = new Map();
  let spent = 0;
  const week = (d) => {
    const t = date(d);
    return addDays(d, -((t.getUTCDay() + 6) % 7));
  };
  const preserved = s.tasks.filter(
    (t) => t.date < from || t.date > to || t.status !== "planned" || t.notes,
  );
  for (const t of preserved) {
    if (t.extra) continue;
    const w = week(t.date);
    usage.set(w, (usage.get(w) || 0) + t.minutes);
    const k = w + ":" + t.areaId;
    areaUsage.set(k, (areaUsage.get(k) || 0) + t.minutes);
    if (t.date >= from && t.date <= to) spent += t.cost || 0;
  }
  for (const g of s.goals
    .filter(
      (g) => !g.archived && !s.areas.find((a) => a.id === g.areaId)?.hidden,
    )
    .sort((a, b) => b.priority - a.priority)) {
    const start = g.start > from ? g.start : from,
      end = g.end < to ? g.end : to;
    if (start > end) continue;
    const audit = s.audits
      .filter((a) => a.areaId === g.areaId && a.date <= from)
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    const cap = Math.floor((p.weeklyMinutes * factor * p.energy) / 10);
    const acap = audit
      ? Math.floor(
          ((audit.weeklyMinutes ?? p.weeklyMinutes) *
            factor *
            (audit.energy ?? p.energy)) /
            10,
        )
      : cap;
    let count = 0;
    const totalDays = Math.floor((date(g.end) - date(g.start)) / 86400000) + 1;
    const stepCount = g.steps.length || 1;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const offset = Math.floor((date(d) - date(g.start)) / 86400000);
      const weekday = offset % 7;
      const step = g.type === "milestone" ? milestones(g).get(d) : undefined;
      const quantity =
        g.type === "habit"
          ? dueAmount(g, d)
          : g.rule && g.type !== "milestone"
            ? Number(dueAmount(g, d) > 0)
            : 1;
      const due =
        g.type === "milestone"
          ? step != null
          : g.type === "habit" || g.rule
            ? quantity > 0
            : weekday === 0;
      if (!due) continue;
      if (preserved.some((t) => t.goalId === g.id && t.date === d)) continue;
      const w = week(d),
        k = w + ":" + g.areaId;
      const cost = g.cost;
      if (
        (usage.get(w) || 0) + g.minutes > cap ||
        (areaUsage.get(k) || 0) + g.minutes > acap ||
        (p.budget != null && spent + cost > p.budget) ||
        (audit?.budget != null &&
          [...preserved.filter((t) => t.date >= from && t.date <= to), ...tasks]
            .filter((t) => t.areaId === g.areaId)
            .reduce((n, t) => n + t.cost, 0) +
            cost >
            audit.budget)
      ) {
        count++;
        continue;
      }
      const fraction = Math.min(1, (offset + 1) / totalDays);
      tasks.push({
        quantity,
        id:
          s.tasks.find((t) => t.goalId === g.id && t.date === d && !t.extra)
            ?.id ?? id(),
        goalId: g.id,
        areaId: g.areaId,
        date: d,
        week: w,
        month: d.slice(0, 7),
        quarter: d.slice(0, 4) + "-Q" + Math.ceil(Number(d.slice(5, 7)) / 3),
        title: g.steps[step] ?? g.title,
        kind: g.type === "habit" ? "habit" : "task",
        minutes: g.minutes,
        cost,
        status: "planned",
        indicator: g.indicator,
        target:
          g.type === "numeric"
            ? g.current + (g.target - g.current) * fraction
            : null,
      });
      usage.set(w, (usage.get(w) || 0) + g.minutes);
      areaUsage.set(k, (areaUsage.get(k) || 0) + g.minutes);
      spent += cost;
    }
    if (count)
      warnings.push({
        goalId: g.id,
        unscheduled: count,
        reason: "capacity_or_budget",
      });
  }
  s.planRanges ??= [];
  const key = from + "_" + to;
  const existing = s.planRanges.find((r) => r.id === key);
  if (existing) existing.updated = new Date().toISOString();
  else
    s.planRanges.push({ id: key, from, to, updated: new Date().toISOString() });
  const range = s.planRanges.find((r) => r.id === key);
  Object.assign(range, {
    revision: (range.revision || 0) + 1,
    unscheduled: warnings.reduce((n, w) => n + w.unscheduled, 0),
    inferred: false,
    archived: false,
  });
  s.planWarnings = warnings;
  s.tasks = [...preserved, ...tasks].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const group = (key) =>
    Object.groupBy
      ? Object.groupBy(s.tasks, (t) => t[key])
      : s.tasks.reduce((a, t) => ((a[t[key]] ??= []).push(t), a), {});
  return {
    vision: s.vision,
    annualGoals: s.goals.filter((g) => g.start <= to && g.end >= from),
    quarters: group("quarter"),
    months: group("month"),
    weeks: group("week"),
    dailyHabits: s.tasks.filter((t) => t.kind === "habit"),
    warnings,
    tasks: s.tasks,
  };
}
