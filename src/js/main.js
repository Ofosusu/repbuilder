import ExerciseData from "./ExerciseData.mjs";
import ExerciseList from "./ExerciseList.mjs";
import { debounce, loadHeaderFooter, qs } from "./utils.mjs";

const data = new ExerciseData();
const list = new ExerciseList(qs("#exercise-list"), qs("#status"));
const form = qs("#filters");
const search = qs("#search");
const muscle = qs("#muscle");
const equipment = qs("#equipment");
let currentRequest;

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
    if (!request.signal.aborted) list.render(exercises, { hasMore });
  } catch (error) {
    if (request.signal.aborted) return;
    console.error(error);
    try {
      const exercises = await data.getFallback(filters);
      if (!request.signal.aborted) list.render(exercises, { isFallback: true });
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

loadHeaderFooter();
fillSelect(muscle, () => data.getMuscles());
fillSelect(equipment, () => data.getEquipment());
showExercises();
