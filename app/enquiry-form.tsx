"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitEnquiry } from "./actions";

export function EnquiryForm({ slug }: { slug: string | null }) {
  const [state, action, pending] = useActionState(submitEnquiry.bind(null, slug), "");
  if (state === "saved") return <p role="status" className="rounded-xl bg-accent p-5">Enquiry received. We’ll reply to the email address you provided.</p>;

  return (
    <form action={action} className="grid gap-4 rounded-xl bg-white p-6" aria-labelledby="enquiry-heading">
      <h2 id="enquiry-heading" className="text-2xl font-bold">{slug === null ? "Send a message" : "Send an enquiry"}</h2>
      <label>Your name<input name="name" autoComplete="name" required maxLength={120} className="field" /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} className="field" /></label>
      <label>Company (optional)<input name="company" autoComplete="organization" maxLength={160} className="field" /></label>
      <label>Message<textarea name="message" required maxLength={4000} rows={5} className="field" /></label>
      <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p className="text-sm text-ink/75">See how we use your details in our <Link href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</Link>.</p>
      {state && <p role="alert">{state}</p>}
      <button disabled={pending} className="action justify-self-start">{pending ? "Sending…" : "Submit enquiry"}</button>
    </form>
  );
}
