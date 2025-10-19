import { useEffect } from "react";
import { sendMessage } from "./utils/messaging";
import { Header } from "./sections/Header";
import { AssignmentsPanel } from "./sections/AssignmentsPanel";
import css from "./App.module.css";

function App() {
  useEffect(() => {
    const intervalId = setInterval(() => {
      sendMessage({ type: "ping" });
    }, 10000); // re-alive service worker if it gets killed so it can still upd the source fetching statuses (to idle)
    sendMessage({ type: "ping" });
    return () => clearInterval(intervalId);
  }, []);

  return (
    <>
      <div className={css["main-container"]}>
        <div className={css["header"]}>
          <Header />
        </div>
        <div className={css["scrollable"]}>
          <AssignmentsPanel />
        </div>
      </div>
    </>
  );
}

export default App;
