# Commands
- Install: npm install
- Dev server: npm run dev
- Unit tests: npm test (one file: npx vitest run src/pages/Home.test.jsx)
- E2E tests: npm run test:e2e (Playwright, real Supabase, starts its own dev server on :5174)
- Before calling anything done: npm run check (lint + build + unit tests).
  A Stop hook in .claude/settings.json enforces this.
- Before a feature is merged: npm run check:all (adds e2e)
- Live site: https://seattle-spots.vercel.app (Vercel project me-f71c/seattle-spots).
  Smoke test it after a deploy: SMOKE_URL=https://seattle-spots.vercel.app npm run test:smoke
- Deploying or changing Vercel env vars affects the live site; confirm with the user first.

# Testing rules
- Every feature ships with tests: unit tests for components/logic and an e2e test for each user flow.
  A feature isn't done until npm run check:all is green.
- Unit tests mock Supabase with src/test/supabaseMock.js:
  vi.mock("../client", () => import("../test/supabaseMock")) then supabaseMock.setHandler(...).
- Pages that navigate are rendered with src/test/renderWithRouter.jsx; assert on the "location" test id.
- E2E tests hit the real database. Every post they create must use uniqueTitle() from e2e/helpers.js
  so cleanupTestPosts() removes it.
- E2E tests sign in as two real test accounts (E2E_USER_A_* / E2E_USER_B_* in .env).
  Supabase rate-limits sign ins, so use signIn(page) / clientFor() from e2e/helpers.js, which sign in
  once per run. Only use signInThroughForm() in tests that are about the sign in form itself.
- Unit tests are signed in as TEST_USER by default; pass { user: null } to renderWithRouter for signed out.

# Supabase
- Client is src/client.js and reads VITE_SUPABASE_URL / VITE_SUPABASE_KEY from .env (see .env.example).
- Only the publishable key is ever used in the frontend. Never add a service-role key to the app or the repo.
- Schema changes (tables, columns, RLS policies, functions) can't be run with the publishable key. Write them
  as the next numbered SQL file in supabase/migrations/ and ask the user to run it in the Supabase SQL editor.
- Column is `imageurl` (lowercase) in the posts table; state in components is `imageUrl`.
- Deleting a post cascades to its comments at the database level.
- Post tags are a fixed list in src/tags.js that must match the posts_tags_valid check in migration 0004
  (max 3 per post). Adding a tag = a new migration replacing that constraint + the entry in src/tags.js.
- RLS-blocked updates/deletes return no error, just 0 rows. Chain .select() and check the row count.
- Users can only write posts.title/description/imageurl and comments.post_id/text (column grants in
  0002). Never send user_id or upvotes from the app. Votes change only through rpc("toggle_vote")
  (0003), and a trigger keeps posts.upvotes in sync with the votes table.

# Conventions
- Styles live in src/App.css (component styles) and src/index.css (fonts, globals, and the color tokens).
  The look is "Ferry Deck" (design: https://claude.ai/artifact/Qrxn5ypaXKxzFJJKPkDXrv). Every color is a
  token with a light value in :root and a dark one in :root[data-theme="dark"]; never hard-code a color
  in App.css or JSX or dark mode breaks. Check new text colors pass 4.5:1 in both themes.
- Icons come from lucide-react with aria-hidden="true"; no emoji or text glyphs as icons.
- Supabase errors must be surfaced to the user, not ignored.

# Git
- Never add Claude/AI attribution to commits or PRs.
- One feature per feat/<name> branch; feature-sized commits. Commit style is in plan.md.
