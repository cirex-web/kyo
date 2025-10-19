const ROOT_GRADESCOPE_URL = "https://www.gradescope.com";
import parse from "node-html-parser";
import { Assignment, CoursesMap } from "@/entrypoints/types/storage";
import md5 from "md5";
import { ScrapeResult } from ".";
import { retryFetch } from "./utils";
async function getAssignmentsPerCourse(courseId: string) {
  const coursePageURL = ROOT_GRADESCOPE_URL + "/courses/" + courseId;
  const dom = parse(await (await retryFetch(coursePageURL)).text());
  const assignments = dom
    .querySelectorAll("[role=row]:has(.submissionStatus)") // to select only the rows corresponding to assignments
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
          ?.getAttribute("href") !== "undefined"; // wow this is like actually scuffed but there doesn't seem to be a better indicator lmao
      const dueDateStr = row
        .querySelector(".submissionTimeChart--dueDate")
        ?.getAttribute("datetime");
      const dueDate =
        dueDateStr !== undefined && !isNaN(Date.parse(dueDateStr))
          ? Date.parse(dueDateStr)
          : null;
      const id =
        row.querySelector("button")?.getAttribute("data-assignment-id") ??
        row
          .querySelector(".table--primaryLink a")
          ?.getAttribute("href")
          ?.replace(/.*\/(.*)\/submissions\/.*/, "$1") ??
        md5(`${assignmentName}+${dueDateStr}+${courseId}`);
      return { assignmentName, url, submitted, dueDate, id };
    });
  return assignments;
}
async function getAllCourses() {
  const coursePageHTML = await (
    await retryFetch(ROOT_GRADESCOPE_URL + "/account")
  ).text();

  const dom = parse(coursePageHTML);
  const courseLinks = dom.querySelectorAll("a.courseBox");
  if (courseLinks.length === 0) throw new Error("No courses found!");
  return courseLinks
    .map((courseLink) => {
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
        return;
      }
      return {
        courseName: (shortName + " " + longName).trim() || "No name available", // we run a trim in case short name or long name is missing
        courseId: courseId,
      };
    })
    .filter((c) => c !== undefined);
}
export async function getAllGradescopeAssignments(
  trackedCoursesMap: CoursesMap
): Promise<ScrapeResult> {
  const allAssignments: Assignment[] = [];
  const allCourses = await getAllCourses();
  const newTrackedCoursesMap = allCourses.reduce<CoursesMap>(
    (acc, course) => ({
      ...acc,
      [course.courseId]: {
        tracked: trackedCoursesMap[course.courseId]?.tracked ?? true,
        name: course.courseName,
      },
    }),
    {}
  );
  for (const [courseId, { tracked, name: courseName }] of Object.entries(
    newTrackedCoursesMap
  )) {
    if (!tracked) {
      console.info(`Skipping course ${courseName} in gradescope scrape`);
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
