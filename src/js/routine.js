import Routine, { CURRENT_KEY, LIMITS } from "./Routine.mjs";
import { deleteRoutine, findRoutine, getSavedRoutines, saveRoutine } from "./RoutineStorage.mjs";
import { escapeHtml, loadHeaderFooter, qs, showToast, updateRoutineCount } from "./utils.mjs";

const routine = new Routine();
const list = qs("#routine-list");
const savedList = qs("#saved-list");
const nameInput = qs("#routine-name");
const status = qs("#routine-status");

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

const field = (item, key, unit = "") => {
  const { min, max, label } = LIMITS[key];
  return `<label>${label}${unit}
    <input type="number" inputmode="numeric" min="${min}" max="${max}" step="1"
      data-field="${key}" value="${item[key]}" />
  </label>`;
};

function itemTemplate(item, index, total) {
  const name = escapeHtml(item.name);
  return `<li class="routine-item" data-id="${item.id}">
    <div class="item-head">
      <span class="item-number" aria-hidden="true">${index + 1}</span>
      <h3>${name}</h3>
    </div>
    <ul class="tags">${item.muscles.map((m) => `<li class="muscle">${escapeHtml(m)}</li>`).join("")}</ul>
    <div class="item-fields">
      ${field(item, "sets")}
      ${field(item, "reps")}
      ${field(item, "rest", " (sec)")}
    </div>
    <div class="item-actions">
      <button type="button" class="secondary" data-move="-1" aria-label="Move ${name} up" ${index === 0 ? "disabled" : ""}>Up</button>
      <button type="button" class="secondary" data-move="1" aria-label="Move ${name} down" ${index === total - 1 ? "disabled" : ""}>Down</button>
      <button type="button" class="danger" data-remove aria-label="Remove ${name}">Remove</button>
    </div>
  </li>`;
}

function renderRoutine() {
  nameInput.value = routine.name;
  list.innerHTML = routine.items.map((item, i) => itemTemplate(item, i, routine.count)).join("");
  if (!routine.count) {
    list.innerHTML = `<li class="empty">Your routine is empty. <a href="/">Browse exercises</a> and select Add.</li>`;
  }
  updateRoutineCount(routine.count);
}

function renderSaved() {
  const saved = getSavedRoutines();
  savedList.innerHTML = saved.length
    ? saved
        .map(
          (r) => `<li>
            <div><strong>${escapeHtml(r.name)}</strong>
              <span>${r.items.length} exercise${r.items.length === 1 ? "" : "s"}</span></div>
            <div class="saved-actions">
              <button type="button" class="secondary" data-load="${escapeHtml(r.name)}">Load</button>
              <button type="button" class="danger" data-delete="${escapeHtml(r.name)}">Delete</button>
            </div>
          </li>`,
        )
        .join("")
    : "<li class=\"empty\">No saved routines yet.</li>";
}

// Editing sets, reps, or rest. "change" fires when the field loses focus or Enter is pressed.
list.addEventListener("change", (event) => {
  const input = event.target.closest("[data-field]");
  if (!input) return;
  const id = Number(input.closest("[data-id]").dataset.id);
  const key = input.dataset.field;
  const { min, max, label } = LIMITS[key];
  const stored = routine.update(id, key, input.value);
  const previous = routine.items.find((item) => item.id === id)?.[key];
  if (stored === null) {
    input.value = previous;
    setStatus(`${label} must be a number from ${min} to ${max}.`, true);
  } else if (String(stored) !== input.value) {
    input.value = stored;
    setStatus(`${label} must be from ${min} to ${max}, so it was set to ${stored}.`, true);
  } else {
    setStatus("");
  }
});

list.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const id = Number(button.closest("[data-id]").dataset.id);
  if (button.hasAttribute("data-remove")) {
    const { name } = routine.items.find((item) => item.id === id);
    routine.remove(id);
    renderRoutine();
    showToast(`${name} removed.`);
    return;
  }
  const step = Number(button.dataset.move);
  if (routine.move(id, step)) {
    renderRoutine();
    // Keep keyboard focus on the exercise that moved.
    const moved = list.querySelector(`[data-id="${id}"]`);
    const same = moved.querySelector(`[data-move="${step}"]`);
    (same.disabled ? moved.querySelector(`[data-move="${-step}"]`) : same).focus();
  }
});

nameInput.addEventListener("input", () => routine.setName(nameInput.value));

qs("#save-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    setStatus("Give your routine a name before saving it.", true);
    nameInput.focus();
    return;
  }
  if (!routine.count) {
    setStatus("Add at least one exercise before saving.", true);
    return;
  }
  if (findRoutine(name) && !confirm(`Replace the saved routine "${name}"?`)) return;
  if (!saveRoutine(name, routine.items)) {
    setStatus("The routine could not be saved. Your browser storage may be full or blocked.", true);
    return;
  }
  routine.setName(name);
  setStatus("");
  renderSaved();
  showToast(`"${name}" saved.`);
});

savedList.addEventListener("click", (event) => {
  const load = event.target.closest("[data-load]");
  const remove = event.target.closest("[data-delete]");
  if (load) {
    const saved = findRoutine(load.dataset.load);
    if (!saved) return renderSaved();
    if (routine.count && !confirm(`Replace your current routine with "${saved.name}"?`)) return;
    routine.replace(saved);
    renderRoutine();
    setStatus("");
    showToast(`"${saved.name}" loaded.`);
  } else if (remove) {
    const name = remove.dataset.delete;
    if (!confirm(`Delete the saved routine "${name}"? This cannot be undone.`)) return;
    deleteRoutine(name);
    renderSaved();
    showToast(`"${name}" deleted.`);
  }
});

qs("#new-routine").addEventListener("click", () => {
  if (routine.count && !confirm("Clear the current routine? Saved routines are kept.")) return;
  routine.clear();
  renderRoutine();
  setStatus("");
});

window.addEventListener("storage", (event) => {
  if (event.key === CURRENT_KEY) {
    routine.reload();
    renderRoutine();
  } else {
    renderSaved();
  }
});

loadHeaderFooter().then(() => updateRoutineCount(routine.count));
renderRoutine();
renderSaved();
