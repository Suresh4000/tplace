"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { saveScreenshotLayout } from "./screenshot-actions";

type Screenshot = { id: string; alt_text: string; is_cover: boolean };

function SaveLayout({ changed }: { changed: boolean }) {
  const { pending } = useFormStatus();
  return <button className="action justify-self-start" disabled={!changed || pending}>
    {pending ? "Saving…" : "Save screenshot layout"}
  </button>;
}

export function ScreenshotLayout({ productId, screenshots, feedback }: {
  productId: string;
  screenshots: Screenshot[];
  feedback?: string;
}) {
  const savedCover = screenshots.find(screenshot => screenshot.is_cover)?.id;
  const [ordered, setOrdered] = useState(screenshots);
  const [coverOverride, setCoverOverride] = useState(savedCover);
  const cover = coverOverride ?? ordered[0].id;
  const changed = coverOverride !== savedCover || ordered.some((shot, index) => shot.id !== screenshots[index].id);

  function move(index: number, offset: number) {
    setOrdered(current => {
      const adjacent = index + offset;
      if (adjacent < 0 || adjacent >= current.length) return current;
      const result = [...current];
      [result[index], result[adjacent]] = [result[adjacent], result[index]];
      return result;
    });
  }

  return (
    <form id={`screenshots-${productId}`} action={saveScreenshotLayout} className="grid gap-3 rounded-xl border border-ink/10 p-4">
      <h3 className="font-semibold">Screenshot layout</h3>
      <p className="text-sm text-ink/75">Choose a cover for product cards and the gallery’s opening image. Move screenshots to set the gallery order.</p>
      {feedback === "saved" && <p role="status">Screenshot layout saved.</p>}
      {feedback === "stale" && <p role="alert">The screenshot layout changed since you opened it. Review the current screenshots and try again.</p>}
      {feedback === "error" && <p role="alert">Could not save the screenshot layout. Try again.</p>}
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="expectedCover" value={savedCover ?? ""} />
      {screenshots.map(shot => <input key={shot.id} type="hidden" name="expectedOrder" value={shot.id} />)}
      <fieldset className="min-w-0">
        <legend className="sr-only">Choose one cover image and set the screenshot order</legend>
        <ol className="grid gap-2">
          {ordered.map((shot, index) => (
            <li key={shot.id} className="flex flex-wrap items-center gap-3 border-t border-ink/10 py-2">
              <img src={`/admin/screenshots/${shot.id}`} alt="" loading="lazy"
                className="aspect-video w-24 rounded-md bg-paper object-cover" />
              <div className="grid min-w-0 flex-1 gap-1">
                <span className="wrap-anywhere text-sm font-semibold">{index + 1}. {shot.alt_text}</span>
                <label className="flex items-center gap-2 text-sm">
                  <input type="radio" name="cover" value={shot.id} checked={cover === shot.id}
                    onChange={() => setCoverOverride(shot.id)} aria-label={`Set ${shot.alt_text} as cover`} /> Cover
                </label>
              </div>
              <input type="hidden" name="order" value={shot.id} />
              <div className="flex gap-2">
                <button type="button" className="action" aria-label={`Move ${shot.alt_text} up`}
                  disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                <button type="button" className="action" aria-label={`Move ${shot.alt_text} down`}
                  disabled={index === ordered.length - 1} onClick={() => move(index, 1)}>↓</button>
              </div>
            </li>
          ))}
        </ol>
      </fieldset>
      <SaveLayout changed={changed} />
    </form>
  );
}
