import { useStorage } from "../utils/storage";
import css from "./AssignmentsPanel.module.css";
import welcomeArrow from "../assets/welcome-arrow.svg?inline";
import { Assignment, CoursesMap } from "@/entrypoints/types/storage";
import { DateTime, Interval } from "luxon";
import gradescopeIcon from "../assets/gradescope-icon.svg?inline";
import canvasIcon from "../assets/canvas-icon.svg?inline";
import emptyCheckmark from "../assets/empty-check.svg?inline";
import filledCheckmark from "../assets/filled-check.svg";
function DaySection({
  day,
  assignmentsForThatDay,
}: {
  day: DateTime<true>;
  assignmentsForThatDay: (Assignment & {
    source?: "gradescope" | "canvas";
    courseName?: string;
  })[];
}) {
  const today = DateTime.now();

  const forwardDaysCovered = Interval.fromDateTimes(today, day).count("day");
  const backwardDaysCovered = Interval.fromDateTimes(day, today).count("day");

  return (
    <div className={css["day"]}>
      <div className={css["day__date"]}>
        {backwardDaysCovered === 2
          ? "Yesterday"
          : forwardDaysCovered === 1 || backwardDaysCovered === 1
          ? "Today"
          : forwardDaysCovered === 2
          ? "Tomorrow"
          : day.weekdayLong}{" "}
        ({day.month}/{day.day})
      </div>
      {assignmentsForThatDay.length === 0 ? (
        <div className={css["assignments__empty"]}>~ no assignments due</div>
      ) : (
        <div className={css["assignments"]}>
          {assignmentsForThatDay.map((assignment) => {
            return (
              <div className={css["assignment"]}>
                <div
                  className={css["assignment__due-time"]}
                  style={{
                    backgroundColor: assignment.submitted
                      ? "#91d58b"
                      : "#6da3f5",
                  }}
                >
                  <img
                    className={css["due-time__check"]}
                    src={
                      assignment.submitted ? filledCheckmark : emptyCheckmark
                    }
                  />
                  <div className={css["due-time__time"]}>
                    {assignment.due
                      ? DateTime.fromMillis(assignment.due).toLocaleString(
                          DateTime.TIME_SIMPLE
                        )
                      : "No due date"}
                  </div>
                </div>
                <a
                  className={css["assignment__name"]}
                  href={assignment.url}
                  target="_blank"
                >
                  {assignment.name}
                </a>
                <div className={css["assignment__class"]}>
                  {assignment.courseName ?? "Course name unavailable"}{" "}
                  <img
                    className={css[""]}
                    src={
                      assignment.source === "gradescope"
                        ? gradescopeIcon
                        : canvasIcon
                    }
                    alt=""
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function WelcomePlaceholder() {
  return (
    <div className={css["welcome"]}>
      <img className={css["welcome__arrow"]} src={welcomeArrow} alt="" />
      <div className={css["welcome__text"]}>
        Welcome! Add your first source above
      </div>
      <div className={css["welcome__help"]}>
        If you're seeing no changes after adding a source, try restarting
        chrome. The request site permissions feature is sometimes buggy.
      </div>
    </div>
  );
}
export function AssignmentsPanel() {
  const data = useStorage("data");
  const sources = useStorage("sources");
  const flattenedAssignments = Object.entries(data)
    .map(([sourceId, data]) =>
      data!.assignments.map((a) => ({
        ...a,
        source: sources.find((s) => s.id === sourceId)?.source,
        courseName: data!.courses[a.courseId]?.name,
      }))
    )
    .flat();

  const today = DateTime.now().set({ hour: 0, minute: 0 });

  return sources.length === 0 ? (
    <WelcomePlaceholder />
  ) : (
    <div className={css["container"]}>
      {Array(10)
        .fill(undefined)
        .map((_, i) => {
          const curDay = today.plus({ days: i });
          const nextDay = today.plus({ days: i + 1 });
          return (
            <DaySection
              day={curDay}
              assignmentsForThatDay={flattenedAssignments.filter(
                (a) =>
                  a.due !== null &&
                  curDay.toMillis() <= a.due &&
                  a.due < nextDay.toMillis()
              )}
              key={curDay.toMillis()}
            />
          );
        })}
    </div>
  );
}
