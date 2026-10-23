import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion as Motion, useIsPresent, useReducedMotion } from "framer-motion";

const modalStack = [];
let previousOverflow;

const focusableSelector =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// Keep this component inside the caller's AnimatePresence so closing can finish
// before React removes the form (and releases its focus and scroll lock).
function AnimatedModal({ children, onClose, busy = false, labelledBy, describedBy, className = "", initialFocusRef }) {
  const panelRef = useRef(null);
  const handlersRef = useRef({ onClose, busy });
  const isPresent = useIsPresent();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    handlersRef.current = { onClose, busy };
  }, [onClose, busy]);

  useEffect(() => {
    const panel = panelRef.current;
    const previouslyFocused = document.activeElement;
    if (modalStack.length === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    modalStack.push(panel);

    const frame = requestAnimationFrame(() => {
      const target = initialFocusRef?.current || panel.querySelector(focusableSelector) || panel;
      target.focus({ preventScroll: true });
    });

    const handleKeyDown = (event) => {
      if (modalStack.at(-1) !== panel || event.defaultPrevented) return;
      // Let Ant Design's pickers and selects handle their own popup keyboard events.
      const popup = document.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden), .ant-select-dropdown:not(.ant-select-dropdown-hidden)');
      if (event.key === "Escape" && !popup) {
        event.preventDefault();
        if (!handlersRef.current.busy) handlersRef.current.onClose();
      }
      if (event.key !== "Tab") return;

      const elements = [...panel.querySelectorAll(focusableSelector),
        ...(popup ? popup.querySelectorAll(focusableSelector) : [])]
        .filter((element) => element.getClientRects().length > 0 && element.tabIndex >= 0);
      const first = elements[0] || panel;
      const last = elements.at(-1) || panel;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !elements.includes(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !elements.includes(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      modalStack.splice(modalStack.indexOf(panel), 1);
      if (modalStack.length === 0) document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true });
    };
  }, [initialFocusRef]);

  return createPortal(
    <Motion.div
      className="tm-modal-root"
      initial="closed"
      animate="open"
      exit="closed"
      inert={isPresent ? undefined : ""}
    >
      <Motion.div
        aria-hidden="true"
        className="tm-modal-backdrop"
        variants={{ open: { opacity: 1 }, closed: { opacity: 0 } }}
        transition={{ duration: reduceMotion ? 0.1 : 0.2 }}
        onClick={() => { if (!busy && isPresent) onClose(); }}
      />
      <Motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-busy={busy}
        tabIndex={-1}
        className={`tm-modal-panel ${className}`}
        variants={{
          open: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 380, damping: 32 } },
          closed: { opacity: 0, y: reduceMotion ? 0 : 18, scale: reduceMotion ? 1 : 0.97, transition: { duration: reduceMotion ? 0.1 : 0.18, ease: "easeIn" } },
        }}
      >
        {children}
      </Motion.div>
    </Motion.div>,
    document.body
  );
}

export default AnimatedModal;
