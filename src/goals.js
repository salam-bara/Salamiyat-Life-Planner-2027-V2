import { checkRule } from "./schedule.js";
import { cycles } from "./measure.js";
import { id, date, number, text } from "./models.js";
export function goal(s, x) {
  if (!s.areas.some((a) => a.id === x.areaId)) throw Error("Unknown area");
  if (!["numeric", "qualitative", "habit", "milestone"].includes(x.type))
    throw Error("Invalid type");
  if (date(x.end) < date(x.start)) throw Error("Invalid range");
  const g = {
    id: id(),
    areaId: x.areaId,
    title: text(x.title),
    type: x.type,
    start: x.start,
    end: x.end,
    priority: number(x.priority, 1, 3),
    current: x.current ?? "",
    target: x.target ?? "",
    indicator: text(x.indicator),
    resources: String(x.resources ?? ""),
    challenges: String(x.challenges ?? ""),
    minutes: number(x.minutes ?? 30, 1, 1440),
    cost: number(x.cost ?? 0, 0, 1e12),
    cycle: x.cycle ?? "weekly",
    unit: String(x.unit ?? "").trim(),
    frequency: number(x.frequency ?? 1, 1, 1000000),
    steps: (x.steps ?? []).map(text),
  };
  if (
    !cycles.includes(g.cycle) ||
    g.unit.length > 300 ||
    !Number.isInteger(g.frequency) ||
    !Number.isInteger(g.priority)
  )
    throw Error("Invalid frequency or priority");
  if (
    g.type === "milestone" &&
    g.steps.length > (date(g.end) - date(g.start)) / 86400000 + 1
  )
    throw Error("Too many milestone steps for date range");
  if (g.type === "numeric") {
    number(g.current, -1e12, 1e12);
    number(g.target, -1e12, 1e12);
    if (g.current === g.target) throw Error("Target equals baseline");
  }
  g.parentGoalId = x.parentGoalId || null;
  g.rule = x.rule ?? null;
  checkRule(g, s.goals);
  s.goals.push(g);
  return g;
}
export function progress(g, value) {
  if (value == null) return null;
  if (g.type === "numeric")
    return Math.max(
      0,
      Math.min(
        100,
        (100 * (number(value, -1e12, 1e12) - g.current)) /
          (g.target - g.current),
      ),
    );
  return number(value, 0, 100);
}
