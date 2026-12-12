-- Run this once in the Supabase SQL Editor to allow inserts into xai_results
-- using the publishable (anon) key. Without this, POST /explain returns:
--   new row violates row-level security policy for table "xai_results"

alter table public.xai_results enable row level security;

drop policy if exists "xai_results_anon_insert" on public.xai_results;

create policy "xai_results_anon_insert"
on public.xai_results
for insert
to anon
with check (true);

-- Also allow the frontend to read back the latest stored explanation.
drop policy if exists "xai_results_anon_select" on public.xai_results;

create policy "xai_results_anon_select"
on public.xai_results
for select
to anon
using (true);