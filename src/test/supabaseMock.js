// A fake Supabase client for unit tests.
//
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
  "order",
  "range",
  "limit",
  "single",
  "maybeSingle",
];

const defaultHandler = () => ({ data: null, error: null });

let handler = defaultHandler;
let calls = [];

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

export const supabaseMock = {
  from,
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
  },
};

// Lets test files do: vi.mock("../client", () => import("../test/supabaseMock"))
export const supabase = supabaseMock;

// Helpers for reading recorded ops
export const opArgs = (call, method) =>
  call.ops.find(([name]) => name === method)?.slice(1);
export const hasOp = (ops, method) => ops.some(([name]) => name === method);
