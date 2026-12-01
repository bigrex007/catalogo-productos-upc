"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorMessage } from "@/components/error-message";
import { useAuth } from "@/lib/auth";
import { deleteProduct } from "@/lib/catalog-api";
import type { Product } from "@/lib/types";

interface Props {
  /** The product to delete; null when the dialog is closed. */
  product: Product | null;
  onCancel: () => void;
  onDeleted: (product: Product) => void;
}

/**
 * Asks for confirmation before deleting (HU-02 #8). Uses the native <dialog> element:
 * focus is trapped inside, Escape cancels, and the page behind is inert.
 * The API call is GET /products/:id/delete, as the brief defines it.
 */
export function ConfirmDeleteDialog({ product, onCancel, onDeleted }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { token } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // Open/close the native dialog to match `product` (a DOM side effect, no state).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product && !dialog.open) dialog.showModal();
    if (!product && dialog.open) dialog.close();
  }, [product]);

  const close = () => {
    setError(null);
    onCancel();
  };

  const confirm = async () => {
    if (!product || !token) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteProduct(token, product.id);
      onDeleted(product);
    } catch (err) {
      setError(err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-title"
      // Escape key: keep React state in sync with the native close.
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) close();
      }}
      className="m-auto w-full max-w-md rounded-lg p-0 shadow-xl backdrop:bg-slate-900/40"
    >
      {product && (
        <div className="space-y-4 p-6">
          <h2 id="delete-title" className="text-lg font-semibold text-slate-900">
            Delete product?
          </h2>
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">
              {product.upcDescription || "(no description)"}
            </span>{" "}
            (UPC <span className="font-mono">{product.upcCode}</span>) will be permanently
            removed from the catalog.
          </p>
          {error !== null && <ErrorMessage error={error} />}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={close}
              disabled={deleting}
              autoFocus
              className="rounded-md border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={deleting}
              className="rounded-md bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
