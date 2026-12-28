-- Singularity Hub. Apply to a dedicated Supabase project.
create schema if not exists hub_private;
revoke all on schema hub_private from public, anon, authenticated;

-- Membership is assigned by an administrator from a trusted SQL session only.
create table public.hub_editors (
  user_id uuid primary key references auth.users on delete cascade,
  granted_at timestamptz not null default now()
);
alter table public.hub_editors enable row level security;
revoke all on public.hub_editors from public, anon, authenticated;
grant select on public.hub_editors to authenticated;
create policy own_role on public.hub_editors for select to authenticated
  using (user_id = (select auth.uid()));

create table public.hub_entries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,179}$'),
  kind text not null check (kind in ('person','organization','source','idea','episode','chapter','release','forecast','edition','book','research','event')),
  title text not null check (length(trim(title)) between 1 and 300),
  summary text not null default '' check (length(summary) <= 4000),
  body text not null default '' check (length(body) <= 100000),
  source_url text not null default '' check (source_url = '' or (source_url ~ '^https?://[^[:space:]]+$' and length(source_url)<=2048)),
  author text not null default '' check (length(author)<=200),
  topic text not null default '' check (length(topic)<=300),
  metadata jsonb not null default '{}' check (jsonb_typeof(metadata)='object' and octet_length(metadata::text)<=32768),
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', title || ' ' || author || ' ' || topic), 'A') ||
    setweight(to_tsvector('english', summary || ' ' || body), 'B')
  ) stored,
  check (status <> 'published' or
    (trim(summary) <> '' and trim(source_url) <> '' and trim(author) <> ''
     and coalesce(trim(metadata->>'rights'),'') <> '' and published_at is not null)),
  check (kind <> 'forecast' or status <> 'published' or
    (coalesce(metadata->>'stated_at','') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and
     coalesce(trim(metadata->>'criteria'),'') <> '' and
     coalesce(metadata->>'outcome','pending') in ('pending','under_review','fulfilled','partial','not_fulfilled','revised','unresolvable')
     and (coalesce(metadata->>'outcome','pending') in ('pending','under_review') or
       coalesce(trim(metadata->>'evidence'),'') <> '')))
);
create index hub_entries_search on public.hub_entries using gin(search_vector);
create index hub_entries_status on public.hub_entries(status, published_at desc);
create index hub_entries_kind on public.hub_entries(kind,updated_at desc);
alter table public.hub_entries enable row level security;
revoke all on public.hub_entries from public, anon, authenticated;
grant select on public.hub_entries to anon, authenticated;
grant insert(slug,kind,title,summary,body,source_url,author,topic,metadata,status),
      update(kind,title,summary,body,source_url,author,topic,metadata,status) on public.hub_entries to authenticated;
create policy public_read on public.hub_entries for select to anon,authenticated using (status='published');
create policy editorial_access on public.hub_entries for all to authenticated
  using (exists(select 1 from public.hub_editors))
  with check (exists(select 1 from public.hub_editors));

create table public.hub_revisions (
  entry_id uuid not null references public.hub_entries(id),
  version integer not null,
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users(id) on delete set null,
  snapshot jsonb not null,
  primary key (entry_id,version)
);
create index hub_revisions_actor on public.hub_revisions(changed_by);
alter table public.hub_revisions enable row level security;
revoke all on public.hub_revisions from public, anon, authenticated;
grant select on public.hub_revisions to authenticated;
create policy editorial_audit on public.hub_revisions for select to authenticated
  using (exists(select 1 from public.hub_editors));

create function hub_private.revise() returns trigger language plpgsql
set search_path = '' as $$
begin
  if tg_op='INSERT' and new.status not in ('draft','review') then
    raise exception 'Start with a draft or review.';
  elsif tg_op='UPDATE' then
    if new.status='published' and old.status<>'review' then
      raise exception 'Ready the entry for review before publication.';
    end if;
    if old.status='review' and new.status='published' and
       (to_jsonb(new) - 'status' - 'search_vector') is distinct from (to_jsonb(old) - 'status' - 'search_vector') then
      raise exception 'Save the changed text for review before publishing.';
    end if;
    new.version := old.version+1;
  end if;
  new.updated_at := now();
  if new.status='published' then new.published_at := now(); end if;
  return new;
end $$;
create trigger revise before insert or update on public.hub_entries
  for each row execute function hub_private.revise();

-- Trigger-only access keeps the audit log append-only for all clients.
create function hub_private.log_revision() returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.hub_revisions(entry_id,version,changed_by,snapshot)
  values(new.id,new.version,auth.uid(),to_jsonb(new)-'search_vector');
  return new;
end $$;
create trigger log_revision after insert or update on public.hub_entries
  for each row execute function hub_private.log_revision();

create table public.hub_preferences (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check(kind in ('save','follow','think','read','alert')),
  item_id text not null check(length(item_id) between 1 and 500),
  created_at timestamptz not null default now(),
  primary key(user_id,kind,item_id)
);
alter table public.hub_preferences enable row level security;
revoke all on public.hub_preferences from public,anon,authenticated;
grant select,insert(kind,item_id),delete on public.hub_preferences to authenticated;
create policy owner on public.hub_preferences for all to authenticated
  using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- Maps stable numeric IDs in the asset bundle and the authored slugs to votes.
create table public.hub_votes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_id text not null check(length(item_id) between 1 and 180),
  choice text not null check(choice in ('agree','disagree','unsure')),
  updated_at timestamptz not null default now(),
  primary key(user_id,item_id)
);
create index hub_votes_item on public.hub_votes(item_id);
alter table public.hub_votes enable row level security;
revoke all on public.hub_votes from public,anon,authenticated;
grant select,insert(user_id,item_id,choice),update(user_id,item_id,choice),delete on public.hub_votes to authenticated;
create policy owner on public.hub_votes for all to authenticated
  using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create table public.hub_poll_totals (
  item_id text primary key,
  agree int not null default 0 check(agree>=0),
  disagree int not null default 0 check(disagree>=0),
  unsure int not null default 0 check(unsure>=0)
);
alter table public.hub_poll_totals enable row level security;
revoke all on public.hub_poll_totals from public,anon,authenticated;
grant select on public.hub_poll_totals to anon,authenticated;
create policy totals_only on public.hub_poll_totals for select to anon,authenticated using(true);

-- Atomic deltas serialize concurrent writes on each item's counter.
create function hub_private.tally() returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  if tg_op='INSERT' then
    insert into public.hub_poll_totals(item_id) values(new.item_id) on conflict do nothing;
  end if;
  if tg_op in ('UPDATE','DELETE') then
    update public.hub_poll_totals set
      agree=agree-(old.choice='agree')::int, disagree=disagree-(old.choice='disagree')::int,
      unsure=unsure-(old.choice='unsure')::int where item_id=old.item_id;
  end if;
  if tg_op in ('INSERT','UPDATE') then
    update public.hub_poll_totals set
      agree=agree+(new.choice='agree')::int, disagree=disagree+(new.choice='disagree')::int,
      unsure=unsure+(new.choice='unsure')::int where item_id=new.item_id;
  end if;
  return null;
end $$;
create trigger tally after insert or update or delete on public.hub_votes
  for each row execute function hub_private.tally();

create table public.hub_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_id text not null check(length(item_id) between 1 and 180),
  body text not null check(length(trim(body)) between 1 and 2000),
  display_name text not null default 'Reader' check(length(trim(display_name)) between 1 and 60),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check(status in ('pending','published','hidden'))
);
create index hub_comments_item on public.hub_comments(item_id,created_at desc);
create index hub_comments_owner on public.hub_comments(user_id);
alter table public.hub_comments enable row level security;
revoke all on public.hub_comments from public,anon,authenticated;
grant select(id,item_id,display_name,body,created_at,status) on public.hub_comments to anon,authenticated;
grant insert(item_id,display_name,body),update(status) on public.hub_comments to authenticated;
create policy published on public.hub_comments for select to anon,authenticated using(status='published');
create policy view_own on public.hub_comments for select to authenticated using(user_id=(select auth.uid()));
create policy add_comment on public.hub_comments for insert to authenticated with check(user_id=(select auth.uid()) and status='pending');
create policy moderate on public.hub_comments for all to authenticated
  using (exists(select 1 from public.hub_editors))
  with check (exists(select 1 from public.hub_editors));

create table public.hub_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check(length(trim(title)) between 1 and 300),
  summary text not null check(length(summary)<=4000),
  source_url text not null default '' check(source_url='' or (source_url ~ '^https?://[^[:space:]]+$' and length(source_url)<=2048)),
  author text not null check(length(author)<=200),
  topic text not null default '' check(length(topic)<=300),
  metadata jsonb not null default '{}' check(jsonb_typeof(metadata)='object' and octet_length(metadata::text)<=16384),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check(status in ('pending','reviewed','dismissed'))
);
create index hub_submission_owner on public.hub_submissions(user_id);
alter table public.hub_submissions enable row level security;
revoke all on public.hub_submissions from public,anon,authenticated;
grant select, insert(title,summary,source_url,author,topic,metadata),update(status) on public.hub_submissions to authenticated;
create policy view_own on public.hub_submissions for select to authenticated using(user_id=(select auth.uid()));
create policy submit on public.hub_submissions for insert to authenticated with check(user_id=(select auth.uid()) and status='pending');
create policy moderate on public.hub_submissions for all to authenticated
  using (exists(select 1 from public.hub_editors))
  with check (exists(select 1 from public.hub_editors));

create table hub_private.rate_limits (
  user_id uuid not null references auth.users on delete cascade,
  action text not null,
  minute timestamptz not null,
  hits integer not null,
  primary key(user_id,action)
);
alter table hub_private.rate_limits enable row level security;
create function hub_private.throttle() returns trigger language plpgsql security definer
set search_path = '' as $$
declare
  caller uuid := auth.uid();
  attempts integer;
begin
  if caller is null or new.user_id <> caller then raise exception 'Sign in required.'; end if;
  if tg_table_name='hub_votes' then
    if tg_op='UPDATE' and new.item_id<>old.item_id then raise exception 'Item cannot change.'; end if;
    new.updated_at := now();
  end if;
  insert into hub_private.rate_limits as r (user_id,action,minute,hits)
    values(caller,tg_table_name,date_trunc('minute',now()),1)
    on conflict(user_id,action) do update set
    minute=excluded.minute,hits=case when r.minute=excluded.minute then r.hits+1 else 1 end
    returning hits into attempts;
  if attempts > tg_argv[0]::int then raise exception 'Too many requests. Retry in one minute.'; end if;
  return new;
end $$;
create trigger throttle before insert or update on public.hub_votes for each row execute function hub_private.throttle(60);
create trigger throttle before insert on public.hub_comments for each row execute function hub_private.throttle(6);
create trigger throttle before insert on public.hub_submissions for each row execute function hub_private.throttle(4);
create trigger throttle before insert on public.hub_preferences for each row execute function hub_private.throttle(90);
revoke execute on all functions in schema hub_private from public,anon,authenticated;

-- One public entry can link to many other entities and the people / sources
-- they reference. An edge is only readable when both endpoints are visible.
create table public.hub_links (
  subject uuid not null references public.hub_entries on delete cascade,
  object uuid not null references public.hub_entries on delete cascade,
  relation text not null check (relation in ('authored','attributed_to','cites','supports','contradicts','appeared_in','affiliated_with','related','chapter_of')),
  effective_date date,
  primary key(subject,object,relation),
  check(subject<>object)
);
create index hub_links_object on public.hub_links(object);
alter table public.hub_links enable row level security;
revoke all on public.hub_links from public,anon,authenticated;
grant select on public.hub_links to anon,authenticated;
grant insert,update,delete on public.hub_links to authenticated;
create policy public_links on public.hub_links for select to anon,authenticated
  using (exists(select 1 from public.hub_entries where id=subject) and exists(select 1 from public.hub_entries where id=object));
create policy edit_links on public.hub_links for all to authenticated
  using (exists(select 1 from public.hub_editors)) with check (exists(select 1 from public.hub_editors));

create function hub_private.validate_item() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.item_id ~ '^idea:[A-Za-z0-9_./-]+$' or exists (
    select 1 from public.hub_entries where kind='forecast' and status='published' and slug=new.item_id
  ) then return new; end if;
  raise exception 'This item is unavailable.';
end $$;
create trigger valid_item before insert or update on public.hub_votes for each row execute function hub_private.validate_item();
create trigger valid_item before insert on public.hub_comments for each row execute function hub_private.validate_item();
revoke execute on function hub_private.validate_item() from public,anon,authenticated;
