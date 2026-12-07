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

// localStorage can be full, blocked, or hold broken data, so never let it throw.
export function getLocal(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

export function setLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function updateRoutineCount(count) {
  const badge = qs("#routine-count");
  if (badge) badge.textContent = count;
}

let toastTimer;
export function showToast(message) {
  let toast = qs("#toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}
