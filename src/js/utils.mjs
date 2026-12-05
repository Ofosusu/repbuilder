export const qs = (selector, parent = document) => parent.querySelector(selector);

// Wait until calls stop for `delay` ms, then run once.
export function debounce(callback, delay = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delay);
  };
}

// API text goes into template literals, so special characters must be escaped.
export function escapeHtml(text) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text).replace(/[&<>"']/g, (char) => entities[char]);
}

async function loadPartial(name, element) {
  const response = await fetch(`/partials/${name}.html`);
  if (!response.ok) throw new Error(`Could not load ${name}`);
  element.innerHTML = await response.text();
}

export async function loadHeaderFooter() {
  try {
    await Promise.all([
      loadPartial("header", qs("#site-header")),
      loadPartial("footer", qs("#site-footer")),
    ]);
  } catch (error) {
    console.error(error);
  }
}
