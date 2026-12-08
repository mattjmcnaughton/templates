import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  // Unmount what each test rendered (auto-cleanup needs vitest globals).
  cleanup();
  // Undo pinClock() (tests/clock.ts) so no test inherits another's clock.
  vi.useRealTimers();
});
