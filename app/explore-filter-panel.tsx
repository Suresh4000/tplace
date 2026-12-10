"use client";

import { useState, type ReactNode } from "react";

export function ExploreFilterPanel({ children, activeCount }: { children: ReactNode; activeCount: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="market-filter-panel">
      <button type="button" className="market-outline market-filter-toggle"
        aria-controls="explore-filter-fields" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <span>{open ? "Hide filters" : "Filters"}{activeCount > 0 && ` (${activeCount} active)`}</span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div id="explore-filter-fields" className="market-filter-fields" data-open={open}
        onSubmit={() => setOpen(false)}>{children}</div>
    </div>
  );
}
