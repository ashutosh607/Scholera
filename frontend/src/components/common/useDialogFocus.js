import { useEffect, useEffectEvent } from "react";

const focusable = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const stack = [];

// Shared by drawers and modals, including nested preview dialogs.
export function useDialogFocus(open, panelRef, onClose) {
  const close = useEffectEvent(() => onClose());
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    stack.push(panel);
    document.body.style.overflow = "hidden";
    panel.focus();
    const items = () => [...panel.querySelectorAll(focusable)].filter(el => el.getClientRects().length && !el.closest('[inert]'));
    const onKey = event => {
      if (stack.at(-1) !== panel) return;
      if (event.key === "Escape") { event.stopPropagation(); close(); }
      if (event.key !== "Tab") return;
      const list = items();
      if (!list.length) { event.preventDefault(); panel.focus(); return; }
      const first = list[0], last = list.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    };
    const onFocus = event => {
      if (stack.at(-1) === panel && !panel.contains(event.target)) panel.focus();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus);
    return () => {
      stack.splice(stack.indexOf(panel), 1);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocus);
      document.body.style.overflow = previousOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [open, panelRef]);
}
