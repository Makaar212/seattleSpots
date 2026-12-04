-- 0004: Tags on posts
--
-- Run this whole file once in the Supabase SQL editor.
--
-- Each post gets up to 3 tags from a fixed list. The list here must match
-- src/tags.js; to add a tag later, write a new migration that replaces the
-- posts_tags_valid constraint and add the tag to src/tags.js.

alter table public.posts
  add column if not exists tags text[] not null default '{}';

alter table public.posts
  drop constraint if exists posts_tags_valid;

alter table public.posts
  add constraint posts_tags_valid check (
    tags <@ array[
      'restaurants',
      'fast-food',
      'coffee',
      'bars',
      'activities',
      'parks',
      'walks',
      'run-bike',
      'views',
      'arts'
    ]::text[]
    and cardinality(tags) <= 3
  );

-- Makes "posts tagged parks" fast once there are lots of posts
create index if not exists posts_tags_idx on public.posts using gin (tags);

-- Authors can set tags when creating or editing their own posts.
-- (Row-level security from 0002 still limits edits to the author.)
grant insert (tags) on public.posts to authenticated;
grant update (tags) on public.posts to authenticated;
