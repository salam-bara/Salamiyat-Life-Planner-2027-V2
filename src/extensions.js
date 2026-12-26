import { clearSchedule } from "./measure.js";
import { clearMilestones, checkRule } from "./schedule.js";
import { id, date, number, text, modes } from "./models.js";
import { themes } from "./translations.js";
import { goal, progress } from "./goals.js";
export const hex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export function settings(s, p) {
  const n = { ...s.profile, ...p };
  if (
    !["en", "ar"].includes(n.language) ||
    !["light", "dark"].includes(n.appearance) ||
    !Object.hasOwn(modes, n.mode) ||
    !Object.hasOwn(themes, n.theme)
  )
    throw Error("Invalid settings");
  for (const k of ["name", "motivation"])
    if (typeof n[k] !== "string") throw Error("Invalid text");
  number(n.weeklyMinutes, 0, 10080);
  number(n.energy, 1, 10);
  if (n.budget !== null) number(n.budget, 0, 1e12);
  if (
    !n.customColors ||
    typeof n.customColors !== "object" ||
    Array.isArray(n.customColors) ||
    Object.keys(n.customColors).some(
      (k) => !["accent", "background"].includes(k) || !hex(n.customColors[k]),
    )
  )
    throw Error("Invalid colours");
  s.profile = n;
  return n;
}
export const hasHistory = (s, key) =>
  s.tasks.some(
    (t) => t.goalId === key && (t.status !== "planned" || t.notes),
  ) || (s.progressEntries ?? []).some((x) => x.goalId === key);
export function editGoal(s, key, input) {
  const g = s.goals.find((g) => g.id === key);
  if (!g) throw Error("Unknown goal");
  const temp = { ...s, goals: s.goals.slice() };
  const next = goal(temp, input);
  if (
    hasHistory(s, key) &&
    [
      "start",
      "end",
      "areaId",
      "type",
      "frequency",
      "cycle",
      "unit",
      "current",
      "target",
      "steps",
      "indicator",
    ].some(
      (k) =>
        JSON.stringify(next[k]) !==
        JSON.stringify(g[k] ?? (k === "cycle" ? "weekly" : "")),
    )
  )
    throw Error("History locked");
  if (
    hasHistory(s, key) &&
    ["habit", "milestone"].includes(g.type) &&
    JSON.stringify(
      next.rule ?? { once: "", days: [], months: [], quarters: [] },
    ) !==
      JSON.stringify(g.rule ?? { once: "", days: [], months: [], quarters: [] })
  )
    throw Error("History locked");
  s.tasks = s.tasks.filter(
    (t) => t.goalId !== key || t.status !== "planned" || t.notes,
  );
  s.planWarnings = (s.planWarnings ?? []).filter((w) => w.goalId !== key);
  Object.assign(g, next, { id: key });
  clearSchedule(g);
  clearMilestones(g);
  for (const child of s.goals.filter(
    (v) => v.parentGoalId === key || v.id === key,
  ))
    checkRule(child, s.goals);
  return g;
}
export function deleteGoal(s, key) {
  if (s.goals.some((g) => g.parentGoalId === key))
    throw Error("Invalid parent");
  if (
    s.tasks.some(
      (t) => t.goalId === key && (t.status !== "planned" || t.notes),
    ) ||
    (s.progressEntries ?? []).some((p) => p.goalId === key)
  )
    throw Error("Goal has history; archive it instead");
  s.goals = s.goals.filter((g) => g.id !== key);
  s.tasks = s.tasks.filter((t) => t.goalId !== key);
  s.planWarnings = (s.planWarnings ?? []).filter((w) => w.goalId !== key);
}
export function archiveGoal(s, key, archived = true) {
  const g = s.goals.find((g) => g.id === key);
  if (!g) throw Error("Unknown goal");
  g.archived = archived;
  if (archived)
    s.tasks = s.tasks.filter(
      (t) => t.goalId !== key || t.status !== "planned" || t.notes,
    );
  s.planWarnings = (s.planWarnings ?? []).filter((w) => w.goalId !== key);
}
export function logProgress(s, key, value, day, notes = "") {
  date(day);
  const g = s.goals.find((g) => g.id === key);
  if (!g) throw Error("Unknown goal");
  if (g.archived || day < g.start || day > g.end) throw Error("Invalid range");
  const percent = progress(g, value);
  if (percent === null) throw Error("Invalid progress");
  const p = {
    id: id(),
    goalId: key,
    value,
    percent,
    date: day,
    notes: String(notes),
  };
  s.progressEntries = (s.progressEntries ?? []).filter(
    (x) => x.goalId !== key || x.date !== day,
  );
  s.progressEntries.push(p);
  return p;
}
export function latestProgress(s, key) {
  return (
    (s.progressEntries ?? [])
      .filter((p) => p.goalId === key)
      .slice()
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null
  );
}
export function setVision(s, value) {
  if (typeof value !== "string") throw Error("Invalid vision");
  s.vision = value;
}
export function renameArea(s, key, label) {
  const a = s.areas.find((a) => a.id === key);
  if (!a) throw Error("Unknown area");
  a.label = text(label);
}
export function removeProgress(s, key) {
  s.progressEntries = (s.progressEntries ?? []).filter((p) => p.id !== key);
}
