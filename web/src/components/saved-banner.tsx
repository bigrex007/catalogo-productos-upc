"use client";

import { useSearchParams } from "next/navigation";

/** Confirmation after saving (HU-02 #7) or deleting (HU-02 #8), shown above the refreshed list. */
export function SavedBanner() {
  const params = useSearchParams();
  const upcCode = params.get("saved");
  const action = params.get("action");
  if (!upcCode || !["created", "updated", "deleted"].includes(action ?? "")) return null;
  return (
    <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
      Product <span className="font-mono">{upcCode}</span> {action} successfully.
    </p>
  );
}
