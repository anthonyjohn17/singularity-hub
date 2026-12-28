create table public.hub_feedback (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 kind text not null check (kind in ('nomination','support','correction','suggestion','removal','subscription','unsubscribe')),
 message text not null check (length(trim(message)) between 1 and 3000),
 record text not null default '' check (length(record)<=500),
 email text not null default '' check(length(email)<=254),
 reviewed boolean not null default false
);
alter table public.hub_feedback enable row level security;
revoke all on public.hub_feedback from public,anon,authenticated;
grant insert(kind,message,record,email) on public.hub_feedback to anon,authenticated;
grant select,update(reviewed) on public.hub_feedback to authenticated;
create policy submit_feedback on public.hub_feedback for insert to anon,authenticated with check
(not reviewed and (kind not in ('subscription','unsubscribe') or email like '%_@_%._%'));
create policy review_feedback on public.hub_feedback for select to authenticated using(exists(select 1 from public.hub_editors));
create policy mark_reviewed on public.hub_feedback for update to authenticated using(exists(select 1 from public.hub_editors));
