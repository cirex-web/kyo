import { useStorage } from "../utils/storage";
import gradescopeLogo from "../assets/gradescope.svg?inline";
import canvasLogo from "../assets/canvas.svg?inline";
import testingLogo from "../assets/testing-icon.png?inline";
import css from "./Dropdown.module.css";
import { sendMessage } from "../utils/messaging";
import { RefObject } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Popup } from "./Popup";
import z from "zod";
import globeIcon from "../assets/globe.svg?inline";
const CanvasDomainsSchema = z.array(
  z.object({
    name: z.string(),
    domain: z.string(),
    authentication_provider: z.string().nullable(),
  })
);
type CanvasDomains = z.infer<typeof CanvasDomainsSchema>;
function tryToGetHostFromString(maybeUrl: string) {
  try {
    const url = new URL(maybeUrl);
    return url.hostname;
  } catch (e) {
    return undefined;
  }
}
function CanvasPopupContent({
  onClose,
}: {
  onClose: (canvasUrl: string) => void;
}) {
  const [searchResults, setSearchResults] = useState<CanvasDomains | string>(
    []
  );
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [searchString, setSearchString] = useState("");
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let searchStillValid = true;
    let timeoutId: number;
    if (searchString !== "") {
      setSearching(true);

      timeoutId = window.setTimeout(
        () =>
          fetch(
            `https://canvas.instructure.com/api/v1/accounts/search?name=${searchString}&per_page=5`
          )
            .then((res) => res.text())
            .then((data) => {
              const { success, data: parsedData } =
                CanvasDomainsSchema.safeParse(JSON.parse(data));
              if (!searchStillValid) return;
              setSearching(false);

              if (success) setSearchResults(parsedData);
              else setSearchResults("Failed API response validation");
            })
            .catch((er) => {
              if (!searchStillValid) return;
              setSearchResults(er?.message ?? "Something went wrong");
              setSearching(false);
            }),
        10
      );
    } else {
      setSearchResults([]);
      setSearching(false); // in case we're cancelling an ongoing search
    }
    return () => {
      searchStillValid = false;
      if (timeoutId) clearTimeout(timeoutId); // probably unneeded cuz flag is falsified anyways
    };
  }, [searchString]);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const inputAsOrigin = tryToGetHostFromString(searchString);
  const modifiedSearchResults: typeof searchResults =
    inputAsOrigin !== undefined
      ? [
          {
            authentication_provider: null,
            domain: inputAsOrigin,
            name: "Custom input",
          },
          ...(typeof searchResults === "string" ? [] : searchResults),
        ]
      : searchResults;
  return (
    <div className={css["canvas-popup"]}>
      <div className={css["canvas__title"]}>Link your Canvas account</div>
      <div className={css["input-container"]}>
        <input
          className={css["canvas__input"]}
          placeholder="Search for your school"
          value={searchString}
          onChange={(ev) => setSearchString(ev.target.value)}
          ref={inputRef}
        />
        {/* <button className={css["canvas__submit"]}>OK</button> */}
      </div>
      <div className={css["result-box"]}>
        {searching &&
        (typeof modifiedSearchResults === "string" ||
          !modifiedSearchResults.length) ? (
          <span className={css["status-text"]}>Searching...</span>
        ) : typeof modifiedSearchResults === "string" ? (
          <div className={css["status-text"] + " " + css["error-text"]}>
            {modifiedSearchResults}! If this problem persists, you can also
            enter a url (eg. https://canvas.cmu.edu)
          </div>
        ) : modifiedSearchResults.length === 0 && searchString.length !== 0 ? (
          <span className={css["status-text"]}>
            No results found. You can also enter a url (eg.
            https://canvas.cmu.edu)
          </span>
        ) : (
          modifiedSearchResults.map((result) => {
            return (
              <button
                className={css["search-result"]}
                onClick={async () => {
                  const fullOrigin = `https://${result.domain}`;
                  onClose(fullOrigin);
                }}
              >
                <span className={css["result__name"]}>{result.name}</span>
                <br />
                <span className={css["result__domain"]}>
                  <img className={css[""]} src={globeIcon} alt="" />
                  <span>{result.domain}</span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
function AddSourceRow({
  type,
  onAdd,
}: {
  type: "gradescope" | "canvas" | "dev";
  onAdd: () => void;
}) {
  return (
    <button className={css["row-container"]} onClick={onAdd}>
      <img
        className={css[""]}
        src={
          type === "gradescope"
            ? gradescopeLogo
            : type == "canvas"
            ? canvasLogo
            : testingLogo
        }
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
  const { devModeEnabled } = useStorage("frontendData");

  useEffect(() => {
    if (!isOpen) return;
    if (plusButtonRef.current === null || dropdownRef.current === null) return;
    const { bottom, left, right } =
      plusButtonRef.current.getBoundingClientRect();
    if (
      left + Math.max(90, dropdownRef.current.clientWidth) + 10 >=
      window.innerWidth
    ) {
      // align to right of plus button
      dropdownRef.current.style.right =
        Math.max(5, window.innerWidth - right) + "px";
    } else {
      dropdownRef.current.style.left = left + "px";
    }
    dropdownRef.current.style.top = bottom + 5 + "px";
  }, [isOpen]);

  // close dropdown when an outside click occurs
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
              onAdd={() => {
                setCanvasPopupOpen(true);
                onClose();
              }}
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
            {devModeEnabled && (
              <AddSourceRow
                type="dev"
                onAdd={() => {
                  sendMessage({
                    type: "add-source",
                    data: { type: "dev" },
                  });
                  onClose();
                }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <Popup
        isOpen={canvasPopupOpen}
        setIsOpen={setCanvasPopupOpen}
        centered={false}
      >
        <CanvasPopupContent
          onClose={async (canvasDomain) => {
            sendMessage({
              type: "add-source",
              data: { type: "canvas", url: canvasDomain },
            });
            setCanvasPopupOpen(false);
          }}
        />
      </Popup>
    </>
  );
}
