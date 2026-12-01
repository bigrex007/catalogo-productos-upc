import type { ProductInput } from "./types";

export type FieldErrors = Partial<Record<keyof ProductInput, string>>;

/**
 * Same rules as the API (HU-02 #4): UpcCode, CategoryCode and SubCategoryCode are
 * required, the UPC has exactly 12 digits. Checked here to warn early; the API
 * enforces them again (400).
 */
export function validateProduct(input: ProductInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.upcCode) errors.upcCode = "UpcCode is required";
  else if (!/^\d{12}$/.test(input.upcCode)) errors.upcCode = "UpcCode must be exactly 12 digits";
  if (input.upcDescription.length > 255) {
    errors.upcDescription = "UpcDescription must be at most 255 characters";
  }
  if (!input.categoryCode) errors.categoryCode = "Category is required";
  if (!input.subCategoryCode) errors.subCategoryCode = "SubCategory is required";
  return errors;
}

/** Current time as YYYY-MM-DDTHH:mm:ssZ (the brief's date format). */
export function nowIsoUtc(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}
