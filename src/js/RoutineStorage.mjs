import { normalizeItems } from "./Routine.mjs";
import { getLocal, setLocal } from "./utils.mjs";

const SAVED_KEY = "repbuilder:saved";
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function getSavedRoutines() {
  const saved = getLocal(SAVED_KEY, []);
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((routine) => typeof routine?.name === "string" && routine.name.trim())
    .map((routine) => ({
      name: routine.name.trim(),
      items: normalizeItems(routine.items),
      savedAt: typeof routine.savedAt === "string" ? routine.savedAt : "",
    }));
}

export function findRoutine(name) {
  return getSavedRoutines().find((routine) => sameName(routine.name, name));
}

// Saving with an existing name replaces that routine. Returns false if storage failed.
export function saveRoutine(name, items) {
  const others = getSavedRoutines().filter((routine) => !sameName(routine.name, name));
  const routine = { name: name.trim(), items, savedAt: new Date().toISOString() };
  return setLocal(SAVED_KEY, [routine, ...others]);
}

export function deleteRoutine(name) {
  const remaining = getSavedRoutines().filter((routine) => !sameName(routine.name, name));
  return setLocal(SAVED_KEY, remaining);
}
