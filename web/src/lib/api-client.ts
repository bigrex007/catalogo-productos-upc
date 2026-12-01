/**
 * Browser-side HTTP client. It calls this app's /api/* route handlers, which add
 * X-Jwt-Secret on the server (R2 fix), so no secret ever lives in the browser.
 * Token placement follows the brief: Authorization: Bearer on GET, `token` in the
 * body on create/edit.
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Messages from the API, ready to show (validation errors come as a list). */
    readonly messages: string[],
    /** Technical detail of unexpected errors (HU-02 #10), when the API sends it. */
    readonly detail?: unknown,
  ) {
    super(messages.join("; "));
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH";

interface RequestOptions {
  token?: string | null;
  body?: object;
  query?: Record<string, string>;
}

let onUnauthorized: (() => void) | null = null;

/** Called when an authenticated request gets 401 (e.g. the token is no longer valid). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export async function apiRequest<T>(
  method: Method,
  path: string,
  { token, body, query }: RequestOptions = {},
): Promise<T> {
  const url = `/api${path}${query ? `?${new URLSearchParams(query)}` : ""}`;
  const headers: Record<string, string> = { accept: "application/json" };
  let payload: string | undefined;

  if (method === "GET") {
    if (token) headers.authorization = `Bearer ${token}`;
  } else {
    headers["content-type"] = "application/json";
    payload = JSON.stringify({ ...body, ...(token ? { token } : {}) });
  }

  let response: Response;
  try {
    response = await fetch(url, { method, headers, body: payload, cache: "no-store" });
  } catch {
    throw new ApiError(0, ["Cannot reach the server. Check your connection and try again."]);
  }

  const text = await response.text();
  const data: unknown = text ? safeJson(text) : null;

  if (!response.ok) {
    const errorBody = (data ?? {}) as { message?: string | string[]; detail?: unknown };
    const messages = Array.isArray(errorBody.message)
      ? errorBody.message
      : [errorBody.message ?? `Request failed with status ${response.status}`];
    if (response.status === 401 && token) onUnauthorized?.();
    throw new ApiError(response.status, messages, errorBody.detail);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}
