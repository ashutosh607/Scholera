import { useEffect, useRef } from "react";
import { MoreHorizontal } from "lucide-react";

/** Native disclosure keeps secondary actions keyboard-accessible without a custom menu model. */
export function ActionDisclosure({ label, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const close = event => {
      if (!ref.current?.open) return;
      if (event.type === "keydown" && event.key === "Escape") {
        ref.current.open = false;
        ref.current.querySelector("summary").focus();
      } else if (event.type === "pointerdown" && !ref.current.contains(event.target)) ref.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  return <details ref={ref} className="action-disclosure relative">
    <summary aria-label={label} className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md hover:bg-[var(--selected)] [&::-webkit-details-marker]:hidden">
      <MoreHorizontal size={20} aria-hidden="true" />
    </summary>
    <div className="absolute right-0 top-full z-20 flex w-56 flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--border)] bg-white p-2 shadow-[var(--shadow-overlay)]" onClick={event => {
      if (event.target.closest("button:not([disabled])")) ref.current.open = false;
    }}>{children}</div>
  </details>;
}
