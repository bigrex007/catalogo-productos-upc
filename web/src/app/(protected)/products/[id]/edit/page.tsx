"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { AdminOnly } from "@/components/admin-only";
import { ErrorMessage } from "@/components/error-message";
import { Loading } from "@/components/loading";
import { ProductForm } from "@/components/product-form";
import { useProduct } from "@/hooks/use-product";
import { ApiError } from "@/lib/api-client";
import { parseProductId } from "@/lib/product-id";

export default function EditProductPage() {
  return (
    <div className="space-y-4">
      <Link href="/products" className="text-sm text-indigo-700 hover:underline">
        ← Back to products
      </Link>
      <AdminOnly>
        {/* useParams reads URL data: Next.js 16 requires it inside <Suspense> when prerendering. */}
        <Suspense fallback={<Loading label="Loading product…" />}>
          <EditProductFromUrl />
        </Suspense>
      </AdminOnly>
    </div>
  );
}

function EditProductFromUrl() {
  const params = useParams<{ id: string }>();
  const id = parseProductId(params.id);
  // Fresh load of the product on every normal navigation (see the note in new/page.tsx):
  // without it, a hidden earlier visit would show stale values and an old updatedDate.
  const { bfcacheId } = useRouter();
  if (id === null) {
    return <ErrorMessage error={new ApiError(404, [`"${params.id}" is not a valid product id.`])} />;
  }
  return <EditProduct key={`${bfcacheId}-${id}`} id={id} />;
}

function EditProduct({ id }: { id: number }) {
  const state = useProduct(id);
  if (state.status === "loading") return <Loading label="Loading product…" />;
  if (state.status === "error") return <ErrorMessage error={state.error} />;
  return (
    <>
      <h1 className="text-xl font-semibold">Edit product</h1>
      {/* key: a fresh form (and fresh audit values) for each product */}
      <ProductForm key={state.product.id} product={state.product} />
    </>
  );
}
