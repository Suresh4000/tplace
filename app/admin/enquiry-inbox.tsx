import Link from "next/link";
import { SubmitButton } from "./submit-button";
import { randomUUID } from "node:crypto";
import { enquiryStatuses, inboxHref, inboxPageSize, readInboxFilters, type InboxParams } from "../../lib/enquiry-inbox";
import { containsPattern } from "../../lib/postgrest-search";
import type { privateDatabase } from "../../lib/supabase";
import { addEnquiryNote, updateEnquiry } from "./enquiry-actions";

const feedbackMessages: Record<string, { message: string; error?: boolean }> = {
  "status-saved": { message: "Enquiry status updated." },
  "status-error": { message: "Could not update the enquiry status.", error: true },
  "note-saved": { message: "Internal note saved." },
  "note-error": { message: "Could not save the internal note. Enter 1–4,000 characters and try again.", error: true },
};

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export async function EnquiryInbox({ client, params }: {
  client: NonNullable<ReturnType<typeof privateDatabase>>;
  params: InboxParams;
}) {
  const filters = readInboxFilters(params);
  const { query, status, page, enquiry: selectedEnquiry } = filters;
  const offset = (page - 1) * inboxPageSize;
  let request = client.from("enquiries")
    .select("id,name,email,company,message,status,created_at,product:products(name),notes:enquiry_notes(id,body,created_at)", { count: "exact" });
  if (status) request = request.eq("status", status);
  if (selectedEnquiry) request = request.eq("id", selectedEnquiry);
  if (query) {
    const pattern = containsPattern(query);
    request = request.or(`name.ilike.${pattern},email.ilike.${pattern},company.ilike.${pattern},message.ilike.${pattern}`);
  }
  const { data, count, error } = await request
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .order("created_at", { referencedTable: "notes", ascending: false })
    .order("id", { referencedTable: "notes", ascending: false })
    .range(offset, offset + inboxPageSize - 1);
  const outOfRange = error?.code === "PGRST103";
  const pageCount = Math.ceil((count ?? 0) / inboxPageSize);
  const rawFeedback = params.enquiryFeedback;
  const feedback = typeof rawFeedback === "string" && Object.hasOwn(feedbackMessages, rawFeedback)
    ? feedbackMessages[rawFeedback] : undefined;
  const filterInputs = <>
    <input type="hidden" name="filterQuery" value={query} />
    <input type="hidden" name="filterStatus" value={status ?? ""} />
    <input type="hidden" name="filterPage" value={page} />
    <input type="hidden" name="filterEnquiry" value={selectedEnquiry ?? ""} />
  </>;

  return (
    <section id="enquiries" className="grid scroll-mt-4 gap-4" aria-labelledby="enquiry-inbox-heading">
      <h2 id="enquiry-inbox-heading" className="text-2xl font-bold">Enquiry inbox</h2>
      {feedback && <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
      <form action="/admin#enquiries" method="get" className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4" aria-label="Filter enquiries">
        <input type="hidden" name="view" value="enquiries" />
        <label className="min-w-0 flex-auto">Search enquiries
          <input name="q" type="search" defaultValue={query} maxLength={120} className="field" placeholder="Name, email, company, or message" />
        </label>
        <label>Filter by status
          <select name="status" defaultValue={status ?? ""} className="field">
            <option value="">All statuses</option>
            {Object.entries(enquiryStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="action">Apply filters</button>
        {(query || status || selectedEnquiry) && <Link href="/admin?view=enquiries#enquiries" className="px-1 py-2 underline">Clear filters</Link>}
      </form>
      {error && !outOfRange ? <p role="alert">Could not load enquiries.</p> : <>
        {data?.length ? <p className="text-sm text-ink/75">Showing {offset + 1}–{offset + data.length} of {count ?? data.length} enquiries</p>
          : <p>{page > 1 ? "There are no enquiries on this page." : query || status || selectedEnquiry ? "No enquiries match these filters." : "No enquiries yet."}</p>}
        {data?.map(enquiry => (
          <article key={enquiry.id} id={`enquiry-${enquiry.id}`} className="grid scroll-mt-4 gap-2 rounded-2xl bg-white p-6">
            <h3 className="text-lg font-bold">{enquiry.name} · {(enquiry.product as unknown as { name: string } | null)?.name ?? "General enquiry"}</h3>
            <time className="text-sm text-ink/75" dateTime={enquiry.created_at}>{dateFormat.format(new Date(enquiry.created_at))} UTC</time>
            <a className="underline wrap-anywhere" href={`mailto:${encodeURIComponent(enquiry.email)}`}>{enquiry.email}</a>
            {enquiry.company && <p className="wrap-anywhere">{enquiry.company}</p>}
            <p className="whitespace-pre-wrap wrap-anywhere">{enquiry.message}</p>
            <form action={updateEnquiry} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={enquiry.id} />
              {filterInputs}
              <label>Status<select name="status" defaultValue={enquiry.status} className="field">
                {Object.entries(enquiryStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>
              <SubmitButton className="action">Update status</SubmitButton>
            </form>
            <section className="mt-2 grid gap-3 border-t border-ink/10 pt-4" aria-labelledby={`notes-${enquiry.id}`}>
              <h4 id={`notes-${enquiry.id}`} className="font-semibold">Internal notes</h4>
              {enquiry.notes.length > 0 && <ul className="grid gap-2">
                {enquiry.notes.map(note => <li key={note.id} className="rounded-lg bg-paper p-3">
                  <time className="text-sm text-ink/75" dateTime={note.created_at}>{dateFormat.format(new Date(note.created_at))} UTC</time>
                  <p className="whitespace-pre-wrap wrap-anywhere">{note.body}</p>
                </li>)}
              </ul>}
              <form action={addEnquiryNote} className="grid gap-2">
                <input type="hidden" name="id" value={enquiry.id} />
                <input type="hidden" name="noteId" value={randomUUID()} />
                {filterInputs}
                <label>New internal note<textarea name="body" required maxLength={4000} rows={2} className="field" /></label>
                <SubmitButton className="action justify-self-start">Add note</SubmitButton>
              </form>
            </section>
          </article>
        ))}
        {(page > 1 || page < pageCount) && <nav className="flex flex-wrap items-center gap-4" aria-label="Enquiry pages">
          {page > 1 && <Link className="underline" href={inboxHref({ ...filters, page: data?.length ? page - 1 : 1 })}>
            {data?.length ? "Previous" : "First page"}
          </Link>}
          {page < pageCount && <Link className="underline" href={inboxHref({ ...filters, page: page + 1 })}>Next</Link>}
        </nav>}
      </>}
    </section>
  );
}
