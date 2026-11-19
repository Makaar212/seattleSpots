import { createClient } from "@supabase/supabase-js";

// Every post an e2e test creates starts with this prefix so cleanup can find it.
export const E2E_PREFIX = "e2e-test";

export const uniqueTitle = (label) =>
  `${E2E_PREFIX} ${label} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

const supabase = () =>
  createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_KEY);

// Removes any posts left behind by e2e tests (comments cascade).
export const cleanupTestPosts = async () => {
  const { error } = await supabase()
    .from("posts")
    .delete()
    .like("title", `${E2E_PREFIX}%`);
  if (error) throw new Error(`e2e cleanup failed: ${error.message}`);
};

// Creates a post directly in the database, for tests that don't care about the form.
export const seedPost = async (fields) => {
  const { data, error } = await supabase()
    .from("posts")
    .insert({ upvotes: 0, ...fields })
    .select()
    .single();
  if (error) throw new Error(`e2e seed failed: ${error.message}`);
  return data;
};
