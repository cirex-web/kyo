import { useState, useEffect } from "react";
import reactLogo from "@/assets/react.svg";
import logo from "./assets/logo.svg?inline";
import shrine from "./assets/shrine.svg?inline";
import css from "./App.module.css";
import gradescopeLogo from "./assets/gradescope.svg?inline";
import canvasLogo from "./assets/canvas.svg?inline";
import { useStorage } from "./utils/storage";
import refreshIcon from "./assets/refresh.svg?inline"; // icon attributed to Dave Gandy (https://www.flaticon.com/authors/dave-gandy) (the popup made me feel bad lmao)
import checkIcon from "./assets/check.svg";
import xIcon from "./assets/x.svg";
import { StorageSchema } from "../types/storage";
import { sendMessage } from "./utils/messaging";
import { Tooltip } from "react-tooltip";
import { DateTime } from "luxon";
import { getTimeToNow } from "./utils/time";
import cslx from "clsx";
function SourceBox({
  data: source,
}: {
  data: StorageSchema["sources"][0] &
    Partial<StorageSchema["scrapeStatus"][keyof StorageSchema["scrapeStatus"]]>;
}) {
  const [showDefault, setShowDefault] = useState(true);
  const [firstRender, setFirstRender] = useState(true);
  const [now, setNow] = useState(DateTime.now());
  useEffect(() => {
    setFirstRender(false);
  }, []);
  useEffect(() => {
    const intervalId = setInterval(() => setNow(DateTime.now()), 1000);
    return () => clearInterval(intervalId);
  });
  useEffect(() => {
    if (!firstRender) {
      setShowDefault(false);
      const timeoutId = setTimeout(() => setShowDefault(true), 3000);
      return () => clearTimeout(timeoutId);
    }
  }, [source.status]);
  return (
    <a
      data-tooltip-id="sources-tooltip"
      data-tooltip-content={
        source.status === "failed"
          ? "Data fetch failed! Are you logged in?"
          : source.status === "scraping"
          ? "Getting your data..."
          : source.lastSuccess === undefined || source.lastSuccess === null
          ? "Never successfully scraped yet"
          : `Last updated ${getTimeToNow(
              DateTime.fromMillis(source.lastSuccess),
              DateTime.now()
            )}`
      }
      data-tooltip-place="top"
    >
      <div
        className={cslx(
          css["sources__box"],
          source.status === "failed" && css["sources__box--failed"],
          source.status === "success" && css["sources__box--success"]
        )}
      >
        <img
          className={css["box__logo"]}
          src={source.source === "canvas" ? canvasLogo : gradescopeLogo}
          alt=""
        />
        {source.status === "scraping" ? (
          <img
            className={
              css["box__status_icon"] + " " + css["box__status_icon--spinny"]
            }
            src={refreshIcon}
            alt=""
          />
        ) : showDefault || source.status === undefined ? (
          <img
            className={
              css["box__status_icon"] + " " + css["box__status_icon--clickable"]
            }
            src={refreshIcon}
            alt=""
            onClick={() =>
              sendMessage({ type: "refresh-source", sourceId: source.id })
            }
          />
        ) : source.status === "failed" ? (
          <img className={css["box__status_icon"]} src={xIcon} alt="" />
        ) : (
          <img className={css["box__status_icon"]} src={checkIcon} alt="" />
        )}
      </div>
    </a>
  );
}
function App() {
  useEffect(() => {
    const intervalId = setInterval(() => {
      sendMessage({ type: "ping" });
    }, 10000); // re-alive service worker if it gets killed so it can still upd the source fetching statuses (to idle)
    sendMessage({ type: "ping" });
    return () => clearInterval(intervalId);
  }, []);
  const scrapeStatuses = useStorage("scrapeStatus");
  const sources = useStorage("sources");

  return (
    <>
      <div className={css["header"]}>
        <img className={css["header__logo"]} src={logo} alt="" />
        <img className={css["header__decoration"]} src={shrine} alt="" />
      </div>
      <div className={css["sources"]}>
        <div className={css["sources__header"]}>
          Sources <span>refreshes every 30 min</span>
        </div>
        {sources.map((s) => {
          return <SourceBox data={{ ...s, ...scrapeStatuses[s.id] }} />;
        })}
        <button className={css["sources__add"]}>+</button>
        <Tooltip
          id="sources-tooltip"
          clickable
          className={css["sources-tooltip"]}
        />
      </div>
    </>
  );
}

export default App;
