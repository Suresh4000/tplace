import { z } from "zod";

export const enquiryStatus = z.enum(["new", "contacted", "in_discussion", "converted", "closed"]);
export const enquiryStatuses: Record<z.infer<typeof enquiryStatus>, string> = {
  new: "New",
  contacted: "Contacted",
  in_discussion: "In discussion",
  converted: "Converted",
  closed: "Closed",
};

export type InboxParams = Record<string, string | string[] | undefined>;
export const inboxPageSize = 20;
const first = (value: InboxParams[string]) => Array.isArray(value) ? value[0] : value;

export function readInboxFilters(params: InboxParams) {
  const status = enquiryStatus.safeParse(first(params.status));
  const page = Number(first(params.enquiryPage));
  return {
    query: first(params.q)?.trim().slice(0, 120) ?? "",
    status: status.success ? status.data : undefined,
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1,
  };
}

export function inboxHref(filters: ReturnType<typeof readInboxFilters>, feedback?: string) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.status) params.set("status", filters.status);
  if (filters.page > 1) params.set("enquiryPage", String(filters.page));
  if (feedback) params.set("enquiryFeedback", feedback);
  return `/admin${params.size ? `?${params}` : ""}#enquiries`;
}
