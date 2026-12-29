-- Run once in Supabase: SQL Editor > New query > Run.
create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.records (
  collection text not null,
  id text not null,
  data jsonb not null,
  primary key (collection, id)
);

alter table public.members enable row level security;
alter table public.records enable row level security;

-- Nobody without an account can reach the data. An account must also be a member.
revoke all on public.members, public.records from anon, authenticated;
grant select on public.members to authenticated;
grant select, insert, update, delete on public.records to authenticated;

create policy "see own membership" on public.members
  for select to authenticated using (user_id = (select auth.uid()));

create policy "members use records" on public.records
  for all to authenticated
  using (exists (select 1 from public.members m where m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.members m where m.user_id = (select auth.uid())));

-- After creating the partners' accounts (Authentication > Users), make them members:
-- insert into public.members (user_id)
-- select id from auth.users where email in ('partner1@example.com', 'partner2@example.com');
