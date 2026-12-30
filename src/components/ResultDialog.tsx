"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Oyun bitince açılan pencere. Odak düğmeye değil pencereye gider; basılı kalan tuş yanlışlıkla düğmeye basmaz. */
export function ResultDialog({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current!;
    if (!dialog.open) dialog.showModal();
    dialog.focus();
  }, []);

  return (
    <dialog ref={dialogRef} tabIndex={-1} aria-label="Sonuç" className="result-dialog" onClose={onClose}>
      <div className="result-leaf">{children}</div>
      <button type="button" className="result-close" aria-label="Kapat" title="Kapat" onClick={onClose}>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6 18 18M18 6 6 18" />
        </svg>
      </button>
    </dialog>
  );
}
