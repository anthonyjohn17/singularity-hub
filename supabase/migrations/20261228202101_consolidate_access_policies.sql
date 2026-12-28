-- A single policy check per role and command. Anonymous sessions can never
-- access the membership table or unpublished content.
alter policy public_read on public.hub_entries to anon;
drop policy editorial_access on public.hub_entries;
create policy member_read on public.hub_entries for select to authenticated
  using (status='published' or exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
create policy author_entry on public.hub_entries for insert to authenticated
  with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
create policy revise_entry on public.hub_entries for update to authenticated
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())))
  with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));

drop policy edit_links on public.hub_links;
create policy add_link on public.hub_links for insert to authenticated
  with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
create policy update_link on public.hub_links for update to authenticated
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid()))) with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
create policy remove_link on public.hub_links for delete to authenticated
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));

alter policy published on public.hub_comments to anon;
drop policy moderate on public.hub_comments;
alter policy view_own on public.hub_comments
  using (status='published' or user_id=(select auth.uid()) or exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
create policy moderate on public.hub_comments for update to authenticated
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid()))) with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));

drop policy moderate on public.hub_submissions;
alter policy view_own on public.hub_submissions
  using (user_id=(select auth.uid()) or exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
create policy moderate on public.hub_submissions for update to authenticated
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid()))) with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));

alter policy editorial_audit on public.hub_revisions
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
alter policy review_feedback on public.hub_feedback
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));
alter policy mark_reviewed on public.hub_feedback
  using (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())))
  with check (exists(select 1 from public.hub_editors e where e.user_id=(select auth.uid())));

-- Store votes and comments only on published forecasts or catalog ideas.
create or replace function hub_private.validate_item() returns trigger language plpgsql set search_path = '' as $$
begin
  if (left(new.item_id,5)='idea:' and exists (
    select 1 from public.hub_ideas where work_id=substring(new.item_id from 6)
  )) or exists (
    select 1 from public.hub_entries where kind='forecast' and status='published' and slug=new.item_id
  ) then return new; end if;
  raise exception 'This item is unavailable.';
end $$;
