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
