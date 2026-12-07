import { getLocal, setLocal } from "./utils.mjs";

export const CURRENT_KEY = "repbuilder:current";
export const LIMITS = {
  sets: { min: 1, max: 10, label: "Sets" },
  reps: { min: 1, max: 50, label: "Reps" },
  rest: { min: 0, max: 600, label: "Rest" },
};
const DEFAULTS = { sets: 3, reps: 10, rest: 60 };

// Returns a whole number inside the field's limits, or null if not a number.
export function clampField(field, value) {
  const number = Math.round(Number(value));
  if (value === "" || !Number.isFinite(number)) return null;
  const { min, max } = LIMITS[field];
  return Math.min(max, Math.max(min, number));
}

// Rebuild items from storage so damaged data cannot break the page.
export function normalizeItems(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  return items
    .filter((item) => Number.isInteger(item?.id) && typeof item.name === "string" && item.name)
    .filter((item) => !seen.has(item.id) && seen.add(item.id))
    .map((item) => ({
      id: item.id,
      name: item.name,
      muscles: Array.isArray(item.muscles) ? item.muscles.filter((m) => typeof m === "string") : [],
      sets: clampField("sets", item.sets) ?? DEFAULTS.sets,
      reps: clampField("reps", item.reps) ?? DEFAULTS.reps,
      rest: clampField("rest", item.rest) ?? DEFAULTS.rest,
    }));
}

export default class Routine {
  constructor() {
    this.reload();
  }

  reload() {
    const saved = getLocal(CURRENT_KEY, {});
    this.name = typeof saved.name === "string" ? saved.name : "";
    this.items = normalizeItems(saved.items);
  }

  save() {
    return setLocal(CURRENT_KEY, { name: this.name, items: this.items });
  }

  get count() {
    return this.items.length;
  }

  has(id) {
    return this.items.some((item) => item.id === id);
  }

  // Returns false when the exercise is already in the routine.
  add(exercise) {
    if (this.has(exercise.id)) return false;
    this.items.push({
      id: exercise.id,
      name: exercise.name,
      muscles: exercise.muscles.map((muscle) => muscle.name),
      ...DEFAULTS,
    });
    this.save();
    return true;
  }

  remove(id) {
    this.items = this.items.filter((item) => item.id !== id);
    this.save();
  }

  // step is -1 (up) or 1 (down). Returns false at the top or bottom.
  move(id, step) {
    const from = this.items.findIndex((item) => item.id === id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= this.items.length) return false;
    [this.items[from], this.items[to]] = [this.items[to], this.items[from]];
    this.save();
    return true;
  }

  // Returns the stored value, or null when the input was not a number.
  update(id, field, value) {
    const item = this.items.find((entry) => entry.id === id);
    const clean = clampField(field, value);
    if (!item || clean === null) return null;
    item[field] = clean;
    this.save();
    return clean;
  }

  setName(name) {
    this.name = name;
    this.save();
  }

  replace({ name, items }) {
    this.name = name;
    this.items = normalizeItems(items);
    this.save();
  }

  clear() {
    this.replace({ name: "", items: [] });
  }
}
