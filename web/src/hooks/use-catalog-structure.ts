"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getCategories, getSubCategories } from "@/lib/catalog-api";
import type { Category, SubCategory } from "@/lib/types";

/** Categories for the form's first select (read-only, from the API). */
export function useCategories() {
  const { token } = useAuth();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    getCategories(token)
      .then((list) => active && setCategories(list))
      .catch((err: unknown) => active && setError(err));
    return () => {
      active = false;
    };
  }, [token]);

  return { categories, error };
}

/**
 * Subcategories of the selected category only, reloaded whenever the category
 * changes, so the user can only pick one that belongs to it (HU-02 #6).
 */
export function useSubCategories(categoryCode: string) {
  const { token } = useAuth();
  const [loaded, setLoaded] = useState<{ categoryCode: string; list: SubCategory[] } | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!token || !categoryCode) return;
    let active = true;
    getSubCategories(token, categoryCode)
      .then((list) => active && setLoaded({ categoryCode, list }))
      .catch((err: unknown) => active && setError(err));
    return () => {
      active = false;
    };
  }, [token, categoryCode]);

  // Never show the previous category's options while the new ones load.
  const subCategories = loaded?.categoryCode === categoryCode ? loaded.list : null;
  return { subCategories, loading: Boolean(categoryCode) && subCategories === null, error };
}
