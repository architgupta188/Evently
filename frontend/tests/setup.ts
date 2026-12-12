import "@testing-library/jest-dom/vitest";
import { beforeEach, vi } from "vitest";

beforeEach(() => {
  // Prevent unit tests without explicit fetch/service mocks from hitting local dev servers.
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("Unmocked fetch in test environment")))
  );
});
