const SEARCH_URL = "https://api.giphy.com/v1/gifs/search";

function cleanGif(gif) {
  const animated = gif.images?.fixed_height ?? {};
  return {
    id: gif.id,
    title: gif.title || "Exercise demonstration",
    url: gif.url,
    username: gif.username || "",
    src: animated.url,
    still: gif.images?.fixed_height_still?.url ?? "",
    width: Number(animated.width) || null,
    height: Number(animated.height) || null,
  };
}

export default class GifData {
  // The key comes from VITE_GIPHY_KEY in .env (or Render's environment settings).
  constructor(apiKey = import.meta.env.VITE_GIPHY_KEY) {
    this.apiKey = (apiKey ?? "").trim();
    this.cache = new Map();
  }

  get isEnabled() {
    return Boolean(this.apiKey);
  }

  // Resolves to an array of GIFs (empty without a key). Each search is cached.
  search(exerciseName) {
    if (!this.isEnabled) return Promise.resolve([]);
    const term = `${exerciseName} exercise`;
    if (!this.cache.has(term)) {
      const params = new URLSearchParams({
        api_key: this.apiKey,
        q: term,
        limit: 5,
        rating: "g",
        lang: "en",
      });
      const request = fetch(`${SEARCH_URL}?${params}`)
        .then((response) => {
          if (!response.ok) throw new Error(`GIPHY request failed (${response.status})`);
          return response.json();
        })
        .then(({ data }) => data.map(cleanGif).filter((gif) => gif.src));
      // Forget failed searches so the next attempt can try again.
      request.catch(() => this.cache.delete(term));
      this.cache.set(term, request);
    }
    return this.cache.get(term);
  }
}
