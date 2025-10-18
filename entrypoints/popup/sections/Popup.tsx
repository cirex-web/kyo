import clsx from "clsx";
import css from "./Popup.module.css";

/**
 * Children aren't rendered unless popup is open
 */
export function Popup({
  children,
  isOpen,
  setIsOpen,
  centered = true,
}: {
  children: React.ReactNode;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  centered?: boolean;
}) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onClick = (ev: PointerEvent) => {
      if (!popupRef.current) return;
      if (!ev.composedPath().includes(popupRef.current)) setIsOpen(false);
    };

    overlayRef.current?.addEventListener("click", onClick);
    return () => overlayRef.current?.removeEventListener("click", onClick);
  }, [isOpen]);
  if (!isOpen) return;
  return (
    <div className={css["overlay"]} ref={overlayRef}>
      <div
        className={clsx(css["popup"], centered && css["popup--centered"])}
        ref={popupRef}
      >
        <div className={css["popup__decoration"]} />
        {children}
      </div>
    </div>
  );
}
