import { parse } from "node-html-parser";
import { browser } from "wxt/browser";
import { getAllCanvasAssignments } from "./canvas";
import { getData, setData, setUpInMemoryStorage } from "./syncStorage";
import { getAllGradescopeAssignments } from "./gradescope";
import { Assignment, CoursesMap, StorageSchema } from "../types/storage";
import { MessageSchema } from "../types/messages";
import { getAllDevAssignments } from "./dev";

export interface ScrapeResult {
  assignments: Assignment[];
  courses: CoursesMap;
}
function _scrapeSource(source: StorageSchema["sources"][0]) {
  const curData = getData("data")[source.id];
  const pid = Math.floor(Math.random() * 1e10);
  let thunk: () => Promise<ScrapeResult>; // who knew 150 might be useful??
  if (source.source === "gradescope") {
    thunk = async () =>
      await getAllGradescopeAssignments(curData?.courses ?? {});
  } else if (source.source === "canvas") {
    thunk = async () =>
      await getAllCanvasAssignments(source.baseUrl, curData?.courses ?? {});
  } else {
    thunk = async () => await getAllDevAssignments(curData?.courses ?? {});
  }
  setData("scrapeStatus", (statuses) => ({
    ...statuses,
    [source.id]: {
      lastScraped: statuses[source.id]?.lastScraped ?? null,
      lastSuccess: statuses[source.id]?.lastSuccess ?? null,
      status: "scraping",
      pid: pid,
    },
  }));
  thunk()
    .then((scrapedData) => {
      setData("scrapeStatus", (statuses) => {
        if (statuses[source.id]?.pid === pid) {
          // data still relevant, proceed
          setData("data", (prevData) => ({
            ...prevData,
            [source.id]: scrapedData,
          }));
          const now = Date.now();
          console.log(`Saved data for source ${source.source}!`);
          return {
            ...statuses,
            [source.id]: {
              lastSuccess: now,
              lastScraped: now,
              status: "success",
              pid: pid,
            },
          };
        } else {
          console.log(
            `Skipping scrape for ${JSON.stringify(
              source
            )} because it's no longer relevant`
          );
          return statuses;
        }
      });
    })
    .catch(() => {
      setData("scrapeStatus", (statuses) => {
        if (statuses[source.id]?.pid === pid) {
          // data still relevant, proceed
          const now = Date.now();
          return {
            ...statuses,
            [source.id]: {
              lastSuccess: statuses[source.id]?.lastSuccess ?? null,
              lastScraped: now,
              status: "failed",
              pid: pid,
            },
          };
        } else {
          console.log(
            `Skipping scrape for ${JSON.stringify(
              source
            )} because it's no longer relevant`
          );
          return statuses;
        }
      });
    });
}
/** If sourceId is undefined, we'll scrape all sources */
function scrapeSources(sourceId?: string) {
  const sources = getData("sources");
  for (const source of sources) {
    if (sourceId === undefined || source.id === sourceId) {
      _scrapeSource(source);
    }
  }
}

function addCanvasSource(canvasBaseUrl: string) {
  const prevSources = getData("sources");
  if (
    prevSources.some(
      (source) => source.source === "canvas" && source.baseUrl === canvasBaseUrl
    )
  )
    return undefined;

  const id = crypto.randomUUID();
  setData("sources", [
    ...prevSources,
    { source: "canvas", id, baseUrl: canvasBaseUrl },
  ]);
  return id;
}
function addGradescopeSource() {
  const prevSources = getData("sources");
  if (prevSources.some((source) => source.source === "gradescope"))
    return undefined;

  const id = crypto.randomUUID();
  setData("sources", [...prevSources, { source: "gradescope", id }]);
  return id;
}
function addDevSource() {
  const prevSources = getData("sources");
  if (prevSources.some((source) => source.source === "dev")) return undefined;
  const id = crypto.randomUUID();
  setData("sources", [...prevSources, { source: "dev", id }]);
  return id;
}
async function removeSource(sourceId: string) {
  const sources = getData("sources");
  const { [sourceId]: _, ...filteredAssignments } = getData("data");
  const { [sourceId]: __, ...filteredScrapeStatus } = getData("scrapeStatus");
  // we'll do it in this order to prevent missing foreign key relations, basically
  setData("data", filteredAssignments);
  setData("scrapeStatus", filteredScrapeStatus);
  setData(
    "sources",
    sources.filter((source) => source.id !== sourceId)
  );
}

async function requestOriginPermission(origin: string | string[]) {
  return await browser.permissions
    .request({
      origins: (typeof origin === "string" ? [origin] : origin).map(
        (origin) => origin + "/*"
      ),
    })
    .catch((e) => {
      console.error(e);
      return false;
    });
}

/** Chat am I cooked */
async function setUpRecurringScrape() {
  const alarm = await browser.alarms.get("shikanokonokonokokoshitantan");
  if (alarm === undefined) {
    // because apparently alarms can just disappear lmao
    await browser.alarms.create("shikanokonokonokokoshitantan", {
      delayInMinutes: 0,
      periodInMinutes: 30,
    });
    console.log("initialized alarm!");
  }
}

export default defineBackground(() => {
  setUpInMemoryStorage().then(() => {
    setUpRecurringScrape();
  });

  browser.runtime.onMessage.addListener(async (msg) => {
    const { success, data: parsedMsg } = MessageSchema.safeParse(msg);
    if (!success) {
      console.warn(`Skipping malformed message ${JSON.stringify(msg)}`);
      return;
    }
    if (parsedMsg.type === "refresh-source") {
      scrapeSources(parsedMsg.sourceId);
    }
    if (parsedMsg.type === "delete-source") {
      removeSource(parsedMsg.sourceId);
    }
    if (parsedMsg.type === "add-source") {
      let newSourceId: string | undefined;
      if (parsedMsg.data.type === "gradescope") {
        const success = await requestOriginPermission([
          "https://www.gradescope.com",
          "https://gradescope.com",
        ]);
        if (success) newSourceId = addGradescopeSource();
      }
      if (parsedMsg.data.type === "canvas") {
        const success = await requestOriginPermission(parsedMsg.data.url);
        if (success) newSourceId = addCanvasSource(parsedMsg.data.url);
      }
      if (parsedMsg.data.type === "dev") {
        newSourceId = addDevSource();
      }
      if (newSourceId !== undefined) {
        scrapeSources(newSourceId);
      }
    }
    console.log(parsedMsg);
  });
  browser.alarms.onAlarm.addListener((alarm) => {
    console.log(alarm.name, "Alarm has been triggered!");
    setUpInMemoryStorage().then(() => {
      scrapeSources();
    });
  });
});
