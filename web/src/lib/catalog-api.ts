import { apiRequest } from "./api-client";
import type { Category, Product, ProductInput, SubCategory } from "./types";

/** One function per API endpoint used by the Front (brief, section 9). */

export const login = (username: string, password: string) =>
  apiRequest<{ accessToken: string }>("GET", "/auth/login", {
    query: { username, password },
  });

export const getProducts = (token: string) =>
  apiRequest<Product[]>("GET", "/products", { token });

export const getProduct = (token: string, id: number) =>
  apiRequest<Product>("GET", `/products/${id}`, { token });

export const createProduct = (token: string, input: ProductInput) =>
  apiRequest<Product>("POST", "/products", { token, body: input });

export const updateProduct = (token: string, id: number, input: ProductInput) =>
  apiRequest<Product>("PUT", `/products/${id}`, { token, body: input });

/** GET, as the brief defines it; the token goes in Authorization (a GET has no body). */
export const deleteProduct = (token: string, id: number) =>
  apiRequest<Product>("GET", `/products/${id}/delete`, { token });

export const getCategories = (token: string) =>
  apiRequest<Category[]>("GET", "/categories", { token });

export const getSubCategories = (token: string, categoryCode: string) =>
  apiRequest<SubCategory[]>(
    "GET",
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
    { token },
  );
