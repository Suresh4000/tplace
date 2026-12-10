"use client";

import { useState } from "react";

export function CategoryCardDetails({ panelId, name }: { panelId: string; name: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <button type="button" className="market-card-details-toggle" aria-controls={panelId}
      aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Show"} details for ${name}`}
      onClick={() => setExpanded(current => !current)}>
      {expanded ? "Hide details" : "Details"}
    </button>
  );
}
