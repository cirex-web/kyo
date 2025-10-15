import { Message } from "@/entrypoints/types/messages";
import { browser } from "wxt/browser";

export function sendMessage(message: Message) {
  console.log("sending message", message);
  browser.runtime.sendMessage(message);
}
