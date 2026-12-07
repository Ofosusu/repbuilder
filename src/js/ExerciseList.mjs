import { escapeHtml } from "./utils.mjs";

const tag = (item, type) => `<li class="${type}">${escapeHtml(item.name)}</li>`;

function cardTemplate(exercise) {
  const image = exercise.image
    ? `<img src="${escapeHtml(exercise.image)}" alt="${escapeHtml(exercise.name)}" loading="lazy" />`
    : `<img class="placeholder" src="/images/logo.svg" alt="" />`;
  return `<li class="card">
    ${image}
    <div class="card-body">
      <h2>${escapeHtml(exercise.name)}</h2>
      <p>${escapeHtml(exercise.category)}</p>
      <ul class="tags">
        ${exercise.muscles.map((item) => tag(item, "muscle")).join("")}
        ${exercise.equipment.map((item) => tag(item, "equipment")).join("")}
      </ul>
      <div class="card-actions">
        <button type="button" class="secondary" data-action="details" data-id="${exercise.id}">Details</button>
        <button type="button" data-action="add" data-id="${exercise.id}">Add</button>
      </div>
    </div>
  </li>`;
}

export default class ExerciseList {
  constructor(listElement, statusElement) {
    this.list = listElement;
    this.status = statusElement;
  }

  setStatus(message, isError = false) {
    this.status.textContent = message;
    this.status.classList.toggle("error", isError);
  }

  showLoading() {
    this.list.innerHTML = "";
    this.setStatus("Loading exercises…");
  }

  showError(message) {
    this.list.innerHTML = "";
    this.setStatus(message, true);
  }

  render(exercises, { hasMore = false, isFallback = false } = {}) {
    this.list.innerHTML = exercises.map(cardTemplate).join("");
    let message = exercises.length
      ? `Showing ${exercises.length} exercise${exercises.length === 1 ? "" : "s"}.`
      : "No exercises match. Try another word or clear the filters.";
    if (hasMore) message += " There are more: search or filter to narrow the list.";
    if (isFallback) message = `wger is unavailable, so these are sample exercises. ${message}`;
    this.setStatus(message, isFallback);
  }
}
