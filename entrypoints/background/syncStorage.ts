import { browser } from "wxt/browser";
import { StorageSchema, StorageState } from "../types/storage";
let state: StorageState;

export async function setUpInMemoryStorage() {
  const data = await browser.storage.local.get();
  state = StorageSchema.parse(data);
}
export function setData<K extends keyof StorageState>(
  key: K,
  val: StorageState[K] | ((oldData: StorageState[K]) => StorageState[K])
) {
  if (state === undefined) throw new Error("not ready yet!");
  if (typeof val === "function") {
    state[key] = val(state[key]);
  } else {
    state[key] = val;
  }
  browser.storage.local.set(state);
}
export function getData<K extends keyof StorageState>(key: K) {
  if (state === undefined) throw new Error("not ready yet!");

  return state[key];
}
