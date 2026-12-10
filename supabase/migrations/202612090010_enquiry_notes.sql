create table public.enquiry_notes (
  id uuid primary key,
  enquiry_id uuid not null references public.enquiries (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index enquiry_notes_enquiry_created_idx
  on public.enquiry_notes (enquiry_id, created_at desc, id desc);

alter table public.enquiry_notes enable row level security;
revoke all on public.enquiry_notes from public, anon, authenticated, service_role;
grant select, insert on public.enquiry_notes to service_role;
