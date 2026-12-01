/** Shapes returned by the API (see api/src/products/dto/product-view.ts). */

export type UserRole = "admin" | "manager";

export interface SessionUser {
  username: string;
  role: UserRole;
}

export interface Category {
  code: string;
  name: string;
}

export interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
}

export interface Product {
  id: number;
  sourceId: number | null;
  upcDescription: string;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  /** UTC ISO 8601, YYYY-MM-DDTHH:mm:ssZ */
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** Body of create/edit. Audit fields are sent as the user sees them (HU-02 #7). */
export interface ProductInput {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}
