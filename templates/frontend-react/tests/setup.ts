import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";

// Undo pinClock() (tests/clock.ts) so no test inherits another's clock.
afterEach(() => {
  vi.useRealTimers();
});
