import ExerciseData from "./ExerciseData.mjs";
import ExerciseDetails from "./ExerciseDetails.mjs";
import ExerciseList from "./ExerciseList.mjs";
import Routine, { CURRENT_KEY } from "./Routine.mjs";
import { debounce, loadHeaderFooter, qs, showToast, updateRoutineCount } from "./utils.mjs";

const data = new ExerciseData();
const list = new ExerciseList(qs("#exercise-list"), qs("#status"));
const routine = new Routine();
const details = new ExerciseDetails(qs("#details"), { onAdd: addToRoutine });
const form = qs("#filters");
const search = qs("#search");
const muscle = qs("#muscle");
const equipment = qs("#equipment");
const shown = new Map(); // exercises on screen, by id
let currentRequest;

function refreshRoutineState() {
  updateRoutineCount(routine.count);
  for (const button of document.querySelectorAll('#exercise-list [data-action="add"]')) {
    const added = routine.has(Number(button.dataset.id));
    button.textContent = added ? "Added ✓" : "Add";
    button.classList.toggle("added", added);
  }
  details.markAdded((id) => routine.has(id));
}

function addToRoutine(exercise) {
  if (!exercise) return;
  if (routine.add(exercise)) {
    showToast(`${exercise.name} added to your routine.`);
  } else {
    showToast(`${exercise.name} is already in your routine.`);
  }
  refreshRoutineState();
}

function render(exercises, options) {
  shown.clear();
  for (const exercise of exercises) shown.set(exercise.id, exercise);
  list.render(exercises, options);
  refreshRoutineState();
}

async function showExercises() {
  // Cancel the older request so slow results cannot replace newer ones.
  currentRequest?.abort();
  const request = new AbortController();
  currentRequest = request;

  const filters = {
    term: search.value.trim(),
    muscle: muscle.value,
    equipment: equipment.value,
  };
  list.showLoading();

  try {
    const { exercises, hasMore } = await data.getExercises(filters, request.signal);
    if (!request.signal.aborted) render(exercises, { hasMore });
  } catch (error) {
    if (request.signal.aborted) return;
    console.error(error);
    try {
      const exercises = await data.getFallback(filters);
      if (!request.signal.aborted) render(exercises, { isFallback: true });
    } catch {
      list.showError("Exercises could not be loaded. Check your connection and try again.");
    }
  }
}

async function fillSelect(select, getOptions) {
  try {
    const options = await getOptions();
    options.sort((a, b) => a.name.localeCompare(b.name));
    select.append(...options.map(({ id, name }) => new Option(name, id)));
  } catch (error) {
    console.error(error);
    select.disabled = true;
  }
}

// One listener handles the Details and Add buttons on every card.
qs("#exercise-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const exercise = shown.get(Number(button.dataset.id));
  if (button.dataset.action === "details") {
    details.open(exercise);
    refreshRoutineState();
  } else {
    addToRoutine(exercise);
  }
});

// Keep this tab in step when the routine changes in another tab.
window.addEventListener("storage", (event) => {
  if (event.key !== CURRENT_KEY) return;
  routine.reload();
  refreshRoutineState();
});

const searchWhenTypingStops = debounce(showExercises);
search.addEventListener("input", searchWhenTypingStops);
muscle.addEventListener("change", showExercises);
equipment.addEventListener("change", showExercises);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  showExercises();
});
// The reset event fires before the fields clear, so wait one tick.
form.addEventListener("reset", () => setTimeout(showExercises));

loadHeaderFooter().then(() => updateRoutineCount(routine.count));
fillSelect(muscle, () => data.getMuscles());
fillSelect(equipment, () => data.getEquipment());
showExercises();
