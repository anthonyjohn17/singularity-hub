-- The public slate is separate from reader feedback. Only an editor can add
-- a display name. Marking feedback reviewed never publishes its contents.
create table public.hub_nominees (
  name text primary key check (
    name=btrim(name) and length(name) between 1 and 70 and name !~ '[[:cntrl:]<>@/]'
  ),
  votes integer not null default 0 check(votes>=0)
);
create unique index hub_nominees_key on public.hub_nominees(lower(name));
alter table public.hub_nominees enable row level security;
revoke all on public.hub_nominees from public,anon,authenticated;
grant select(name,votes) on public.hub_nominees to anon,authenticated;
grant insert(name),delete on public.hub_nominees to authenticated;
create policy public_slate on public.hub_nominees for select to anon,authenticated using(true);
create policy publish_nominee on public.hub_nominees for insert to authenticated
  with check(exists(select 1 from public.hub_editors where user_id=(select auth.uid())));
create policy withdraw_nominee on public.hub_nominees for delete to authenticated
  using(exists(select 1 from public.hub_editors where user_id=(select auth.uid())));

-- One ballot per account, including a private choice awaiting moderation.
-- A primary key on the user prevents multiple simultaneous active votes.
create table public.hub_nomination_votes (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null check (
    name=btrim(name) and length(name) between 1 and 70 and name !~ '[[:cntrl:]<>@/]'
  )
);
create index hub_nomination_choice on public.hub_nomination_votes(lower(name));
alter table public.hub_nomination_votes enable row level security;
revoke all on public.hub_nomination_votes from public,anon,authenticated;
grant select,insert(user_id,name),update(user_id,name),delete on public.hub_nomination_votes to authenticated;
create policy private_ballot on public.hub_nomination_votes for all to authenticated
  using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create trigger throttle before insert or update on public.hub_nomination_votes
  for each row execute function hub_private.throttle(20);

-- Keep anonymous intake bounded without storing network or browser identifiers.
-- A transaction lock makes the queue limit and duplicate check race-safe.
create index hub_feedback_nomination_queue on public.hub_feedback(created_at)
  where kind='nomination';
create index hub_feedback_pending_nominee on public.hub_feedback(lower(message))
  where kind='nomination' and not reviewed and length(message)<=70;
create function hub_private.guard_nomination() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  new.message:=btrim(new.message);
  if length(new.message) not between 1 and 70 or new.message ~ '[[:cntrl:]<>@/]' then
    raise exception 'Enter a name of up to 70 characters.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(12965037);
  if (select count(*) from public.hub_feedback
        where kind='nomination' and created_at>now()-interval '1 minute') >= 60 then
    raise exception 'Please retry in one minute.';
  end if;
  if exists(select 1 from public.hub_feedback where kind='nomination' and not reviewed
            and length(message)<=70 and lower(message)=lower(new.message)) then
    return null;
  end if;
  return new;
end $$;
create trigger guard_nomination before insert on public.hub_feedback
  for each row when (new.kind='nomination') execute function hub_private.guard_nomination();

-- Serialize changes on this small slate, including publication of an already
-- requested name. Never copy private ballot text into the public table.
create function hub_private.publish_nomination() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(12965037);
  select count(*) into new.votes from public.hub_nomination_votes where lower(name)=lower(new.name);
  return new;
end $$;
create trigger publish_nomination before insert on public.hub_nominees
  for each row execute function hub_private.publish_nomination();

create function hub_private.count_nomination() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and lower(old.name)=lower(new.name) then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(12965037);
  if tg_op in ('UPDATE','DELETE') then
    update public.hub_nominees set votes=votes-1 where lower(name)=lower(old.name);
  end if;
  if tg_op in ('INSERT','UPDATE') then
    update public.hub_nominees set votes=votes+1 where lower(name)=lower(new.name);
    if not found then
      insert into public.hub_feedback(kind,message) values('nomination',new.name);
    end if;
  end if;
  return null;
end $$;
create trigger count_nomination after insert or update or delete on public.hub_nomination_votes
  for each row execute function hub_private.count_nomination();

revoke execute on function hub_private.guard_nomination() from public,anon,authenticated;
revoke execute on function hub_private.publish_nomination() from public,anon,authenticated;
revoke execute on function hub_private.count_nomination() from public,anon,authenticated;
