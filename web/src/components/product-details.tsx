import type { Product } from "@/lib/types";

/** Every field of a product (HU-02 #2, HU-04 #2). */
export function ProductDetails({ product }: { product: Product }) {
  const fields: Array<[label: string, value: string, mono?: boolean]> = [
    ["UpcDescription", product.upcDescription || "—"],
    ["UpcCode", product.upcCode, true],
    ["Category", product.categoryCode],
    ["SubCategory", product.subCategoryCode],
    ["Date added", product.dateAdded, true],
    ["Added by", product.addedBy],
    ["Last modified", product.updatedDate, true],
    ["Modified by", product.modifiedBy],
    ["Id", String(product.id), true],
    ["Source Id (CSV)", product.sourceId === null ? "—" : String(product.sourceId), true],
  ];

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-lg border border-slate-200 bg-white p-6 sm:grid-cols-2">
      {fields.map(([label, value, mono]) => (
        <div key={label}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
          <dd className={`mt-1 text-slate-900 ${mono ? "font-mono text-sm" : ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
