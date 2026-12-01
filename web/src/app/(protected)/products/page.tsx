"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useLayoutEffect, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { ErrorMessage } from "@/components/error-message";
import { Loading } from "@/components/loading";
import { ProductsTable } from "@/components/products-table";
import { SavedBanner } from "@/components/saved-banner";
import { useProducts } from "@/hooks/use-products";
import { useAuth } from "@/lib/auth";
import type { Product } from "@/lib/types";

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const { state, reload } = useProducts();
  const router = useRouter();
  const [toDelete, setToDelete] = useState<Product | null>(null);

  // Next.js keeps this page mounted but hidden when navigating away (<Activity>).
  // A confirmation is transient: close it when the page is hidden, as the
  // "Preserving UI state" guide recommends, so it never reappears on return.
  useLayoutEffect(() => () => setToDelete(null), []);

  const handleDeleted = (product: Product) => {
    setToDelete(null);
    reload();
    // HU-02 #8: confirm, and the product disappears from the refreshed list.
    router.replace(`/products?${new URLSearchParams({ saved: product.upcCode, action: "deleted" })}`, {
      scroll: false,
    });
  };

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
        <ProductsTable
          products={state.products}
          canEdit={isAdmin}
          onDelete={isAdmin ? setToDelete : undefined}
        />
      )}

      <ConfirmDeleteDialog
        product={toDelete}
        onCancel={() => setToDelete(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
