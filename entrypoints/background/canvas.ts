import z, { ZodType } from "zod";
import { parseLinkHeader } from "../utils/parseLinkHeader";
import parse from "node-html-parser";
import { CoursesMap, Assignment } from "@/entrypoints/types/storage";
import { ScrapeResult } from ".";
import { retryFetch } from "./utils";

async function paginateEndpoint<ZodSchema extends ZodType>(
  url: string,
  schema: ZodSchema
) {
  let prevResponse: Response | null = null;
  const result = [];
  while (true) {
    const nextLink: string | undefined = prevResponse
      ? parseLinkHeader(prevResponse.headers.get("Link"))?.next
      : url;
    if (nextLink === undefined) break;
    prevResponse = await retryFetch(nextLink);
    const responseJSON = await prevResponse.json();
    result.push(...responseJSON);
  }
  return schema.parse(result);
}

/** Crosschecked against https://developerdocs.instructure.com/services/canvas/resources/assignments */
const AssignmentSchema = z.array(
  z.object({
    name: z.string(),
    id: z.number(),
    html_url: z.string(),
    due_at: z
      .string()
      .nullable()
      .transform((x) =>
        x === null ? null : !isNaN(Date.parse(x)) ? Date.parse(x) : null
      ),
    course_id: z.number(),
  })
);
/** Crosschecked against https://developerdocs.instructure.com/services/canvas/resources/submissions */
const SubmissionSchema = z.array(
  z.object({
    // id: z.number(),
    attempt: z
      .number()
      .nullable()
      .transform((x) => (x === null ? 0 : x)),
    assignment_id: z.number(),
  })
);
async function getAllAssignmentsForClass(canvasUrl: string, courseId: number) {
  const assignments = await paginateEndpoint(
    `${canvasUrl}/api/v1/courses/${courseId}/assignments?per_page=100`,
    AssignmentSchema
  );
  const submissions = await paginateEndpoint(
    `${canvasUrl}/api/v1/courses/${courseId}/students/submissions?per_page=100`, // removed the &include[]=sub_assignment_submissions
    SubmissionSchema
  );
  const submissionsMap: { [assignmentId in string]?: (typeof submissions)[0] } =
    submissions.reduce(
      (acc, curSubmission) => ({
        ...acc,
        [curSubmission.assignment_id]: curSubmission,
      }),
      {}
    );

  return assignments.map((assignment) => ({
    ...assignment,
    submitted: (submissionsMap[assignment.id]?.attempt ?? 0) > 0,
  }));
}
async function listCourses(rootCanvasUrl: string) {
  const scrapedCourseData: { courseId: number; courseName: string }[] = [];

  const html = await (await retryFetch(rootCanvasUrl + "/courses")).text();
  const parsedDOM = parse(html);
  const courses = parsedDOM.querySelectorAll(".course-list-table-row");
  for (const course of courses) {
    const linkElement = course.querySelector(
      ".course-list-course-title-column > a"
    );
    const courseLink = linkElement?.getAttribute("href");
    const courseName =
      linkElement?.getAttribute("title") ?? "Course name unavailable";
    const enrolledAs =
      course.querySelector(".course-list-enrolled-as-column")?.text.trim() ??
      "N/A";
    const courseId =
      courseLink !== undefined
        ? parseInt(courseLink.replace(/.*\/(.*)/, "$1"))
        : undefined;
    if (courseId === undefined || isNaN(courseId)) {
      console.warn(`Scraped invalid id ${courseId} from ${rootCanvasUrl}`);
    }
    // removing skip since canvas might be in a different language lmao
    // else if (enrolledAs !== "Student") {
    //   console.log(
    //     `Skipping course ${courseName} since user is enrolled as ${enrolledAs}`
    //   );
    // }
    else {
      scrapedCourseData.push({ courseId, courseName });
    }
  }
  return scrapedCourseData;
}
export async function getAllCanvasAssignments(
  rootCanvasUrl: string,
  trackedCourses: CoursesMap
): Promise<ScrapeResult> {
  const allAssignments: Assignment[] = [];
  const allCourses = await listCourses(rootCanvasUrl);
  if (allCourses.length === 0) throw new Error("no courses found!");
  const newTrackedCourses = allCourses.reduce<CoursesMap>(
    (acc, course) => ({
      ...acc,
      [course.courseId]: {
        tracked: trackedCourses[course.courseId]?.tracked ?? true, // track things by default
        name: course.courseName,
      },
    }),
    {}
  );
  for (const { courseId, courseName } of allCourses) {
    if (!newTrackedCourses[courseId]?.tracked) {
      console.info(`Skipping course ${courseName} in canvas scrape`);
      continue;
    }
    const assignments = await getAllAssignmentsForClass(
      rootCanvasUrl,
      courseId
    ).catch(() => {
      console.warn(`Failed to fetch info for ${courseName}`);
      return [];
    });
    allAssignments.push(
      ...assignments.map((assignment) => ({
        submitted: assignment.submitted,
        name: assignment.name,
        id: assignment.id.toString(),
        courseId: assignment.course_id.toString(),
        due: assignment.due_at,
        url: assignment.html_url,
      }))
    );
  }
  return { assignments: allAssignments, courses: newTrackedCourses };
}
