import { useStorage, useStorageSetter } from "./utils/storage";

export function useDevListener() {
  const { devModeEnabled } = useStorage("frontendData");
  const setData = useStorageSetter();
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      console.log(ev.code);
      if (ev.altKey && ev.code === "KeyD") {
        setData("devModeEnabled", !devModeEnabled);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [devModeEnabled]);
}
