-- 0002: Accounts and ownership (F2)
--
-- Run this whole file once in the Supabase SQL editor.
--
-- After this:
--   * anyone can read posts and comments
--   * only signed-in users can create posts and comments
--   * only a post's author can edit or delete it
--   * users can only write title/description/image (and post_id/text on comments)
--   * upvoting goes through upvote_post(), which can only add 1
--
-- Posts made before this migration have no author, so nobody can edit or
-- delete them from the app. They can still be read and upvoted.

-- 1. Who wrote each post and comment.
--    The default fills in the signed-in user, so the app never sends user_id itself.
alter table public.posts
  add column if not exists user_id uuid default auth.uid()
  references auth.users (id) on delete cascade;

alter table public.comments
  add column if not exists user_id uuid default auth.uid()
  references auth.users (id) on delete cascade;

-- New posts start at 0 upvotes in the database, so the app never sends a count.
alter table public.posts alter column upvotes set default 0;

-- 2. Column permissions. RLS decides which rows a user can touch; these decide
--    which columns. Users can only ever write the text fields themselves, so
--    nobody can create a post with 999999 upvotes or edit their own count.
revoke insert, update on public.posts    from anon, authenticated;
revoke insert, update on public.comments from anon, authenticated;
grant insert (title, description, imageurl) on public.posts    to authenticated;
grant update (title, description, imageurl) on public.posts    to authenticated;
grant insert (post_id, text)                on public.comments to authenticated;

-- 3. Remove the fully open policies from 0001.
drop policy if exists "Public read posts"      on public.posts;
drop policy if exists "Public insert posts"    on public.posts;
drop policy if exists "Public update posts"    on public.posts;
drop policy if exists "Public delete posts"    on public.posts;
drop policy if exists "Public read comments"   on public.comments;
drop policy if exists "Public insert comments" on public.comments;

-- 4. Posts
create policy "Anyone can read posts"
  on public.posts for select
  to anon, authenticated
  using (true);

create policy "Signed-in users can create their own posts"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Authors can edit their posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Authors can delete their posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Comments
create policy "Anyone can read comments"
  on public.comments for select
  to anon, authenticated
  using (true);

create policy "Signed-in users can comment as themselves"
  on public.comments for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 6. Upvotes.
--    Authors are the only ones who can update a post now, so upvoting needs its
--    own path. This function runs with elevated rights but can only add 1 to one
--    post, and only signed-in users can call it. Returns the new count, or null
--    if the post doesn't exist.
create or replace function public.upvote_post(target_post_id bigint)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.posts
     set upvotes = coalesce(upvotes, 0) + 1
   where id = target_post_id
  returning upvotes;
$$;

revoke execute on function public.upvote_post(bigint) from public, anon;
grant execute on function public.upvote_post(bigint) to authenticated;
