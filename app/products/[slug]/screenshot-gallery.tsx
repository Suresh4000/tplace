"use client";

import { useState } from "react";

type Screenshot = { id: string; alt_text: string };

export function ScreenshotGallery({ screenshots, coverId }: { screenshots: Screenshot[]; coverId?: string }) {
  const [selectedId, setSelectedId] = useState(coverId ?? screenshots[0]?.id);
  const index = Math.max(0, screenshots.findIndex(screenshot => screenshot.id === selectedId));
  const selected = screenshots[index];
  if (!selected) return null;

  const image = `/screenshots/${selected.id}`;

  return (
    <section className="market-gallery" aria-label="Product screenshots">
      <a className="market-gallery-stage" href={image} target="_blank" rel="noopener noreferrer"
        aria-label={`Open full-size screenshot (new tab): ${selected.alt_text}`}>
        <img src={image} alt={selected.alt_text} fetchPriority="high" />
      </a>
      <div className="market-gallery-toolbar">
        <p aria-live="polite" aria-atomic="true">{index + 1} of {screenshots.length} · {selected.alt_text}</p>
        {screenshots.length > 1 && <div className="market-gallery-controls">
          <button type="button" className="market-outline" aria-label="Previous screenshot" disabled={index === 0}
            onClick={() => setSelectedId(screenshots[index - 1].id)}>←</button>
          <button type="button" className="market-outline" aria-label="Next screenshot" disabled={index === screenshots.length - 1}
            onClick={() => setSelectedId(screenshots[index + 1].id)}>→</button>
        </div>}
      </div>
      {screenshots.length > 1 && <ul className="market-gallery-thumbnails">
        {screenshots.map((screenshot, position) => (
          <li key={screenshot.id}>
            <button type="button" aria-pressed={screenshot.id === selected.id}
              aria-label={`Show screenshot ${position + 1}: ${screenshot.alt_text}`}
              onClick={() => setSelectedId(screenshot.id)}>
              <img src={`/screenshots/${screenshot.id}`} alt="" loading="lazy" />
            </button>
          </li>
        ))}
      </ul>}
    </section>
  );
}
