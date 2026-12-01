import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsIsoUtcDate } from '../../common/validators/is-iso-utc-date';

/**
 * Body of POST /products. UpcCode, CategoryCode and SubCategoryCode are required
 * (business rules). The audit fields are sent by the Front exactly as the user sees
 * them (HU-02 #7); if a client omits them, the API fills them in (now / token user).
 * The `token` field is not declared on purpose: JwtAuthGuard reads it and the global
 * ValidationPipe strips it (plan change, unit 13).
 * class-validator runs decorators bottom-up: "required" is checked first.
 */
export class CreateProductDto {
  @Matches(/^\d{12}$/, { message: 'upcCode must be exactly 12 digits' })
  @IsString({ message: 'upcCode must be a string of 12 digits' })
  @IsNotEmpty({ message: 'upcCode is required' })
  upcCode: string;

  @MaxLength(255)
  @IsString()
  @IsOptional()
  upcDescription?: string;

  @IsString()
  @IsNotEmpty({ message: 'categoryCode is required' })
  categoryCode: string;

  @IsString()
  @IsNotEmpty({ message: 'subCategoryCode is required' })
  subCategoryCode: string;

  @IsIsoUtcDate()
  @IsOptional()
  dateAdded?: string;

  @IsIsoUtcDate()
  @IsOptional()
  updatedDate?: string;

  @MaxLength(100)
  @IsString()
  @IsOptional()
  addedBy?: string;

  @MaxLength(100)
  @IsString()
  @IsOptional()
  modifiedBy?: string;
}
