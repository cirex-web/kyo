import { useState, useEffect } from "react";
import reactLogo from "@/assets/react.svg";
import logo from "./assets/logo.svg?inline";
import shrine from "./assets/shrine.svg?inline";
import css from "./App.module.css";
import { browser } from "wxt/browser";
import gradescopeLogo from "./assets/gradescope.svg";
import canvasLogo from "./assets/canvas.svg";
import { useStorage } from "./utils/storage";
import refreshIcon from "./assets/refresh.svg";

function App() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const intervalId = setInterval(() => {
      browser.runtime.sendMessage("hiii wake up lmao");
    }, 10000); // re-alive service worker if it gets killed so it can still upd the source fetching statuses (to idle)
    browser.runtime.sendMessage("hiii wake up lmao");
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
        {sources?.map((s) => {
          return (
            <div className={css["sources__box"]}>
              <img
                className={css[""]}
                src={s.source === "canvas" ? canvasLogo : gradescopeLogo}
                alt=""
              />
              <img
                className={css["box__status_icon"]}
                src={refreshIcon}
                alt=""
              />
            </div>
          );
        })}
        <button className={css["sources__add"]}>+</button>
      </div>
    </>
  );
}

export default App;
