"use client";

import type { ReactNode } from "react";

/** sheet, sayfada data-sheet ile işaretli kâğıtlardan hangisinin basılacağını seçer. */
export function PrintButton({ sheet, children }: { sheet: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className="button-quiet cursor-pointer"
      onClick={() => {
        document.documentElement.dataset.print = sheet;
        window.print();
      }}
    >
      {children}
    </button>
  );
}
