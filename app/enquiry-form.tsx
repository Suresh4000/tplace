"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { submitEnquiry } from "./actions";

export function EnquiryForm({ slug }: { slug: string | null }) {
  const [state, action, pending] = useActionState(submitEnquiry.bind(null, slug), "");
  const [fields, setFields] = useState({ name: "", email: "", company: "", message: "" });
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state && !pending) feedback.current?.focus(); }, [state, pending]);
  if (state === "saved") return <p ref={feedback} tabIndex={-1} role="status" className="rounded-xl bg-accent p-5">Enquiry received. We’ll reply to the email address you provided.</p>;

  return (
    <form action={action} className="grid gap-4 rounded-xl bg-white p-6" aria-labelledby="enquiry-heading">
      <h2 id="enquiry-heading" className="text-2xl font-bold">{slug === null ? "Send a message" : "Send an enquiry"}</h2>
      <label>Your name<input name="name" autoComplete="name" required maxLength={120} className="field"
        value={fields.name} onChange={event => setFields({ ...fields, name: event.target.value })} /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} className="field"
        value={fields.email} onChange={event => setFields({ ...fields, email: event.target.value })} /></label>
      <label>Company (optional)<input name="company" autoComplete="organization" maxLength={160} className="field"
        value={fields.company} onChange={event => setFields({ ...fields, company: event.target.value })} /></label>
      <label>Message<textarea name="message" required maxLength={4000} rows={5} className="field"
        value={fields.message} onChange={event => setFields({ ...fields, message: event.target.value })} /></label>
      <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p className="text-sm text-ink/75">See how we use your details in our <Link href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</Link>.</p>
      {state && <p ref={feedback} tabIndex={-1} role="alert">{state}</p>}
      <button disabled={pending} className="action justify-self-start">{pending ? "Sending…" : "Submit enquiry"}</button>
    </form>
  );
}
