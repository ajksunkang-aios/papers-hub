import { searchIndex } from "./search-engine.js";

self.onmessage = async ({ data: query }) => {
  try {
    const result = await searchIndex(query);
    self.postMessage({ query, ...result });
  } catch {
    self.postMessage({ query, error: true });
  }
};
