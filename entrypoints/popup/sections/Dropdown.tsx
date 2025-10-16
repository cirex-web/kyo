import { useStorage } from "../utils/storage";
import gradescopeLogo from "../assets/gradescope.svg?inline";
import canvasLogo from "../assets/canvas.svg?inline";
import plusIcon from "../assets/+.svg";
import css from "./Dropdown.module.css";
import { sendMessage } from "../utils/messaging";
import { RefObject } from "react";
import { motion, AnimatePresence } from "motion/react";
function AddSourceRow({
  type,
  onAdd,
}: {
  type: "gradescope" | "canvas";
  onAdd: () => void;
}) {
  return (
    <button className={css["row-container"]} onClick={onAdd}>
      <img
        className={css[""]}
        src={type === "gradescope" ? gradescopeLogo : canvasLogo}
        alt=""
      />
    </button>
  );
}
export function Dropdown({
  onClose,
  isOpen,
  plusButtonRef,
}: {
  onClose: () => void;
  isOpen: boolean;
  /** Used for dropdown positioning */
  plusButtonRef: RefObject<HTMLButtonElement | null>;
}) {
  const sources = useStorage("sources");
  const [canvasPopupOpen, setCanvasPopupOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (plusButtonRef.current === null || dropdownRef.current === null) return;
    const { bottom, left, right } =
      plusButtonRef.current.getBoundingClientRect();
    if (left + dropdownRef.current.clientWidth + 10 >= window.innerWidth) {
      // align to right of plus button
      dropdownRef.current.style.right = window.innerWidth - right + "px";
    } else {
      dropdownRef.current.style.left = left + "px";
    }
    dropdownRef.current.style.top = bottom + 5 + "px";
  }, [isOpen]);

  // set up close dropdown when it's clicked outside
  useEffect(() => {
    if (!isOpen) return;
    const onClick = (ev: PointerEvent) => {
      if (dropdownRef.current === null || plusButtonRef.current === null)
        return;
      if (
        !ev.composedPath().includes(dropdownRef.current) &&
        !ev.composedPath().includes(plusButtonRef.current)
      ) {
        onClose();
      }
    };
    document.body.addEventListener("click", onClick);
    return () => document.body.removeEventListener("click", onClick);
  }, [isOpen]);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={css["container"]}
            ref={dropdownRef}
            transition={{ duration: 0.1 }}
            initial={{ opacity: 0, transform: "translate(0,-3px)" }}
            animate={{ opacity: 1, transform: "translate(0,0px)" }}
            exit={{ opacity: 0, transform: "translate(0,-3px)" }}
          >
            <AddSourceRow
              type="canvas"
              onAdd={() => setCanvasPopupOpen(true)}
            />
            {!sources.some((s) => s.source === "gradescope") && (
              <AddSourceRow
                type="gradescope"
                onAdd={() => {
                  sendMessage({
                    type: "add-source",
                    data: { type: "gradescope" },
                  });
                  onClose();
                }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className={css["popup"]}>
        {/* probably have this be an entire overlay or such so that you can click outside to close */}
        {/* pass in is open prop + onClose */}
      </div>
    </>
  );
}
