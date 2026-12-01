"use client";

import { useAuth } from "@/lib/auth";

/** Placeholder until the products table (next unit). */
export default function ProductsPage() {
  const { user } = useAuth();
  return (
    <h1 className="text-xl font-semibold">
      Products <span className="text-sm font-normal text-slate-500">({user?.role})</span>
    </h1>
  );
}
