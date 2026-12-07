const BASE_URL = "https://wger.de/api/v2/";
const ENGLISH = 2; // wger's language id for English
const PAGE_SIZE = 40;

async function getJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Request failed (${response.status}): ${url}`);
  return response.json();
}

const toOption = ({ id, name, name_en }) => ({ id, name: name_en || name });

// Keep only the fields the app needs. Returns null without an English name.
export function cleanExercise(record) {
  const english = record.translations.find((t) => t.language === ENGLISH && t.name?.trim());
  if (!english) return null;
  const image = record.images.find((i) => i.is_main) ?? record.images[0];
  return {
    id: record.id,
    name: english.name.trim(),
    description: english.description ?? "",
    category: record.category?.name ?? "",
    muscles: record.muscles.map(toOption),
    musclesSecondary: record.muscles_secondary.map(toOption),
    equipment: record.equipment.map(toOption),
    image: image?.image ?? "",
    images: record.images.map((item) => item.image),
    author: record.license_author ?? "",
    license: record.license?.short_name ?? "",
  };
}

export default class ExerciseData {
  async getMuscles() {
    const data = await getJson(`${BASE_URL}muscle/?limit=100`);
    return data.results.map(toOption);
  }

  async getEquipment() {
    const data = await getJson(`${BASE_URL}equipment/?limit=100`);
    return data.results.map(toOption);
  }

  // Returns { exercises, hasMore }.
  async getExercises({ term = "", muscle = "", equipment = "" } = {}, signal) {
    const params = new URLSearchParams({ language__code: "en", limit: PAGE_SIZE });
    if (term) params.set("name__search", term);
    if (equipment) params.set("equipment", equipment);

    // wger filters primary and secondary muscles separately, so ask for both.
    const queries = muscle
      ? ["muscles", "muscles_secondary"].map((key) => `${params}&${key}=${muscle}`)
      : [`${params}`];
    const pages = await Promise.all(
      queries.map((query) => getJson(`${BASE_URL}exerciseinfo/?${query}`, signal)),
    );

    const records = pages.flatMap((page) => page.results);
    const unique = new Map(records.map((record) => [record.id, record]));
    return {
      exercises: [...unique.values()].map(cleanExercise).filter(Boolean),
      hasMore: pages.some((page) => page.next),
    };
  }

  // Sample data for when wger is unavailable, filtered in the browser.
  async getFallback({ term = "", muscle = "", equipment = "" } = {}) {
    const all = await getJson("/json/fallback-exercises.json");
    const hasId = (items, id) => items.some((item) => item.id === Number(id));
    return all.filter(
      (exercise) =>
        exercise.name.toLowerCase().includes(term.toLowerCase()) &&
        (!muscle || hasId([...exercise.muscles, ...exercise.musclesSecondary], muscle)) &&
        (!equipment || hasId(exercise.equipment, equipment)),
    );
  }
}
