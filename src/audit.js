import { id, date, number, text } from "./models.js";
export function addArea(s, label) {
  const a = { id: id(), key: null, label: text(label) };
  s.areas.push(a);
  return a;
}
export function removeArea(s, areaId) {
  if (s.goals.some((g) => g.areaId === areaId))
    throw Error("Remove or reassign goals first");
  if (s.tasks.some((t) => t.areaId === areaId))
    throw Error("Area has task history");
  s.areas = s.areas.filter((a) => a.id !== areaId);
  s.audits = s.audits.filter((a) => a.areaId !== areaId);
}
export function audit(s, areaId, input) {
  if (!s.areas.some((a) => a.id === areaId)) throw Error("Unknown area");
  date(input.date);
  const a = {
    id: id(),
    areaId,
    date: input.date,
    current: number(input.current, 1, 10),
    satisfaction:
      input.satisfaction == null ? null : number(input.satisfaction, 1, 10),
    importance:
      input.importance == null ? null : number(input.importance, 1, 10),
    energy: input.energy == null ? null : number(input.energy, 1, 10),
    weeklyMinutes:
      input.weeklyMinutes == null
        ? null
        : number(input.weeklyMinutes, 0, 10080),
    budget: input.budget == null ? null : number(input.budget, 0, 1e12),
    challenges: String(input.challenges ?? ""),
    improvements: String(input.improvements ?? ""),
    resources: String(input.resources ?? ""),
  };
  s.audits.push(a);
  return a;
}
export function wheel(s, asOf = "9999-12-31") {
  return s.areas
    .filter((a) => !a.hidden)
    .map((a) => {
      const latest = s.audits
        .filter((x) => x.areaId === a.id && x.date <= asOf)
        .reverse()
        .sort((a, b) => b.date.localeCompare(a.date))
        .at(0);
      return {
        areaId: a.id,
        current: latest?.current ?? null,
        satisfaction: latest?.satisfaction ?? null,
      };
    });
}
