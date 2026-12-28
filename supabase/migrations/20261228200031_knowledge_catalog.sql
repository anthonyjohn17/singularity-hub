-- Immutable evidence catalog. Editable text lives in hub_entries with history.
create table public.hub_people (
  id text primary key, name text not null unique, role text not null, context text not null,
  portrait text, links jsonb not null default '{}', career_checked text,
  search_vector tsvector generated always as (to_tsvector('simple', name || ' ' || role || ' ' || context)) stored
);
create index hub_people_search on public.hub_people using gin(search_vector);
create table public.hub_organizations (name text primary key);
create table public.hub_sources (
  url text primary key check(url ~ '^https?://[^[:space:]]+$'),
  imported_at timestamptz not null default now(),
  source_set text not null default 'authorized-public-catalog-v1'
);
create table public.hub_affiliations (
  person_id text not null references public.hub_people(id),
  organization text not null references public.hub_organizations(name),
  ordinal integer not null, role text not null, period text, assessment text,
  source_url text references public.hub_sources(url),
  primary key(person_id,ordinal)
);
create index hub_affiliations_org on public.hub_affiliations(organization);
create index hub_affiliations_source on public.hub_affiliations(source_url);
create table public.hub_works (
  id text primary key, person_id text references public.hub_people(id), kind text not null,
  title text not null, summary text not null, publisher text, date_label text not null,
  source_url text references public.hub_sources(url), href text not null,
  tags text[] not null, format text, video_id text, at_seconds integer,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', title),'A') || setweight(to_tsvector('english', summary),'B')
  ) stored
);
create index hub_works_search on public.hub_works using gin(search_vector);
create index hub_works_person_date on public.hub_works(person_id,date_label desc);
create index hub_works_source on public.hub_works(source_url);
create table public.hub_ideas (
  work_id text primary key references public.hub_works(id),
  subject text not null, topic text not null, question text
);
create table public.hub_forecast_attribution (
  entry_id uuid primary key references public.hub_entries(id),
  person_id text not null references public.hub_people(id),
  source_url text references public.hub_sources(url), stated_at date not null
);
create index hub_forecast_person on public.hub_forecast_attribution(person_id);
create index hub_forecast_source on public.hub_forecast_attribution(source_url);

do $$
declare t text;
begin
  foreach t in array array['hub_people','hub_sources','hub_organizations','hub_affiliations','hub_works','hub_ideas','hub_forecast_attribution'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select on public.%I to anon,authenticated',t);
    if t='hub_forecast_attribution' then
      execute format('create policy published_forecasts on public.%I for select to anon,authenticated using (exists (select 1 from public.hub_entries where id=entry_id and status=''published''))',t);
    else
      execute format('create policy read_catalog on public.%I for select to anon,authenticated using (true)',t);
    end if;
  end loop;
end $$;

-- Explicitly restrict service-maintained throttle counters from all API callers.
create policy internal_only on hub_private.rate_limits for all to anon,authenticated using (false) with check (false);
