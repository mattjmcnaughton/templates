import { afterEach, describe, expect, it, vi } from "vitest";

import { apiFetch, apiWrite, setSession } from "@/lib/api";
import { recordRequests } from "../../tests/requests";

afterEach(() => {
  vi.unstubAllGlobals();
  setSession(undefined);
});

describe("apiFetch", () => {
  it("returns the decoded body on success", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ status: "ok" }));
    await expect(apiFetch<{ status: string }>("/healthz")).resolves.toEqual({ status: "ok" });
  });

  it("surfaces non-2xx responses as errors", async () => {
    vi.stubGlobal(
      "fetch",
      async () => new Response("nope", { status: 500, statusText: "Server Error" }),
    );
    await expect(apiFetch("/healthz")).rejects.toThrow("API error: 500");
  });
});

describe("apiWrite", () => {
  const me = { email: "me@example.test", csrf_token: "old" };

  it("sends one request with the loaded session's token, and no session read", async () => {
    setSession(me);
    const requests = recordRequests(() => Response.json({ id: 1 }));
    await expect(apiWrite("/api/items", { method: "POST", body: { n: 1 } })).resolves.toEqual({
      id: 1,
    });
    expect(requests.map((r) => r.line)).toEqual(["POST /api/items"]);
    expect(requests[0].headers.get("x-csrf-token")).toBe("old");
  });

  it("renews a stale token and retries once with the same body and key", async () => {
    setSession(me);
    const requests = recordRequests((request) => {
      if (request.line === "GET /api/auth/session") {
        return Response.json({ ...me, csrf_token: "new" });
      }
      return request.headers.get("x-csrf-token") === "new"
        ? Response.json({ id: 1 })
        : new Response(null, { status: 403 });
    });
    await apiWrite("/api/items", { method: "POST", body: { n: 1 } });
    expect(requests.map((r) => r.line)).toEqual([
      "POST /api/items",
      "GET /api/auth/session",
      "POST /api/items",
    ]);
    const [first, , retry] = requests;
    expect(retry.body).toBe(first.body);
    expect(retry.headers.get("idempotency-key")).toBe(first.headers.get("idempotency-key"));
  });

  it("never retries for a different person", async () => {
    setSession(me);
    const requests = recordRequests((request) =>
      request.line === "GET /api/auth/session"
        ? Response.json({ email: "you@example.test", csrf_token: "theirs" })
        : new Response(null, { status: 401 }),
    );
    await expect(apiWrite("/api/items", { method: "POST" })).rejects.toMatchObject({
      kind: "wrong_user",
    });
    expect(requests.filter((r) => r.line === "POST /api/items")).toHaveLength(1);
  });
});
