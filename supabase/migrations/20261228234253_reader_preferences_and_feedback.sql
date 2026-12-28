-- Legacy records remain reviewable, including short feedback and old requests.
-- Apply the same ten-code-point minimum as the forms after JS whitespace trim.
-- Nominations retain their own validation and may contain very short names.
alter policy submit_feedback on public.hub_feedback with check (
  not reviewed and (
    kind = 'nomination' or (
      kind in ('support','correction','suggestion','removal') and
      char_length(btrim(message,
        U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF'
      )) >= 10
    )
  )
);

-- Read only the caller's current, confirmed Auth address. Never trust a
-- client-supplied address, user metadata, or an obsolete email in a JWT.
create function hub_private.confirmed_reader_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(btrim(email)) from auth.users
  where id = (select auth.uid()) and email_confirmed_at is not null
$$;
revoke all on function hub_private.confirmed_reader_email() from public, anon, authenticated;
grant execute on function hub_private.confirmed_reader_email() to authenticated;

-- This table holds preferences only. No newsletter delivery is enabled.
-- Old anonymous requests cannot grant affirmative consent. Only a confirmed
-- account can activate its topics or withdraw consent for its own address.
create table public.hub_subscriptions (
  email text primary key check (email = lower(btrim(email)) and length(email) between 1 and 254),
  user_id uuid references auth.users(id) on delete cascade,
  posts boolean not null,
  collections boolean not null,
  status text not null check (status in ('pending','active','unsubscribed')),
  updated_at timestamptz not null default now(),
  check (status <> 'active' or (user_id is not null and (posts or collections))),
  check (status <> 'unsubscribed' or not (posts or collections))
);
create index hub_subscriptions_owner on public.hub_subscriptions(user_id);
alter table public.hub_subscriptions enable row level security;
revoke all on public.hub_subscriptions from public, anon, authenticated;
grant select(email,posts,collections,status,updated_at), insert(email,posts,collections,status),
  update(email,posts,collections,status) on public.hub_subscriptions to authenticated;
create policy manage_own_subscription on public.hub_subscriptions for all to authenticated
  using (email = (select hub_private.confirmed_reader_email())
    and (user_id is null or user_id = (select auth.uid())))
  with check (email = (select hub_private.confirmed_reader_email())
    and user_id = (select auth.uid()) and status in ('active','unsubscribed'));

-- Preserve the latest request per address. If timestamps tie, opt-out wins.
insert into public.hub_subscriptions (email,posts,collections,status,updated_at)
select distinct on (lower(btrim(email)))
  lower(btrim(email)),
  kind = 'subscription' and 'posts' = any(string_to_array(replace(message,' ',''),',')),
  kind = 'subscription' and 'collections' = any(string_to_array(replace(message,' ',''),',')),
  case when kind = 'unsubscribe' then 'unsubscribed' else 'pending' end,
  created_at
from public.hub_feedback
where kind in ('subscription','unsubscribe') and btrim(email) <> ''
order by lower(btrim(email)), created_at desc, (kind = 'unsubscribe') desc, id desc;

create function hub_private.touch_subscription() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.user_id := auth.uid();
  new.updated_at := now();
  return new;
end $$;
revoke all on function hub_private.touch_subscription() from public, anon, authenticated;
create trigger touch_subscription before insert or update on public.hub_subscriptions
  for each row execute function hub_private.touch_subscription();
