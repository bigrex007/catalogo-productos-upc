"use client";

import Link from "next/link";
import { Suspense } from "react";
import { ErrorMessage } from "@/components/error-message";
import { Loading } from "@/components/loading";
import { ProductsTable } from "@/components/products-table";
import { SavedBanner } from "@/components/saved-banner";
import { useProducts } from "@/hooks/use-products";
import { useAuth } from "@/lib/auth";

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const { state } = useProducts();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Products</h1>
        {/* Create is admin-only; a manager does not see it (HU-04 #3). The API also returns 403. */}
        {isAdmin && (
          <Link
            href="/products/new"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            New product
          </Link>
        )}
      </div>

      {/* useSearchParams needs a Suspense boundary (Next.js docs, useSearchParams). */}
      <Suspense fallback={null}>
        <SavedBanner />
      </Suspense>

      {state.status === "loading" && <Loading label="Loading products…" />}
      {state.status === "error" && <ErrorMessage error={state.error} />}
      {state.status === "ready" && (
        <ProductsTable products={state.products} canEdit={isAdmin} />
      )}
    </div>
  );
}
