"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { screenshotInput, screenshotTypes, type ScreenshotInput } from "../../lib/screenshot";
import { finishScreenshot, prepareScreenshot } from "./screenshot-actions";

export function ScreenshotUpload({ productId }: { productId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [uploaded, setUploaded] = useState<(ScreenshotInput & { id: string }) | null>(null);

  async function upload(form: FormData) {
    setPending(true);
    setMessage("");
    try {
      let uploadDetails = uploaded;
      if (!uploadDetails) {
        const file = form.get("screenshot");
        if (!(file instanceof File)) throw new Error("Choose a screenshot.");
        const input = screenshotInput.safeParse({
          productId, type: file.type, size: file.size, alt: form.get("alt"),
        });
        if (!input.success) throw new Error("Choose a PNG, JPEG, or WebP up to 10 MB and enter alt text.");

        const ticket = await prepareScreenshot(input.data);
        if (!ticket.url || !ticket.id) throw new Error(ticket.error);
        const response = await fetch(ticket.url, {
          method: "PUT",
          headers: { "Content-Type": input.data.type, "x-upsert": "false" },
          body: file,
        });
        if (!response.ok) throw new Error("Supabase Storage rejected the upload.");
        uploadDetails = { ...input.data, id: ticket.id };
        setUploaded(uploadDetails);
      }

      const result = await finishScreenshot(uploadDetails);
      if (!result.saved) throw new Error(result.error);
      setUploaded(null);
      formRef.current?.reset();
      setMessage("Screenshot saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error && error.message ? error.message : "Screenshot upload failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={(event) => {
      event.preventDefault();
      void upload(new FormData(event.currentTarget));
    }} className="grid w-full gap-2">
      <fieldset disabled={pending || Boolean(uploaded)} className="grid gap-2">
        <label>Product screenshot<input type="file" name="screenshot" required accept={screenshotTypes.join(",")} className="field" /></label>
        <label>Screenshot alt text<input name="alt" required maxLength={160} className="field" /></label>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="action" disabled={pending}>{pending ? "Uploading…" : uploaded ? "Retry saving screenshot" : "Upload screenshot"}</button>
        {uploaded && <button type="button" disabled={pending} className="underline" onClick={() => {
          setUploaded(null);
          setMessage("");
        }}>Choose another file</button>}
      </div>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
