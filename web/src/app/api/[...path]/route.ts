import { forwardToApi } from "@/lib/server/api-forwarder";

/**
 * /api/* -> NestJS API. Runs on the Next.js server, which adds X-Jwt-Secret
 * (see src/lib/server/api-forwarder.ts).
 */
async function handler(
  request: Request,
  context: RouteContext<"/api/[...path]">,
): Promise<Response> {
  const { path } = await context.params;
  return forwardToApi(request, path);
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH };
