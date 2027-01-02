"use client";

import { useEffect, useRef } from "react";
import { BOOKING_POLICY } from "@/data/booking-policy";

/**
 * The booking policy as a popup modal (native <dialog>: focus handling and
 * ESC-to-close come from the platform). "I agree" ticks the wizard checkbox —
 * the recorded consent is what protects the deposit rule at the payment step.
 */
export function BookingPolicyModal({
  open,
  onAgree,
  onClose,
}: {
  open: boolean;
  onAgree: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // Native dialog doesn't scroll-lock the page — do it while open.
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("bk-modal-lock");
    return () => document.documentElement.classList.remove("bk-modal-lock");
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="bk-policy-dialog"
      aria-label={BOOKING_POLICY.title}
      onClose={onClose}
      onClick={(e) => {
        // Click on the backdrop (the dialog element itself) closes.
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="bk-policy-sheet">
        <header className="bk-policy-head">
          <h3 className="bk-policy-title">{BOOKING_POLICY.title}</h3>
          <button type="button" className="bk-policy-x" onClick={onClose} aria-label="Close policy">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <div className="bk-policy-body">
          {BOOKING_POLICY.sections.map((section) => (
            <section key={section.title}>
              <h4 className="bk-policy-h">{section.title}</h4>
              <ul className="bk-policy-list">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <footer className="bk-policy-foot">
          <button type="button" className="bk-policy-ghost" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="bk-policy-agree"
            onClick={() => {
              onAgree();
              onClose();
            }}
          >
            I agree to the policy
          </button>
        </footer>
      </div>
    </dialog>
  );
}
