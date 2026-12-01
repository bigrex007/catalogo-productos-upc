"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getProduct } from "@/lib/catalog-api";
import type { Product } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "ready"; product: Product };

/** Loads one product. A 404 from the API ends up in `error` (HU-02 #3). */
export function useProduct(id: number) {
  const { token } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!token) return;
    let active = true;
    getProduct(token, id)
      .then((product) => active && setState({ status: "ready", product }))
      .catch((error: unknown) => active && setState({ status: "error", error }));
    return () => {
      active = false;
    };
  }, [token, id]);

  return state;
}
