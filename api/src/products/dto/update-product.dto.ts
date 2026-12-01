import { CreateProductDto } from './create-product.dto';

/**
 * Body of PUT and PATCH /products/:id. Same rules as create: the business rules make
 * UpcCode, CategoryCode and SubCategoryCode required "al crear y al editar", so PATCH
 * is not a partial update here; both verbs are accepted because the brief lists
 * "PUT / PATCH". The Front always sends the whole form.
 */
export class UpdateProductDto extends CreateProductDto {}
