-- 0003: One vote per user (F3)
--
-- Run this whole file once in the Supabase SQL editor.
--
-- After this:
--   * each signed-in user can upvote a post once; voting again removes it
--   * posts.upvotes is kept in sync by the database, never written by users
--   * toggle_vote() replaces upvote_post() from 0002

-- 1. One row per (user, post) vote. The primary key makes a second vote impossible.
create table if not exists public.votes (
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  post_id    bigint not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create index if not exists votes_post_id_idx on public.votes (post_id);

alter table public.votes enable row level security;

-- Users only ever see and change their own votes. The totals live on posts.upvotes.
revoke all on public.votes from anon, authenticated;
grant select, delete      on public.votes to authenticated;
grant insert (post_id)    on public.votes to authenticated;

create policy "Users can see their own votes"
  on public.votes for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can vote as themselves"
  on public.votes for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can remove their own votes"
  on public.votes for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2. Keep posts.upvotes in step with the votes table.
--    Adding/subtracting 1 (instead of recounting) locks the post row, so two
--    people voting at the same moment can't lose a vote.
create or replace function public.sync_post_upvotes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set upvotes = coalesce(upvotes, 0) + 1 where id = new.post_id;
  else
    update public.posts set upvotes = greatest(coalesce(upvotes, 0) - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists votes_sync_upvotes on public.votes;
create trigger votes_sync_upvotes
  after insert or delete on public.votes
  for each row execute function public.sync_post_upvotes();

-- 3. Start every post's count from its real number of votes (0 for now).
update public.posts p
   set upvotes = (select count(*) from public.votes v where v.post_id = p.id);

-- 4. Toggle the signed-in user's vote on a post.
--    Returns one row (voted, upvotes) with the new state, or no rows if the
--    post doesn't exist. Runs as the caller, so the votes policies apply.
create or replace function public.toggle_vote(target_post_id bigint)
returns table (voted boolean, upvotes bigint)
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not exists (select 1 from public.posts p where p.id = target_post_id) then
    return;
  end if;

  delete from public.votes v
   where v.user_id = auth.uid() and v.post_id = target_post_id;

  if found then
    voted := false;
  else
    insert into public.votes (post_id) values (target_post_id);
    voted := true;
  end if;

  select p.upvotes into upvotes from public.posts p where p.id = target_post_id;
  return next;
end;
$$;

revoke execute on function public.toggle_vote(bigint) from public, anon;
grant execute on function public.toggle_vote(bigint) to authenticated;

-- 5. The old "add 1 every click" function is gone.
drop function if exists public.upvote_post(bigint);
