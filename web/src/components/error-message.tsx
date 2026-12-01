import { ApiError } from "@/lib/api-client";

/** Shows the API's messages (validation lists included) or a generic fallback. */
export function ErrorMessage({ error }: { error: unknown }) {
  const messages =
    error instanceof ApiError ? error.messages : ["Unexpected error, please try again."];
  return (
    <ul role="alert" className="space-y-1 rounded-md bg-red-50 p-3 text-sm text-red-700">
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}
