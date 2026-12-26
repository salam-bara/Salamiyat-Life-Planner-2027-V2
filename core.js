import { summary } from "./measure.js";
export * from "./measure.js";
export * from "./schedule.js";
export * from "./extensions.js";
export * from "./models.js";
export * from "./audit.js";
export * from "./goals.js";
export * from "./planner.js";
export * from "./storage.js";
export * from "./translations.js";
import { id, date, statuses, text, modes } from "./models.js";
export function setMode(s, mode) {
  if (!Object.hasOwn(modes, mode)) throw Error("Invalid mode");
  s.profile.mode = mode;
}
export function record(s, taskId, status, notes = "") {
  if (!statuses.includes(status)) throw Error("Invalid status");
  const t = s.tasks.find((t) => t.id === taskId);
  if (!t) throw Error("Unknown task");
  delete t.amount;
  Object.assign(t, { status, notes: String(notes) });
  return t;
}
export function review(s, period, from, to, notes = "") {
  if (
    !["daily", "weekly", "monthly", "quarterly", "annual"].includes(period) ||
    date(from) > date(to)
  )
    throw Error("Invalid review");
  const tasks = s.tasks.filter(
    (t) => !t.extra && t.date >= from && t.date <= to,
  );
  const counts = Object.fromEntries(
    statuses.map((k) => [k, tasks.filter((t) => t.status === k).length]),
  );
  const denominator = tasks.length;
  if ((date(to) - date(from)) / 86400000 > 3660) throw Error("Invalid range");
  const r = {
    results: s.goals
      .map((g) => summary(s, g, from, to))
      .filter((x) => x && (!x.archived || x.actual || x.scheduled)),
    id: id(),
    period,
    from,
    to,
    notes: String(notes),
    counts,
    unreported: tasks.filter((t) => t.status === "planned").length,
    completion: denominator
      ? (100 * (counts.completed + 0.5 * counts.partial)) / denominator
      : null,
  };
  s.reviews.push(r);
  return r;
}
export function letter(s, body, openOn) {
  date(openOn);
  const l = { id: id(), body: text(body), openOn };
  s.letters.push(l);
  return l.id;
}
export function readLetter(s, key, today) {
  date(today);
  const l = s.letters.find((l) => l.id === key);
  return l && today >= l.openOn ? l.body : null;
}
