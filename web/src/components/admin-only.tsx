"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Loading } from "@/components/loading";
import { useAuth } from "@/lib/auth";

/**
 * Hides admin pages from a manager who types the URL (HU-04 #3). The API returns 403
 * anyway; this only avoids showing a form that cannot be saved.
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { ready, isAdmin } = useAuth();
  // Until the session is read, the role is unknown: don't flash "Not allowed" to an admin.
  if (!ready) return <Loading />;
  if (isAdmin) return <>{children}</>;
  return (
    <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-6">
      <h1 className="font-semibold text-amber-900">Not allowed</h1>
      <p className="mt-1 text-sm text-amber-800">
        Your role can only view products.{" "}
        <Link href="/products" className="underline">
          Back to products
        </Link>
      </p>
    </div>
  );
}
