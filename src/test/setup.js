import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { supabaseMock } from "./supabaseMock";

afterEach(() => {
  cleanup();
  supabaseMock.reset();
});
