"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ErrorMessage } from "@/components/error-message";
import { useCategories, useSubCategories } from "@/hooks/use-catalog-structure";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth";
import { createProduct, getProducts, updateProduct } from "@/lib/catalog-api";
import { nowIsoUtc, validateProduct, type FieldErrors } from "@/lib/product-validation";
import type { Product, ProductInput } from "@/lib/types";

interface Props {
  /** The product being edited; undefined to create a new one. */
  product?: Product;
}

const inputClass =
  "w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-1 disabled:bg-slate-100";
const fieldClass = (error?: string) =>
  `${inputClass} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500"}`;

/**
 * Create / edit form (HU-02 #4 to #7).
 * The audit fields are computed when the form opens, shown read-only, and sent
 * exactly as displayed (HU-02 #7): on create, now + current user for all four; on
 * edit, the stored dateAdded/addedBy and now + current user for the update.
 */
export function ProductForm({ product }: Props) {
  const { token, user } = useAuth();
  const router = useRouter();
  const editing = Boolean(product);

  const [values, setValues] = useState<ProductInput>(() => {
    const now = nowIsoUtc();
    const username = user?.username ?? "";
    // Never record an update earlier than the date added (some CSV dates are in the future).
    const updated = product && product.dateAdded > now ? product.dateAdded : now;
    return {
      upcCode: product?.upcCode ?? "",
      upcDescription: product?.upcDescription ?? "",
      categoryCode: product?.categoryCode ?? "",
      subCategoryCode: product?.subCategoryCode ?? "",
      dateAdded: product?.dateAdded ?? now,
      addedBy: product?.addedBy ?? username,
      updatedDate: updated,
      modifiedBy: username,
    };
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  const { categories, error: categoriesError } = useCategories();
  const { subCategories, loading: loadingSubCategories } = useSubCategories(values.categoryCode);

  const set = (field: keyof ProductInput, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const changeCategory = (categoryCode: string) => {
    // A subcategory of the previous category no longer applies.
    setValues((current) => ({ ...current, categoryCode, subCategoryCode: "" }));
    setFieldErrors((current) => ({ ...current, categoryCode: undefined, subCategoryCode: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    setSubmitError(null);

    const errors = validateProduct(values);
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    try {
      // HU-02 #5: warn early by checking the full catalog before sending.
      // The API still enforces uniqueness (409) for anything that slips through.
      const all = await getProducts(token);
      const owner = all.find((p) => p.upcCode === values.upcCode && p.id !== product?.id);
      if (owner) {
        setFieldErrors({
          upcCode: `UpcCode ${values.upcCode} already exists (${owner.upcDescription || `product ${owner.id}`})`,
        });
        return;
      }

      const saved = product
        ? await updateProduct(token, product.id, values)
        : await createProduct(token, values);
      const action = editing ? "updated" : "created";
      router.push(`/products?${new URLSearchParams({ saved: saved.upcCode, action })}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFieldErrors({ upcCode: error.messages[0] });
      } else {
        setSubmitError(error);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-lg border border-slate-200 bg-white p-6">
      {submitError !== null && <ErrorMessage error={submitError} />}
      {categoriesError !== null && <ErrorMessage error={categoriesError} />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="UpcCode" required error={fieldErrors.upcCode}>
          <input
            name="upcCode"
            inputMode="numeric"
            maxLength={12}
            value={values.upcCode}
            onChange={(event) => set("upcCode", event.target.value.trim())}
            placeholder="12 digits"
            className={`${fieldClass(fieldErrors.upcCode)} font-mono`}
          />
        </Field>

        <Field label="UpcDescription" error={fieldErrors.upcDescription}>
          <input
            name="upcDescription"
            maxLength={255}
            value={values.upcDescription}
            onChange={(event) => set("upcDescription", event.target.value)}
            className={fieldClass(fieldErrors.upcDescription)}
          />
        </Field>

        <Field label="Category" required error={fieldErrors.categoryCode}>
          <select
            name="categoryCode"
            value={values.categoryCode}
            onChange={(event) => changeCategory(event.target.value)}
            disabled={!categories}
            className={fieldClass(fieldErrors.categoryCode)}
          >
            <option value="">{categories ? "Select a category" : "Loading…"}</option>
            {categories?.map((category) => (
              <option key={category.code} value={category.code}>
                {category.code === category.name ? category.code : `${category.code} – ${category.name}`}
              </option>
            ))}
          </select>
        </Field>

        <Field label="SubCategory" required error={fieldErrors.subCategoryCode}>
          <select
            name="subCategoryCode"
            value={values.subCategoryCode}
            onChange={(event) => set("subCategoryCode", event.target.value)}
            disabled={!values.categoryCode || loadingSubCategories}
            className={fieldClass(fieldErrors.subCategoryCode)}
          >
            <option value="">
              {!values.categoryCode
                ? "Select a category first"
                : loadingSubCategories
                  ? "Loading…"
                  : "Select a subcategory"}
            </option>
            {subCategories?.map((subCategory) => (
              <option key={subCategory.code} value={subCategory.code}>
                {subCategory.code === subCategory.name
                  ? subCategory.code
                  : `${subCategory.code} – ${subCategory.name}`}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="rounded-md border border-slate-200 p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Audit (recorded as shown)
        </legend>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <ReadOnly label="Date added" value={values.dateAdded} mono />
          <ReadOnly label="Added by" value={values.addedBy} />
          <ReadOnly label="Last modified" value={values.updatedDate} mono />
          <ReadOnly label="Modified by" value={values.modifiedBy} />
        </dl>
      </fieldset>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? "Saving…" : editing ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {error && (
        <span role="alert" className="block text-sm text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

function ReadOnly({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={mono ? "font-mono" : ""}>{value || "—"}</dd>
    </div>
  );
}
