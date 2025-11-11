import { browser } from "wxt/browser";
import { StorageSchema } from "../types/storage";
let state: StorageSchema;

export async function setUpInMemoryStorage() {
  if (state !== undefined) {
    console.log("db already initialized!");
    return;
  }
  console.log("Initializing in-memory db!");
  const data = await browser.storage.local.get();
  state = StorageSchema.parse(data);
  // for (const [sourceId, data] of Object.entries(state.data)) {
  //   for (const [courseId, course] of Object.entries(data.courses)) {
  //     console.log(
  //       sourceId,
  //       course.name,
  //       data.assignments.filter((a) => a.courseId === courseId).length
  //     );
  //   }
  // }
  resetScrapeStatus();
}
export function setData<K extends keyof StorageSchema>(
  key: K,
  val: StorageSchema[K] | ((oldData: StorageSchema[K]) => StorageSchema[K])
) {
  if (state === undefined) throw new Error("not ready yet!");
  if (typeof val === "function") {
    state[key] = val(state[key]);
  } else {
    state[key] = val;
  }
  const { frontendData, ...stateWithoutFrontendData } = state;
  browser.storage.local.set(stateWithoutFrontendData);
}
export function getData<K extends keyof StorageSchema>(key: K) {
  if (state === undefined) throw new Error("not ready yet!");

  return state[key];
}

/**
 * Resets scrape statuses to previously known status if the service worker was forcibly terminated on a previous scrape
 */
function resetScrapeStatus() {
  setData("scrapeStatus", (statuses) =>
    Object.fromEntries(
      Object.entries(statuses).map(([k, status]): [typeof k, typeof status] => [
        k,
        {
          ...status,
          status:
            status.status === "scraping"
              ? status.lastScraped !== status.lastSuccess
                ? "failed"
                : "success"
              : status.status,
        },
      ])
    )
  );
}
