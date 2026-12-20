import "server-only";
import { readJson, updateJson } from "./storage";
import { dayKey } from "./retail";
import {
  departments,
  emptyIndex,
  fetchPet,
  origin,
  readPetPage,
  saveOffers,
  sitemapPaths,
  type PetIndex,
} from "./teleskop";
const file = "teleskop.json";
export const petIndex = () => readJson(file, emptyIndex());

// Called repeatedly by the private scheduler. Never hold a DB lock during HTTP requests.
export async function syncPetBatch() {
  const index = await petIndex();
  const now = Date.now();
  if (index.completed && dayKey(index.completed) === dayKey(now))
    return { complete: true, products: Object.keys(index.items).length };
  const version = index.started;
  const head = index.queue[0];
  if (!index.queue.length) {
    const paths = sitemapPaths(await fetchPet("/xml/sitemap/product.xml"));
    if (!paths.length) throw Error("No products in sitemap");
    index.started = now;
    delete index.completed;
    index.errors = 0;
    index.total = paths.length;
    index.queue = [...departments.map((x) => "/" + x), ...paths];
  }
  // Category pages cover dozens of products per request. Fetch individual pages only for missing links.
  let requests = 0;
  while (index.queue.length && requests < 12 && Date.now() - now < 39500) {
    const path = index.queue.shift()!;
    const category = departments.includes(path.slice(1).split("?")[0]);
    if (!category && index.items[origin + path]?.at >= index.started) continue;
    if (requests++) await new Promise((resolve) => setTimeout(resolve, 1100));
    try {
      const { offers, pages } = readPetPage(await fetchPet(path), path);
      if (category && !path.includes("?"))
        index.queue.unshift(...Array.from({ length: pages - 1 }, (_, i) => path + "?pg=" + (i + 2)));
      const selected = category ? offers : offers.filter((o) => o.url === origin + path);
      if (!selected.length) index.errors++;
      saveOffers(index, selected, Date.now());
    } catch {
      index.errors++;
      break;
    }
  }
  if (!index.queue.length) {
    index.completed = Date.now();
    for (const [url, entry] of Object.entries(index.items)) {
      if (entry.at < now - 31 * 86400000) delete index.items[url];
    }
  }
  await updateJson<PetIndex, void>(file, emptyIndex(), (current) => {
    if (current.started !== version || current.queue[0] !== head) throw Error("Another batch already ran");
    return { value: index, result: undefined };
  });
  return {
    complete: !!index.completed,
    requests,
    errors: index.errors,
    products: Object.keys(index.items).length,
    remaining: index.queue.length,
  };
}
