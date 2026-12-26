import { checkRule } from "./schedule.js";
import { cycles } from "./measure.js";
import { fresh, modes, statuses, date, number, text } from "./models.js";
import { themes } from "./translations.js";
import { hex } from "./extensions.js";
const KEY = "salamiyat.life.v1";
const req = (ok, msg) => {
  if (!ok) throw Error("Invalid " + msg);
};
const str = (x) => typeof x === "string";
const obj = (x) => x && typeof x === "object" && !Array.isArray(x);
const enumOf = (x, values) => values.includes(x);
const types = ["numeric", "qualitative", "habit", "milestone"];
const range = (x, min, max) =>
  typeof x === "number" && Number.isFinite(x) && x >= min && x <= max;
const budget = (x) => x === null || range(x, 0, 1e12);
export function validate(s) {
  req(obj(s) && s.version === 1 && obj(s.profile), "backup");
  req(
    s.onboarded === undefined || typeof s.onboarded === "boolean",
    "onboarding",
  );
  const p = s.profile;
  req(
    s.welcomeDraft === undefined ||
      (obj(s.welcomeDraft) &&
        str(s.welcomeDraft.name) &&
        Array.isArray(s.welcomeDraft.ids) &&
        s.welcomeDraft.ids.every(str) &&
        ["en", "ar"].includes(s.welcomeDraft.language)),
    "draft",
  );
  req(
    p.reminder === undefined ||
      (str(p.reminder) &&
        (!p.reminder || /^([01]\d|2[0-3]):[0-5]\d$/.test(p.reminder))),
    "reminder",
  );
  req(
    Object.hasOwn(modes, p.mode) &&
      enumOf(p.language, ["ar", "en"]) &&
      enumOf(p.appearance, ["light", "dark"]) &&
      Object.hasOwn(themes, p.theme) &&
      str(p.name) &&
      str(p.motivation) &&
      range(p.weeklyMinutes, 0, 10080) &&
      range(p.energy, 1, 10) &&
      budget(p.budget) &&
      obj(p.customColors) &&
      Object.keys(p.customColors).every(
        (k) => ["accent", "background"].includes(k) && hex(p.customColors[k]),
      ),
    "backup profile",
  );
  req(str(s.vision), "vision");
  for (const k of [
    "areas",
    "audits",
    "goals",
    "tasks",
    "reviews",
    "letters",
    "progressEntries",
    "planWarnings",
  ]) {
    if (["progressEntries", "planWarnings"].includes(k) && s[k] === undefined)
      continue;
    req(Array.isArray(s[k]) && s[k].every(obj), k);
    if (k !== "planWarnings")
      req(
        s[k].every((x) => str(x.id) && x.id.length) &&
          new Set(s[k].map((x) => x.id)).size === s[k].length,
        k + " IDs",
      );
  }
  const hasArea = (k) => s.areas.some((a) => a.id === k);
  const hasGoal = (k) => s.goals.some((g) => g.id === k);
  for (const a of s.areas)
    req(
      (a.key === null || fresh().areas.some((x) => x.key === a.key)) &&
        str(a.label) &&
        (a.key !== null || a.label.trim()),
      "area",
    );
  if (s.goalDraft !== undefined)
    req(
      obj(s.goalDraft) &&
        Object.values(s.goalDraft).every(
          (a) => Array.isArray(a) && a.every(str),
        ),
      "goal draft",
    );
  if (s.paused !== undefined) req(typeof s.paused === "boolean", "pause");
  for (const g of s.goals) {
    checkRule(g, s.goals);
    req(
      hasArea(g.areaId) &&
        date(g.start) <= date(g.end) &&
        enumOf(g.type, types) &&
        str(g.title) &&
        g.title.trim() &&
        str(g.indicator) &&
        g.indicator.trim() &&
        range(g.minutes, 1, 1440) &&
        range(g.cost, 0, 1e12) &&
        Number.isInteger(g.priority) &&
        range(g.priority, 1, 3) &&
        Number.isInteger(g.frequency) &&
        range(g.frequency, 1, 1000000) &&
        (g.cycle === undefined || cycles.includes(g.cycle)) &&
        (g.unit === undefined || (str(g.unit) && g.unit.length <= 300)) &&
        Array.isArray(g.steps) &&
        g.steps.every((x) => str(x) && x.trim()) &&
        str(g.resources) &&
        str(g.challenges) &&
        (g.archived === undefined || typeof g.archived === "boolean"),
      "goal",
    );
    if (g.type === "milestone")
      req(
        g.steps.length <= (date(g.end) - date(g.start)) / 86400000 + 1,
        "milestone steps",
      );
    if (g.type === "numeric")
      req(
        range(g.current, -1e12, 1e12) &&
          range(g.target, -1e12, 1e12) &&
          g.current !== g.target,
        "numeric goal",
      );
    else
      req(
        (str(g.current) || Number.isFinite(g.current)) &&
          (str(g.target) || Number.isFinite(g.target)),
        "goal values",
      );
  }
  req(
    new Set(s.tasks.map((t) => JSON.stringify([t.goalId, t.date]))).size ===
      s.tasks.length,
    "duplicate task occurrence",
  );
  for (const t of s.tasks) {
    date(t.date);
    date(t.week);
    req(
      (t.extra === undefined || typeof t.extra === "boolean") &&
        (t.amount === undefined || range(t.amount, 0, 1e12)) &&
        (t.quantity === undefined ||
          (Number.isInteger(t.quantity) && range(t.quantity, 1, 1000000))) &&
        hasGoal(t.goalId) &&
        hasArea(t.areaId) &&
        enumOf(t.status, ["planned", ...statuses]) &&
        range(t.minutes, 1, 1440) &&
        range(t.cost, 0, 1e12) &&
        enumOf(t.kind, ["task", "habit"]) &&
        str(t.title) &&
        str(t.indicator) &&
        t.month === t.date.slice(0, 7) &&
        t.quarter ===
          t.date.slice(0, 4) +
            "-Q" +
            Math.ceil(Number(t.date.slice(5, 7)) / 3) &&
        (t.notes === undefined || str(t.notes)) &&
        (t.target === null || Number.isFinite(t.target)),
      "task",
    );
  }
  for (const a of s.audits) {
    date(a.date);
    req(
      hasArea(a.areaId) &&
        range(a.current, 1, 10) &&
        ["satisfaction", "importance", "energy"].every(
          (k) => a[k] === null || range(a[k], 1, 10),
        ) &&
        (a.weeklyMinutes === null || range(a.weeklyMinutes, 0, 10080)) &&
        budget(a.budget) &&
        ["challenges", "improvements", "resources"].every((k) => str(a[k])),
      "audit",
    );
  }
  for (const a of s.areas)
    req(
      (a.hidden === undefined || typeof a.hidden === "boolean") &&
        (a.draft === undefined ||
          (obj(a.draft) && Object.values(a.draft).every(str))),
      "area settings",
    );
  for (const r of s.reviews)
    req(
      (r.results === undefined ||
        (Array.isArray(r.results) &&
          r.results.every(
            (x) =>
              obj(x) &&
              str(x.title) &&
              str(x.unit) &&
              Number.isFinite(x.target) &&
              (x.actual === null || Number.isFinite(x.actual)) &&
              (x.percent === null || range(x.percent, 0, 100)) &&
              Number.isInteger(x.scheduled),
          ))) &&
        enumOf(r.period, [
          "daily",
          "weekly",
          "monthly",
          "quarterly",
          "annual",
        ]) &&
        date(r.from) <= date(r.to) &&
        str(r.notes) &&
        obj(r.counts) &&
        statuses.every(
          (k) => Number.isInteger(r.counts[k]) && r.counts[k] >= 0,
        ) &&
        Number.isInteger(r.unreported) &&
        r.unreported >= 0 &&
        (r.completion === null || range(r.completion, 0, 100)),
      "review",
    );
  for (const l of s.letters) {
    date(l.openOn);
    req(str(l.body) && l.body.trim(), "letter");
  }
  req(
    new Set(
      (s.progressEntries ?? []).map((x) => JSON.stringify([x.goalId, x.date])),
    ).size === (s.progressEntries ?? []).length,
    "duplicate measurement",
  );
  for (const x of s.progressEntries ?? []) {
    date(x.date);
    req(
      hasGoal(x.goalId) &&
        Number.isFinite(x.value) &&
        range(x.percent, 0, 100) &&
        str(x.notes),
      "progress",
    );
  }
  for (const w of s.planWarnings ?? [])
    req(
      hasGoal(w.goalId) &&
        Number.isInteger(w.unscheduled) &&
        w.unscheduled > 0 &&
        w.reason === "capacity_or_budget",
      "warning",
    );
  if (s.planRanges !== undefined) {
    req(Array.isArray(s.planRanges), "plan ranges");
    const keys = new Set();
    for (const r of s.planRanges) {
      req(
        obj(r) &&
          date(r.from) <= date(r.to) &&
          r.id === r.from + "_" + r.to &&
          !keys.has(r.id) &&
          str(r.updated) &&
          [r.inferred, r.archived].every(
            (b) => b === undefined || typeof b === "boolean",
          ) &&
          [r.revision, r.unscheduled].every(
            (v) => v === undefined || (Number.isSafeInteger(v) && v >= 0),
          ),
        "plan range",
      );
      keys.add(r.id);
    }
  }
  if (s.reminders !== undefined) {
    req(obj(s.reminders), "reminders");
    for (const [k, r] of Object.entries(s.reminders))
      req(
        [
          "morning",
          "evening",
          "goal",
          "habit",
          "weekly",
          "monthly",
          "quarterly",
          "annual",
          "backup",
        ].includes(k) &&
          obj(r) &&
          typeof r.enabled === "boolean" &&
          /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) &&
          Number.isInteger(r.weekday) &&
          r.weekday >= 0 &&
          r.weekday <= 6,
        "reminder rule",
      );
  }
  if (s.reminderDelivered !== undefined)
    req(
      obj(s.reminderDelivered) &&
        Object.values(s.reminderDelivered).every((x) => date(x)),
      "delivery",
    );
  if (s.planRanges === undefined && s.tasks.some((t) => !t.extra)) {
    const days = s.tasks
        .filter((t) => !t.extra)
        .map((t) => t.date)
        .sort(),
      from = days[0],
      to = days.at(-1);
    s.planRanges = [
      { from, to, id: from + "_" + to, updated: "", inferred: true },
    ];
  }
  return s;
}
export const backup = (s) => JSON.stringify(validate(s), null, 2);
export const restore = (raw) => validate(JSON.parse(raw));

export function storage(adapter = globalThis.localStorage) {
  return {
    load: () => {
      const raw = adapter.getItem(KEY);
      return raw === null ? fresh() : restore(raw);
    },
    save: (s) => adapter.setItem(KEY, backup(s)),
    restore: (raw) => {
      const s = restore(raw);
      adapter.setItem(KEY, backup(s));
      return s;
    },
    clear: () => adapter.removeItem(KEY),
  };
}
