"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { ErrorMessage } from "@/components/error-message";
import { Loading } from "@/components/loading";
import { ProductDetails } from "@/components/product-details";
import { useProduct } from "@/hooks/use-product";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";
import { parseProductId } from "@/lib/product-id";

export default function ProductDetailPage() {
  return (
    <div className="space-y-4">
      <Link href="/products" className="text-sm text-indigo-700 hover:underline">
        ← Back to products
      </Link>
      {/* useParams reads URL data: Next.js 16 requires it inside <Suspense> when prerendering. */}
      <Suspense fallback={<Loading label="Loading product…" />}>
        <ProductFromUrl />
      </Suspense>
    </div>
  );
}

function ProductFromUrl() {
  const params = useParams<{ id: string }>();
  const id = parseProductId(params.id);
  if (id === null) return <NotFound message={`"${params.id}" is not a valid product id.`} />;
  return <ProductDetail id={id} />;
}

function ProductDetail({ id }: { id: number }) {
  const { isAdmin } = useAuth();
  const state = useProduct(id);

  if (state.status === "loading") return <Loading label="Loading product…" />;
  if (state.status === "error") {
    // HU-02 #3: a clear message when the product does not exist.
    if (state.error instanceof ApiError && state.error.status === 404) {
      return <NotFound message={state.error.messages[0]} />;
    }
    return <ErrorMessage error={state.error} />;
  }

  const { product } = state;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">
          {product.upcDescription || <span className="text-slate-400">(no description)</span>}
        </h1>
        {isAdmin && (
          <Link
            href={`/products/${product.id}/edit`}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Edit
          </Link>
        )}
      </div>
      <ProductDetails product={product} />
    </>
  );
}

function NotFound({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-6">
      <h1 className="font-semibold text-amber-900">Product not found</h1>
      <p className="mt-1 text-sm text-amber-800">{message}</p>
    </div>
  );
}
