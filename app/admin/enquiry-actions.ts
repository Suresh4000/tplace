"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { enquiryStatus, inboxHref, readInboxFilters } from "../../lib/enquiry-inbox";
import { isAdmin, privateDatabase } from "../../lib/supabase";

function returnToInbox(form: FormData, feedback: string): never {
  const filters = readInboxFilters({
    q: String(form.get("filterQuery") ?? ""),
    status: String(form.get("filterStatus") ?? ""),
    enquiryPage: String(form.get("filterPage") ?? ""),
    enquiry: String(form.get("filterEnquiry") ?? ""),
  });
  redirect(inboxHref(filters, feedback));
}

export async function updateEnquiry(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const id = z.uuid().safeParse(form.get("id"));
  const status = enquiryStatus.safeParse(form.get("status"));
  const client = privateDatabase();
  if (!id.success || !status.success || !client) returnToInbox(form, "status-error");
  const { data, error } = await client.from("enquiries").update({ status: status.data })
    .eq("id", id.data).select("id").maybeSingle();
  returnToInbox(form, error || !data ? "status-error" : "status-saved");
}

const noteSchema = z.object({
  id: z.uuid(),
  enquiry_id: z.uuid(),
  body: z.string().trim().min(1).max(4000),
});

export async function addEnquiryNote(form: FormData) {
  if (!(await isAdmin(true))) redirect("/admin/login");
  const note = noteSchema.safeParse({
    id: form.get("noteId"),
    enquiry_id: form.get("id"),
    body: form.get("body"),
  });
  const client = privateDatabase();
  if (!note.success || !client) returnToInbox(form, "note-error");
  const { error } = await client.from("enquiry_notes").upsert(note.data, { onConflict: "id", ignoreDuplicates: true });
  returnToInbox(form, error ? "note-error" : "note-saved");
}
