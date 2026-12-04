// A fake Supabase client for unit tests.
//
import { vi } from "vitest";

// Every query chain (supabase.from("posts").select().eq("id", 1)...) is recorded
// as { table, ops } where ops is a list like [["select"], ["eq", "id", 1]].
// When the chain is awaited, the current handler decides the response.
//
// Usage in a test file:
//   vi.mock("../client", async () => await import("../test/supabaseMock"));
//   supabaseMock.setHandler((table, ops) => ({ data: [...], error: null }));

const METHODS = [
  "select",
  "insert",
  "update",
  "delete",
  "upsert",
  "eq",
  "neq",
  "in",
  "ilike",
  "contains",
  "order",
  "range",
  "limit",
  "single",
  "maybeSingle",
];

const defaultHandler = () => ({ data: null, error: null });

let handler = defaultHandler;
let calls = [];
let session = null;
let authListeners = [];

const emitAuth = (event, nextSession) => {
  session = nextSession;
  authListeners.forEach((listener) => listener(event, nextSession));
};

const ok = (data = {}) => Promise.resolve({ data, error: null });

// Fake supabase.auth. Each method is a vi.fn so tests can override it with
// mockResolvedValueOnce and assert on how it was called.
const createAuth = () => ({
  getSession: vi.fn(() => ok({ session })),
  onAuthStateChange: vi.fn((listener) => {
    authListeners.push(listener);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            authListeners = authListeners.filter((l) => l !== listener);
          },
        },
      },
    };
  }),
  signInWithPassword: vi.fn(() => ok({ session: null, user: null })),
  signUp: vi.fn(() => ok({ session: null, user: null })),
  signOut: vi.fn(() => {
    emitAuth("SIGNED_OUT", null);
    return Promise.resolve({ error: null });
  }),
});

let auth = createAuth();

// supabase.rpc(name, args) is recorded as table "rpc:<name>" with op ["rpc", args]
const rpc = (name, args) => {
  const call = { table: `rpc:${name}`, ops: [["rpc", args]] };
  calls.push(call);
  return Promise.resolve().then(() => handler(call.table, call.ops));
};

const from = (table) => {
  const ops = [];
  const builder = {};

  for (const method of METHODS) {
    builder[method] = (...args) => {
      ops.push([method, ...args]);
      return builder;
    };
  }

  builder.then = (resolve, reject) => {
    calls.push({ table, ops });
    return Promise.resolve()
      .then(() => handler(table, ops))
      .then(resolve, reject);
  };

  return builder;
};

export const TEST_USER = { id: "user-1", email: "tester@example.com" };

export const supabaseMock = {
  from,
  rpc,
  get auth() {
    return auth;
  },
  // Start the test signed in as `user` (or signed out with null)
  setUser(user) {
    session = user ? { user } : null;
  },
  // Simulate Supabase reporting a sign in / sign out after the page loaded
  emitAuth(event, user) {
    emitAuth(event, user ? { user } : null);
  },
  setHandler(fn) {
    handler = fn;
  },
  get calls() {
    return calls;
  },
  // Calls on a table that used a given method, e.g. callsFor("posts", "update")
  callsFor(table, method) {
    return calls.filter(
      (call) =>
        call.table === table && call.ops.some(([name]) => name === method),
    );
  },
  reset() {
    handler = defaultHandler;
    calls = [];
    session = null;
    authListeners = [];
    auth = createAuth();
  },
};

// Lets test files do: vi.mock("../client", () => import("../test/supabaseMock"))
export const supabase = supabaseMock;

// Helpers for reading recorded ops
export const opArgs = (call, method) =>
  call.ops.find(([name]) => name === method)?.slice(1);
export const hasOp = (ops, method) => ops.some(([name]) => name === method);
