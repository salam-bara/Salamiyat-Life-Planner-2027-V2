import { date, addDays } from "./models.js";
export function checkRule(g, goals) {
  if (g.parentGoalId != null && typeof g.parentGoalId !== "string")
    throw Error("Invalid parent");
  if (g.parentGoalId) {
    const p = goals.find((x) => x.id === g.parentGoalId);
    if (
      !p ||
      p === g ||
      p.parentGoalId ||
      p.areaId !== g.areaId ||
      goals.some((x) => x.parentGoalId === g.id)
    )
      throw Error("Invalid parent");
  }
  if (!g.rule) return;
  for (const [key, min, max] of [
    ["days", 0, 6],
    ["months", 1, 12],
    ["quarters", 1, 4],
  ]) {
    const a = g.rule[key];
    if (
      !Array.isArray(a) ||
      a.some((v) => !Number.isInteger(v) || v < min || v > max) ||
      new Set(a).size !== a.length
    )
      throw Error("Invalid schedule");
  }
  if (g.rule.once && (date(g.rule.once) < date(g.start) || g.rule.once > g.end))
    throw Error("Invalid schedule");
  if (g.type === "milestone" && milestones(g).size < (g.steps.length || 1))
    throw Error("Invalid schedule");
}
const matches = (a, v) => !a.length || a.includes(v);
export function eligible(g, d) {
  const r = g.rule,
    m = +d.slice(5, 7);
  return (
    !r ||
    ((!r.once || d === r.once) &&
      matches(r.days, date(d).getUTCDay()) &&
      matches(r.months, m) &&
      matches(r.quarters, Math.ceil(m / 3)))
  );
}
export function dates(g, a, b) {
  const out = [];
  for (let d = a; d <= b; d = addDays(d, 1)) if (eligible(g, d)) out.push(d);
  return out;
}
const cache = new WeakMap();
export function clearMilestones(g) {
  cache.delete(g);
}
export function milestones(g) {
  if (!cache.has(g)) {
    const all = dates(g, g.start, g.end),
      n = g.steps.length || 1;
    cache.set(
      g,
      new Map(
        Array.from({ length: n }, (_, i) => [
          all[Math.ceil((all.length * (i + 1)) / n) - 1],
          i,
        ]).filter(([d]) => d),
      ),
    );
  }
  return cache.get(g);
}
