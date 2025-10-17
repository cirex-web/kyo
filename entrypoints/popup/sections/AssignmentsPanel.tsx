import { useStorage } from "../utils/storage";
import css from "./AssignmentsPanel.module.css";
import welcomeArrow from "../assets/welcome-arrow.svg?inline";
function Assignment() {}
function DaySection() {}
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
  return sources.length === 0 ? <WelcomePlaceholder /> : "TODO:";
}
