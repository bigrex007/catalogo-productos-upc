"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getProducts } from "@/lib/catalog-api";
import type { Product } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "ready"; products: Product[] };

/** Loads the full catalog (HU-02 #1). `reload` refreshes it after a change. */
export function useProducts() {
  const { token } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!token) return;
    let active = true;
    getProducts(token)
      .then((products) => active && setState({ status: "ready", products }))
      .catch((error: unknown) => active && setState({ status: "error", error }));
    return () => {
      active = false;
    };
  }, [token, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { state, reload };
}
