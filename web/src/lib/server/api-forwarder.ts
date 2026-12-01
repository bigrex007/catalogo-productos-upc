import "server-only";

/**
 * Forwards a browser request to the NestJS API, adding X-Jwt-Secret on the server.
 *
 * Fix for risk R2 (docs/KNOWN_RISKS.md): the secret lives in the Front's server-only
 * configuration (JWT_SECRET, no NEXT_PUBLIC_ prefix), so it is never part of the
 * JavaScript bundle. The browser only holds the token returned by login.
 * The brief's contract still holds: the Front sends X-Jwt-Secret on every request.
 */

/** Only the API areas the Front uses. POST /load is installation-only and not exposed. */
const ALLOWED_ROOTS = new Set(["auth", "products", "categories"]);

/** Request headers worth passing through; everything else (cookies, x-jwt-secret sent by the browser, ...) is dropped. */
const FORWARDED_REQUEST_HEADERS = ["authorization", "content-type", "accept"];

const jsonError = (statusCode: number, error: string, message: string) =>
  Response.json({ statusCode, error, message }, { status: statusCode });

export async function forwardToApi(
  request: Request,
  path: string[],
): Promise<Response> {
  const apiUrl = process.env.API_URL;
  const secret = process.env.JWT_SECRET;
  if (!apiUrl || !secret) {
    return jsonError(
      500,
      "Internal Server Error",
      "Front misconfigured: API_URL and JWT_SECRET must be set in web/.env",
    );
  }

  if (!ALLOWED_ROOTS.has(path[0] ?? "")) {
    return jsonError(404, "Not Found", `Cannot ${request.method} /api/${path.join("/")}`);
  }

  const target = new URL(
    `${apiUrl.replace(/\/$/, "")}/${path.map(encodeURIComponent).join("/")}`,
  );
  target.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("x-jwt-secret", secret);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let response: Response;
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.text() : undefined,
      cache: "no-store",
      redirect: "manual",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return jsonError(502, "Bad Gateway", `API unreachable at ${apiUrl}: ${reason}`);
  }

  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/json",
    },
  });
}
