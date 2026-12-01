"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";

interface Props {
  products: Product[];
  /** Admin sees edit actions; manager only reads (HU-04 #3). */
  canEdit: boolean;
  /** Asks to delete a product (admin only); the page shows the confirmation. */
  onDelete?: (product: Product) => void;
}

/**
 * Catalog table with the columns of HU-02 #1 / HU-04 #1: UpcDescription, UpcCode,
 * Category, SubCategory, date added and last modified (UTC ISO 8601, as the API returns).
 */
export function ProductsTable({ products, canEdit, onDelete }: Props) {
  const [search, setSearch] = useState("");

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (product) =>
        product.upcDescription.toLowerCase().includes(term) ||
        product.upcCode.includes(term) ||
        product.categoryCode.toLowerCase().includes(term) ||
        product.subCategoryCode.toLowerCase().includes(term),
    );
  }, [products, search]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by description, UPC, category…"
          aria-label="Search products"
          className="w-full max-w-sm rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <p className="text-sm text-slate-500">
          {visible.length === products.length
            ? `${products.length} products`
            : `${visible.length} of ${products.length} products`}
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-3 py-2">UpcDescription</th>
              <th scope="col" className="px-3 py-2">UpcCode</th>
              <th scope="col" className="px-3 py-2">Category</th>
              <th scope="col" className="px-3 py-2">SubCategory</th>
              <th scope="col" className="px-3 py-2">Date added</th>
              <th scope="col" className="px-3 py-2">Last modified</th>
              <th scope="col" className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map((product) => (
              <tr key={product.id} className="hover:bg-slate-50">
                <td className="px-3 py-2">
                  {product.upcDescription || <span className="text-slate-400">—</span>}
                </td>
                <td className="px-3 py-2 font-mono">{product.upcCode}</td>
                <td className="px-3 py-2">{product.categoryCode}</td>
                <td className="px-3 py-2">{product.subCategoryCode}</td>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{product.dateAdded}</td>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{product.updatedDate}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <div className="flex justify-end gap-3">
                    <Link href={`/products/${product.id}`} className="text-indigo-700 hover:underline">
                      View
                    </Link>
                    {canEdit && (
                      <Link
                        href={`/products/${product.id}/edit`}
                        className="text-indigo-700 hover:underline"
                      >
                        Edit
                      </Link>
                    )}
                    {canEdit && onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(product)}
                        className="text-red-700 hover:underline"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  {products.length === 0 ? "The catalog is empty." : "No products match your search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
