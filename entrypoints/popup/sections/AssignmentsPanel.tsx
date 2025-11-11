import { useStorage, useStorageSetter } from "../utils/storage";
import css from "./AssignmentsPanel.module.css";
import welcomeArrow from "../assets/welcome-arrow.svg?inline";
import { Assignment, CoursesMap } from "@/entrypoints/types/storage";
import { DateTime, Interval } from "luxon";
import gradescopeIcon from "../assets/gradescope-icon.svg?inline";
import canvasIcon from "../assets/canvas-icon.svg?inline";
import emptyCheckmark from "../assets/empty-check.svg?inline";
import filledCheckmark from "../assets/filled-check.svg";
import xIcon from "../assets/x-icon.svg?inline";
import { useLayoutEffect } from "react";
import md5 from "md5";

type ExpandedAssignment = Assignment & {
  source: "gradescope" | "canvas" | "dev" | undefined;
  courseName: string | undefined;
  uniqueIdentifier: string;
  hash: string;
};
function AssignmentComponent({
  assignment,
  isLate,
}: {
  assignment: ExpandedAssignment;
  isLate: boolean;
}) {
  const { assignmentsSeen } = useStorage("frontendData");
  const setData = useStorageSetter();
  const innerStatusRef = useRef<HTMLDivElement | null>(null);
  // const closeIconRef = useRef<HTMLImageElement | null>(null);
  const [statusPillWidth, setStatusPillWidth] = useState(0);
  useLayoutEffect(() => {
    // credit to https://github.com/motiondivision/motion/discussions/1884#discussioncomment-5861808
    if (innerStatusRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        if (!innerStatusRef.current) return;
        const observedWidth = entries[0]?.borderBoxSize[0]?.inlineSize;
        if (observedWidth !== undefined) setStatusPillWidth(observedWidth);
      });

      resizeObserver.observe(innerStatusRef.current, { box: "border-box" });

      return () => {
        // Cleanup the observer when the component is unmounted
        resizeObserver.disconnect();
      };
    }
  }, []);
  return (
    <div className={css["assignment"]} key={assignment.uniqueIdentifier}>
      <div className={css["pills"]}>
        <div
          className={css["pill"] + " " + css["pills__due-time"]}
          style={{
            backgroundColor: isLate
              ? "var(--red-700)"
              : assignment.submitted
              ? "#91d58b"
              : "#6da3f5",
          }}
        >
          <img
            className={css["due-time__check"]}
            src={assignment.submitted ? filledCheckmark : emptyCheckmark}
          />
          <div className={css["due-time__time"]}>
            {assignment.due
              ? DateTime.fromMillis(assignment.due).toLocaleString(
                  DateTime.TIME_SIMPLE
                )
              : "No due date"}
          </div>
        </div>
        {assignmentsSeen[assignment.uniqueIdentifier]?.hash !==
          assignment.hash && (
          <div
            className={css["pill"] + " " + css["pills__status"]}
            style={{ width: statusPillWidth === 0 ? "auto" : statusPillWidth }}
            onClick={() =>
              setData("assignmentsSeen", {
                ...assignmentsSeen,
                [assignment.uniqueIdentifier]: { hash: assignment.hash },
              })
            }
          >
            <div
              className={css["pill__status-pill-inner"]}
              ref={innerStatusRef}
            >
              <span>
                {assignment.uniqueIdentifier in assignmentsSeen
                  ? "Updated"
                  : "New!"}
              </span>{" "}
              {<img className={css[""]} src={xIcon} alt="" />}
            </div>
          </div>
        )}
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
        {assignment.source !== "dev" && (
          <img
            className={css[""]}
            src={
              assignment.source === "gradescope" ? gradescopeIcon : canvasIcon
            }
            alt=""
          />
        )}
      </div>
    </div>
  );
}
function DaySection({
  day,
  assignments,
  showEvenIfEmpty,
  now,
}: {
  day: DateTime<true>;
  assignments: ExpandedAssignment[];
  showEvenIfEmpty: boolean;
  now: DateTime<true>;
}) {
  const forwardDaysCovered = Interval.fromDateTimes(now, day).count("day");
  const backwardDaysCovered = Interval.fromDateTimes(day, now).count("day");
  if (!showEvenIfEmpty && assignments.length === 0) return;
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
      {assignments.length === 0 ? (
        <div className={css["assignments__empty"]}>~ no assignments due</div>
      ) : (
        <div className={css["assignments"]}>
          {assignments.map((assignment) => {
            return (
              <AssignmentComponent
                assignment={assignment}
                key={assignment.uniqueIdentifier}
                isLate={
                  !assignment.submitted &&
                  assignment.due !== null &&
                  now.toMillis() >= assignment.due
                }
              />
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
function CompletedAssignmentsToggle() {
  const { hideCompleted } = useStorage("frontendData");
  const setFrontendStorage = useStorageSetter();
  return (
    <div className={css["toggle-container"]}>
      <div className={css["toggle-container-fixed"]}>
        <input
          type="checkbox"
          id={"toggle-completed"}
          checked={hideCompleted}
          onChange={() => setFrontendStorage("hideCompleted", !hideCompleted)}
        />
        <label htmlFor="toggle-completed">Hide Completed</label>
      </div>
    </div>
  );
}
export function AssignmentsPanel() {
  const data = useStorage("data");
  const sources = useStorage("sources");
  const { hideCompleted } = useStorage("frontendData");

  const flattenedAssignments = Object.entries(data)
    .map(([sourceId, data]) =>
      data.assignments.map((a) => ({
        ...a,
        source: sources.find((s) => s.id === sourceId)?.source,
        courseName: data.courses[a.courseId]?.name,
        uniqueIdentifier: sourceId + "/" + a.courseId + "/" + a.id,
        hash: md5(JSON.stringify(`${a.due}/${a.name}`)), // should change when any relevant part of the assignment changes
      }))
    )
    .flat()
    .sort((a, b) => (a.due ?? 0) - (b.due ?? 0))
    .filter((a) => !hideCompleted || !a.submitted);

  const now = DateTime.now().minus({ days: 0 });
  const today = now.set({ hour: 0, minute: 0 });
  const todayLastWeek = today.minus({ days: 7 });

  return sources.length === 0 ? (
    <WelcomePlaceholder />
  ) : (
    <div className={css["container"]}>
      <CompletedAssignmentsToggle />
      {Array(7)
        .fill(undefined)
        .map((_, i) => {
          const curDay = todayLastWeek.plus({ days: i });
          const nextDay = todayLastWeek.plus({ days: i + 1 });
          return (
            <DaySection
              day={curDay}
              assignments={flattenedAssignments.filter(
                (a) =>
                  a.due !== null &&
                  curDay.toMillis() <= a.due &&
                  a.due < nextDay.toMillis() &&
                  !a.submitted
              )}
              key={curDay.toMillis()}
              showEvenIfEmpty={false}
              now={now}
            />
          );
        })}
      {Array(10)
        .fill(undefined)
        .map((_, i) => {
          const curDay = today.plus({ days: i });
          const nextDay = today.plus({ days: i + 1 });
          return (
            <DaySection
              day={curDay}
              assignments={flattenedAssignments.filter(
                (a) =>
                  a.due !== null &&
                  curDay.toMillis() <= a.due &&
                  a.due < nextDay.toMillis()
              )}
              key={curDay.toMillis()}
              showEvenIfEmpty={true}
              now={now}
            />
          );
        })}
    </div>
  );
}
