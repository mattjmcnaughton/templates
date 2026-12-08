const API_BASE = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** "wrong_user": a different person signed in while the write was pending. */
    readonly kind: "http" | "wrong_user" = "http",
  ) {
    super(message);
  }
}

/** Who is signed in, and the CSRF token their writes carry. */
export type BrowserSession = { email: string; csrf_token: string };

let session: BrowserSession | undefined;

/** Remember the session the page loaded, so writes never fetch it first. */
export function setSession(next: BrowserSession | undefined): void {
  session = next;
}

/** Read the session from the server (python-web's `GET /api/auth/session`). */
export async function readSession(): Promise<BrowserSession> {
  const next = await apiFetch<BrowserSession>("/api/auth/session", { cache: "no-store" });
  setSession(next);
  return next;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { credentials: "same-origin", ...init });
  if (!res.ok) {
    throw new ApiError(res.status, `API error: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export type Write = { method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

/**
 * Send a write with the session already loaded: no session request before it.
 *
 * When the session expired or its CSRF token is stale (401 or 403), it reads
 * the session once and, if the same person is still signed in, retries once
 * with the same body and the same Idempotency-Key, so the server can tell a
 * retry from a second write. It never retries for a different person.
 */
export async function apiWrite<T>(path: string, write: Write): Promise<T> {
  const body = write.body === undefined ? undefined : JSON.stringify(write.body);
  const key = crypto.randomUUID();
  const send = (token: string | undefined) =>
    apiFetch<T>(path, {
      method: write.method,
      body,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { "X-CSRF-Token": token } : {}),
        "Idempotency-Key": key,
      },
    });
  const before = session;
  try {
    return await send(before?.csrf_token);
  } catch (error) {
    if (!(error instanceof ApiError) || (error.status !== 401 && error.status !== 403)) {
      throw error;
    }
    let renewed: BrowserSession;
    try {
      renewed = await readSession();
    } catch {
      throw error;
    }
    if (before && renewed.email !== before.email) {
      throw new ApiError(error.status, "Signed in as someone else", "wrong_user");
    }
    return send(renewed.csrf_token);
  }
}
