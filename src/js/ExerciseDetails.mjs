import GifData from "./GifData.mjs";
import { escapeHtml } from "./utils.mjs";

// wger descriptions contain HTML. DOMParser reads it without running anything,
// and only the plain text is kept.
export function cleanDescription(html) {
  const doc = new DOMParser().parseFromString(html || "", "text/html");
  doc.querySelectorAll("script, style").forEach((element) => element.remove());
  const steps = [...doc.querySelectorAll("li")].map((li) => li.textContent.trim()).filter(Boolean);
  if (steps.length) return { isList: true, parts: steps };
  const paragraphs = [...doc.querySelectorAll("p")].map((p) => p.textContent.trim()).filter(Boolean);
  const parts = paragraphs.length ? paragraphs : [doc.body.textContent.trim()].filter(Boolean);
  return { isList: false, parts };
}

const tags = (items, type) =>
  items.length
    ? `<ul class="tags">${items.map((item) => `<li class="${type}">${escapeHtml(item.name)}</li>`).join("")}</ul>`
    : "<p>None listed.</p>";

function instructionsTemplate(description) {
  const { isList, parts } = cleanDescription(description);
  if (!parts.length) return "<p>No instructions available for this exercise.</p>";
  const items = parts.map((part) => (isList ? `<li>${escapeHtml(part)}</li>` : `<p>${escapeHtml(part)}</p>`));
  return isList ? `<ol>${items.join("")}</ol>` : items.join("");
}

function imagesOf(exercise) {
  if (exercise.images?.length) return exercise.images;
  return exercise.image ? [exercise.image] : [];
}

function detailsTemplate(exercise) {
  const images = imagesOf(exercise);
  const credit = [exercise.author && `by ${exercise.author}`, exercise.license].filter(Boolean).join(", ");
  return `<div class="dialog-inner">
    <div class="dialog-header">
      <h2 id="details-title">${escapeHtml(exercise.name)}</h2>
      <button type="button" class="close" data-close aria-label="Close details">&times;</button>
    </div>
    <div class="dialog-body">
      <figure class="demo">
        <div class="demo-media">Loading demonstration…</div>
        <figcaption class="demo-caption"></figcaption>
        <div class="demo-nav" hidden>
          <button type="button" class="secondary" data-gif="-1">Previous</button>
          <span class="demo-position"></span>
          <button type="button" class="secondary" data-gif="1">Next</button>
        </div>
      </figure>
      <p class="category">${escapeHtml(exercise.category)}</p>
      <h3>Instructions</h3>
      ${instructionsTemplate(exercise.description)}
      <h3>Primary muscles</h3>
      ${tags(exercise.muscles, "muscle")}
      <h3>Secondary muscles</h3>
      ${tags(exercise.musclesSecondary ?? [], "muscle")}
      <h3>Equipment</h3>
      ${tags(exercise.equipment, "equipment")}
      ${
        images.length > 1
          ? `<h3>Images</h3><div class="gallery">${images
              .map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(exercise.name)}" loading="lazy" />`)
              .join("")}</div>`
          : ""
      }
      <p class="credit">Exercise information from wger${credit ? ` (${escapeHtml(credit)})` : ""}.</p>
    </div>
    <div class="dialog-actions">
      <button type="button" data-action="add" data-id="${exercise.id}">Add to routine</button>
    </div>
  </div>`;
}

export default class ExerciseDetails {
  constructor(dialog, { onAdd }) {
    this.dialog = dialog;
    this.gifData = new GifData();
    this.exercise = null;
    this.gifs = [];
    this.gifIndex = 0;
    this.loadId = 0;

    dialog.addEventListener("click", (event) => {
      // A click on the dialog itself (not its content) is a click on the backdrop.
      if (event.target === dialog || event.target.closest("[data-close]")) this.close();
      const gifButton = event.target.closest("[data-gif]");
      if (gifButton) this.showGif(this.gifIndex + Number(gifButton.dataset.gif));
      if (event.target.closest('[data-action="add"]')) onAdd(this.exercise);
    });
    dialog.addEventListener("close", () => {
      this.loadId += 1; // ignore GIF results that arrive after closing
      this.exercise = null;
    });
  }

  get isOpen() {
    return this.dialog.open;
  }

  open(exercise) {
    this.exercise = exercise;
    this.dialog.innerHTML = detailsTemplate(exercise);
    this.dialog.showModal();
    this.loadDemonstration(exercise);
  }

  close() {
    this.dialog.close();
  }

  async loadDemonstration(exercise) {
    const loadId = ++this.loadId;
    let gifs = [];
    try {
      gifs = await this.gifData.search(exercise.name);
    } catch (error) {
      console.error(error);
    }
    if (loadId !== this.loadId) return;
    this.gifs = gifs;
    if (gifs.length) {
      this.showGif(0);
    } else {
      this.showImageFallback(exercise);
    }
  }

  showGif(index) {
    if (!this.gifs.length) return;
    this.gifIndex = (index + this.gifs.length) % this.gifs.length;
    const gif = this.gifs[this.gifIndex];
    const size = gif.width && gif.height ? `width="${gif.width}" height="${gif.height}"` : "";
    this.dialog.querySelector(".demo-media").innerHTML =
      `<img src="${escapeHtml(gif.src)}" ${size} alt="${escapeHtml(`${this.exercise.name} demonstration: ${gif.title}`)}" />`;
    const by = gif.username ? ` by ${escapeHtml(gif.username)}` : "";
    this.dialog.querySelector(".demo-caption").innerHTML =
      `<a href="${escapeHtml(gif.url)}" target="_blank" rel="noopener">GIF${by}</a> · Powered by GIPHY`;
    const nav = this.dialog.querySelector(".demo-nav");
    nav.hidden = this.gifs.length < 2;
    nav.querySelector(".demo-position").textContent = `${this.gifIndex + 1} of ${this.gifs.length}`;
  }

  showImageFallback(exercise) {
    const [image] = imagesOf(exercise);
    const media = this.dialog.querySelector(".demo-media");
    const caption = this.dialog.querySelector(".demo-caption");
    if (image) {
      media.innerHTML = `<img src="${escapeHtml(image)}" alt="${escapeHtml(exercise.name)}" />`;
      caption.textContent = "Image from wger.";
    } else {
      media.innerHTML = `<img class="placeholder" src="/images/logo.svg" alt="" />`;
      caption.textContent = "No demonstration is available for this exercise yet.";
    }
  }

  // Keep the Add button's label in step with the routine.
  markAdded(isInRoutine) {
    const button = this.dialog.querySelector('[data-action="add"]');
    if (!button || !this.exercise) return;
    const added = isInRoutine(this.exercise.id);
    button.textContent = added ? "In your routine ✓" : "Add to routine";
    button.classList.toggle("added", added);
  }
}
