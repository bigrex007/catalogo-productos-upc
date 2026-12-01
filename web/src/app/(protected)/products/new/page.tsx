"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminOnly } from "@/components/admin-only";
import { ProductForm } from "@/components/product-form";

export default function NewProductPage() {
  // Next.js 16 (cacheComponents) keeps visited pages mounted but hidden (<Activity>).
  // Keying on bfcacheId gives a fresh, empty form with a current timestamp on every
  // normal navigation, while browser back/forward still restores the draft.
  const { bfcacheId } = useRouter();
  return (
    <div className="space-y-4">
      <Link href="/products" className="text-sm text-indigo-700 hover:underline">
        ← Back to products
      </Link>
      <AdminOnly>
        <h1 className="text-xl font-semibold">New product</h1>
        <ProductForm key={bfcacheId} />
      </AdminOnly>
    </div>
  );
}
