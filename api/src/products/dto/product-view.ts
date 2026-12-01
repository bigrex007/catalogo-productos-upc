import { toIsoUtc } from '../../common/utils/date.util';
import { Product } from '../entities/product.entity';

/**
 * Product as returned by the API. Names follow the brief (upcDescription, upcCode, ...),
 * the UPC keeps its 12 digits and dates use YYYY-MM-DDTHH:mm:ssZ (UTC, no milliseconds).
 */
export interface ProductView {
  id: number;
  sourceId: number | null;
  upcDescription: string;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** Requires the product to be loaded with its subCategory relation (for the category). */
export function toProductView(product: Product): ProductView {
  return {
    id: product.id,
    sourceId: product.sourceId,
    upcDescription: product.upcDescription,
    upcCode: product.upcCode,
    categoryCode: product.subCategory.categoryCode,
    subCategoryCode: product.subCategoryCode,
    dateAdded: toIsoUtc(product.dateAdded),
    updatedDate: toIsoUtc(product.updatedDate),
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
  };
}
