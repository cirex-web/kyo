import { parse } from "node-html-parser";
import { browser } from "wxt/browser";
import { getAllCanvasAssignments } from "./canvas";
import { getData, setData, setUpInMemoryStorage } from "./syncStorage";
import { getAllGradescopeAssignments } from "./gradescope";
import { Assignment, CoursesMap, StorageSchema } from "../types/storage";
import { MessageSchema } from "../types/messages";

// local state; popup on init can ask service worker if anything is currently ongoing
// alternatively service worker can just send over status every second
// trackedCourses key under every source key. scraper is responsible for adding classes it finds that are not in trackedCourses. when scraping, ignore things marked as false. should prevent race conditions on update.

const ROOT_CANVAS_URL = "https://canvas.cmu.edu";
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
  } else {
    thunk = async () =>
      await getAllCanvasAssignments(source.baseUrl, curData?.courses ?? {});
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
            )} because there was a newer scrape`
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
            )} because there was a newer scrape`
          );
          return statuses;
        }
      });
    });
}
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
async function removeSource(sourceId: string) {
  const sources = getData("sources");
  const { [sourceId]: _, ...filteredAssignments } = getData("data");
  const { [sourceId]: __, ...filteredScrapeStatus } = getData("scrapeStatus");
  setData(
    "sources",
    sources.filter((source) => source.id !== sourceId)
  );
  setData("data", filteredAssignments);
  setData("scrapeStatus", filteredScrapeStatus);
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
          ...status!!!!!, // real excited!!!!
          status: status?.lastSuccess === null ? "failed" : "success",
        },
      ])
    )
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
export default defineBackground(async () => {
  await setUpInMemoryStorage(); // maybe hook this up to service worker on install??
  resetScrapeStatus();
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
      } else {
        const success = await requestOriginPermission(parsedMsg.data.url);
        if (success) newSourceId = addCanvasSource(parsedMsg.data.url);
      }
      if (newSourceId !== undefined) {
        scrapeSources(newSourceId);
      }
    }
    console.log(parsedMsg);
  });

  // removeSource("c2b8b6c0-264a-462f-899b-464416f07e1d");

  // console.log(await getAllCanvasAssignments(ROOT_CANVAS_URL));
});

/*  

key on source + class id + assignment id for deduping, 

Canvas
https://canvas.cmu.edu/api/v1/courses/49549/assignment_groups?exclude_assignment_submission_types%5B%5D=wiki_page&exclude_response_fields%5B%5D=description&exclude_response_fields%5B%5D=rubric&include%5B%5D=assignments&include%5B%5D=discussion_topic&include%5B%5D=checkpoints&include%5B%5D=assessment_requests&override_assignment_dates=true&per_page=50
(query for assignment groups to get all assignment id -> assignment info mappings)

https://canvas.cmu.edu/api/v1/courses/49549/students/submissions?per_page=50&include[]=sub_assignment_submissions
(get submissions, so you can then match up the thing with the thing, yes.)


for the second one: bookmark:WzI0OTM3NzAzXQ
base 64 of [last submission id that you saw]

later
do we want to store a separate list of classes? sure yea (so frontend can opt to untrack some classes. not sure why... but okay yea kk. I mean technically we can do this )
*/
