import { vi } from "vitest";

export type RecordedRequest = {
  /** "METHOD /path", without the query string. */
  line: string;
  url: URL;
  headers: Headers;
  body: string | null;
};

/**
 * Replace `fetch` and record every request, so a test can assert exactly
 * which requests a screen or a write makes: its request budget.
 *
 *   const requests = recordRequests(() => Response.json({ items: [] }));
 *   render(<Items />);
 *   await screen.findByText("No items yet");
 *   expect(reads(requests)).toEqual(["GET /api/items"]);
 */
export function recordRequests(
  respond: (request: RecordedRequest) => Response | Promise<Response>,
): RecordedRequest[] {
  const requests: RecordedRequest[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), "http://test");
    const method = (init?.method ?? "GET").toUpperCase();
    const request = {
      line: `${method} ${url.pathname}`,
      url,
      headers: new Headers(init?.headers),
      body: typeof init?.body === "string" ? init.body : null,
    };
    requests.push(request);
    return respond(request);
  });
  return requests;
}

/** The sorted GET lines, to compare with a screen's read budget. */
export function reads(requests: RecordedRequest[]): string[] {
  return requests
    .filter((r) => r.line.startsWith("GET "))
    .map((r) => r.line)
    .sort();
}
