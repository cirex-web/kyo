import { ScrapeResult } from ".";
import { CoursesMap } from "../types/storage";
async function wait(ms: number) {
  return new Promise((re) => setTimeout(re, ms));
}
export async function getAllDevAssignments(
  trackedCoursesMap: CoursesMap
): Promise<ScrapeResult> {
  await wait(2000);
  return {
    assignments: [
      {
        courseId: "1",
        due: +new Date() + 24 * 60 * 60 * 1000,
        id: "1",
        name: "Test Assignment",
        submitted: false,
        url: "https://google.com",
      },
      {
        courseId: "1",
        due: +new Date() + 24 * 60 * 60 * 1000,
        id: "2",
        name: "Test Assignment 2",
        submitted: true,
        url: "https://google.com",
      },
    ],
    courses: { "1": { name: "Course 1", tracked: true } },
  };
}
