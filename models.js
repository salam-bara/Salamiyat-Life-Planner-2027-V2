export const areas = [
  "health",
  "mental",
  "spiritual",
  "finance",
  "career",
  "learning",
  "relationships",
  "home",
  "selfcare",
  "travel",
  "hobbies",
];
export const modes = { gentle: 0.5, balanced: 0.75, ambitious: 1 };
export const statuses = [
  "completed",
  "partial",
  "postponed",
  "rest",
  "modified",
  "cancelled",
];
export const id = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function date(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s))
    throw Error("Invalid date");
  const d = new Date(s + "T00:00:00Z");
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== s)
    throw Error("Invalid date");
  return d;
}
export const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (s, n) => iso(new Date(+date(s) + n * 86400000));
export const number = (v, min, max) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw Error("Invalid number");
  return v;
};
export const text = (v) => {
  if (typeof v !== "string" || !v.trim()) throw Error("Required text");
  return v.trim();
};
export const fresh = () => ({
  version: 1,
  onboarded: false,
  profile: {
    name: "",
    language: "en",
    motivation: "",
    appearance: "light",
    theme: "lavender",
    customColors: {},
    mode: "balanced",
    weeklyMinutes: 180,
    energy: 5,
    budget: null,
  },
  areas: areas.map((key) => ({ id: key, key, label: "" })),
  audits: [],
  goals: [],
  tasks: [],
  reviews: [],
  letters: [],
  vision: "",
  progressEntries: [],
  planWarnings: [],
});
