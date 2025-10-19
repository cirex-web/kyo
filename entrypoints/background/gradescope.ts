const ROOT_GRADESCOPE_URL = "https://www.gradescope.com";
import parse from "node-html-parser";
import { Assignment, CoursesMap } from "@/entrypoints/types/storage";
import md5 from "md5";
import { ScrapeResult } from ".";
async function getAssignmentsPerCourse(courseId: string) {
  const coursePageURL = ROOT_GRADESCOPE_URL + "/courses/" + courseId;
  const dom = parse(await (await fetch(coursePageURL)).text());
  const assignments = dom
    .querySelectorAll("[role=row]:has(.submissionStatus)")
    .map((row) => {
      const assignmentName =
        row.querySelector(".table--primaryLink")?.text ??
        "No assignment name available";
      const url =
        ROOT_GRADESCOPE_URL +
        (row.querySelector(".table--primaryLink a")?.getAttribute("href") ??
          `/courses/${courseId}`);
      const submitted =
        typeof row
          .querySelector(".table--primaryLink a")
          ?.getAttribute("href") !== "undefined";
      const dueDateStr = row
        .querySelector(".submissionTimeChart--dueDate")
        ?.getAttribute("datetime");
      const dueDate = dueDateStr === undefined ? null : +new Date(dueDateStr);
      const id =
        row.querySelector("button")?.getAttribute("data-assignment-id") ??
        row
          .querySelector(".table--primaryLink a")
          ?.getAttribute("href")
          ?.replace(/.*\/(.*)\/submissions\/.*/, "$1") ??
        md5(`${assignmentName}+${dueDateStr}+${url}`);
      return { assignmentName, url, submitted, dueDate, id };
    });
  return assignments;
}
export async function getAllGradescopeAssignments(
  trackedCoursesMap: CoursesMap
): Promise<ScrapeResult> {
  const coursePageHTML = await (
    await fetch(ROOT_GRADESCOPE_URL + "/account")
  ).text();

  const dom = parse(coursePageHTML);
  const courseElements = dom.querySelectorAll("a.courseBox");
  const allAssignments: Assignment[] = [];
  const newTrackedCoursesMap: CoursesMap = {};
  if (courseElements.length === 0) throw new Error("No courses found!");
  for (const courseLink of courseElements) {
    const shortName =
      courseLink.querySelector(".courseBox--shortname")?.text ?? "";
    const longName = courseLink.querySelector(".courseBox--name")?.text ?? "";
    const courseId = courseLink
      .getAttribute("href")
      ?.replace(/.*\/(.*)$/, "$1");

    if (courseId === undefined || isNaN(parseInt(courseId))) {
      console.warn(
        `Found invalid Gradescope course box ${courseLink.innerHTML}`
      );
      continue;
    }

    newTrackedCoursesMap[courseId] = {
      name: (shortName + " " + longName).trim() || "No name available", // in case short name or long name is missing
      tracked: trackedCoursesMap[courseId]?.tracked ?? true,
    };
    if (!newTrackedCoursesMap[courseId].tracked) {
      console.info(
        `Skipping course ${shortName} ${longName} in gradescope scrape`
      );
      continue;
    }
    const assignments = await getAssignmentsPerCourse(courseId).catch((e) => {
      console.warn(
        `Scraping course ${courseId} for Gradescope failed with error ${e}`
      );
      return [];
    });
    allAssignments.push(
      ...assignments.map((data) => ({
        submitted: data.submitted,
        name: data.assignmentName,
        id: data.id,
        url: data.url,
        due: data.dueDate,
        courseId: courseId,
      }))
    );
  }
  return { assignments: allAssignments, courses: newTrackedCoursesMap };
}
