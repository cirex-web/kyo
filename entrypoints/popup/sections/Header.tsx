import { useState, useEffect, useRef } from "react";
import logo from "../assets/logo.svg?inline";
import shrine from "../assets/shrine.svg?inline";
import css from "./Header.module.css";
import gradescopeLogo from "../assets/gradescope.svg?inline";
import canvasLogo from "../assets/canvas.svg?inline";
import devLogo from "../assets/testing-icon.png";
import { useStorage } from "../utils/storage";
import refreshIcon from "../assets/refresh.svg?inline"; // icon attributed to Dave Gandy (https://www.flaticon.com/authors/dave-gandy) (the popup made me feel bad lmao)
import checkIcon from "../assets/check.svg";
import xIcon from "../assets/x.svg";
import { StorageSchema } from "../../types/storage";
import { sendMessage } from "../utils/messaging";
import { Tooltip } from "react-tooltip";
import { DateTime } from "luxon";
import { getTimeToNow } from "../utils/time";
import plusIcon from "../assets/+.svg?inline";
import cslx from "clsx";
import { Dropdown } from "./Dropdown";
import { Popup } from "./Popup";
import globeIcon from "../assets/globe.svg?inline";
function SourceBox({
  data: source,
}: {
  data: StorageSchema["sources"][0] &
    Partial<StorageSchema["scrapeStatus"][keyof StorageSchema["scrapeStatus"]]>;
}) {
  const [forceDefaultStatus, setShowDefault] = useState(true);
  const [firstRender, setFirstRender] = useState(true);
  const [_, setNow] = useState(DateTime.now());
  const [infoPopupOpen, setInfoPopupOpen] = useState(false);

  useEffect(() => {
    const intervalId = setInterval(() => setNow(DateTime.now()), 1000);
    return () => clearInterval(intervalId);
  });
  useEffect(() => {
    if (!firstRender) {
      setShowDefault(false);

      const timeoutId = setTimeout(() => setShowDefault(true), 3000);
      return () => clearTimeout(timeoutId);
    } else {
      setFirstRender(false);
    }
  }, [source.status]);
  return (
    <>
      <a
        data-tooltip-id="sources-tooltip"
        data-tooltip-content={
          source.status === "failed"
            ? "Data fetch failed! Are you logged in?"
            : source.status === "scraping"
            ? "Getting your data... (can take a while)"
            : source.lastSuccess === undefined || source.lastSuccess === null
            ? "Never successfully scraped yet"
            : `Last updated ${getTimeToNow(
                DateTime.fromMillis(source.lastSuccess),
                DateTime.now()
              )}`
        }
        data-tooltip-place="top"
      >
        <button
          className={cslx(
            css["sources__box"],
            source.status === "failed" && css["sources__box--failed"],
            source.status === "success" && css["sources__box--success"]
          )}
          onClick={(ev) => {
            if (!ev.defaultPrevented) setInfoPopupOpen(true);
          }}
        >
          <img
            className={css["box__logo"]}
            src={
              source.source === "canvas"
                ? canvasLogo
                : source.source === "gradescope"
                ? gradescopeLogo
                : devLogo
            }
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
          ) : forceDefaultStatus || source.status === undefined ? (
            <img
              className={
                css["box__status_icon"] +
                " " +
                css["box__status_icon--clickable"]
              }
              src={refreshIcon}
              alt=""
              onClick={(ev) => {
                sendMessage({ type: "refresh-source", sourceId: source.id });
                ev.preventDefault();
              }}
            />
          ) : source.status === "failed" ? (
            <img className={css["box__status_icon"]} src={xIcon} alt="" />
          ) : (
            <img className={css["box__status_icon"]} src={checkIcon} alt="" />
          )}
        </button>
      </a>
      <Popup isOpen={infoPopupOpen} setIsOpen={setInfoPopupOpen}>
        <div className={css["popup"]}>
          <img
            className={css["popup__logo"]}
            src={
              source.source === "gradescope"
                ? gradescopeLogo
                : source.source === "canvas"
                ? canvasLogo
                : devLogo
            }
            alt=""
          />
          <div className={css["popup__desc"]}>
            <img className={css[""]} src={globeIcon} alt="" />
            {source.source === "gradescope"
              ? "https://gradescope.com"
              : source.source === "canvas"
              ? source.baseUrl
              : "dev"}
          </div>
          <button
            className={css["popup__remove-src"]}
            onClick={() => {
              sendMessage({ type: "delete-source", sourceId: source.id });
            }}
          >
            Remove source
          </button>
        </div>
      </Popup>
    </>
  );
}
export function Header() {
  const scrapeStatuses = useStorage("scrapeStatus");
  const sources = useStorage("sources");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const plusButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <>
      <div className={css["header"]}>
        <img className={css["header__logo"]} src={logo} alt="" />
        <img className={css["header__decoration"]} src={shrine} alt="" />
      </div>
      <div className={css["sources-container"]}>
        <div className={css["sources__header"]}>
          Sources <span>refreshes every 30 min</span>
        </div>
        <div className={css["sources"]}>
          {sources.map((s) => {
            return (
              <SourceBox data={{ ...s, ...scrapeStatuses[s.id] }} key={s.id} />
            );
          })}
          <button
            className={css["sources__add"]}
            onClick={() => {
              setDropdownOpen(true);
            }}
            ref={plusButtonRef}
          >
            <img className={css[""]} src={plusIcon} alt="" />
          </button>
          <Dropdown
            isOpen={dropdownOpen}
            onClose={() => setDropdownOpen(false)}
            plusButtonRef={plusButtonRef}
          />
          <Tooltip
            id="sources-tooltip"
            clickable
            className={css["sources-tooltip"] ?? ""}
          />
        </div>
      </div>
    </>
  );
}
