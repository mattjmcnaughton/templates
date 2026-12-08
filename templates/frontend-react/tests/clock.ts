import { vi } from "vitest";

/**
 * A fixed instant for tests whose result depends on today's date. A test that
 * hard-codes a date while the code reads the real clock passes on the day it
 * was written and fails later.
 */
export const FIXED_NOW = new Date("2030-01-15T12:00:00Z");

/** Pin `Date` (and `Date.now()`) to `at`; timers and promises keep running. */
export function pinClock(at: Date = FIXED_NOW): void {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(at);
}
