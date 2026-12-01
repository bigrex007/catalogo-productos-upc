import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, QueryFailedError, Repository } from 'typeorm';
import type { JwtPayload } from '../auth/auth.service';
import { CategoriesService } from '../categories/categories.service';
import { parseIsoUtc } from '../common/utils/date.util';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductView, toProductView } from './dto/product-view';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';

/** PostgreSQL error code for a unique constraint violation. */
const UNIQUE_VIOLATION = '23505';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly categories: CategoriesService,
  ) {}

  /** Every product of the catalog (HU-02 #1), with its category and subcategory. */
  async findAll(): Promise<ProductView[]> {
    const products = await this.products.find({
      relations: { subCategory: true },
      order: { id: 'ASC' },
    });
    return products.map(toProductView);
  }

  async findOne(id: number): Promise<ProductView> {
    return toProductView(await this.findEntity(id));
  }

  /**
   * Creates a product after the business rules: valid classification (400) and a
   * UpcCode not used by any other product (409). Audit fields are stored as sent;
   * missing ones default to now and the user of the token.
   */
  async create(dto: CreateProductDto, user: JwtPayload): Promise<ProductView> {
    await this.categories.assertClassification(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    await this.assertUpcAvailable(dto.upcCode);

    const now = new Date();
    const dateAdded = dto.dateAdded ? parseIsoUtc(dto.dateAdded)! : now;
    const updatedDate = dto.updatedDate
      ? parseIsoUtc(dto.updatedDate)!
      : dateAdded;
    this.assertDateOrder(dateAdded, updatedDate);

    const product = this.products.create({
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? '',
      subCategoryCode: dto.subCategoryCode,
      dateAdded,
      updatedDate,
      addedBy: dto.addedBy ?? user.username,
      modifiedBy: dto.modifiedBy ?? user.username,
      sourceId: null,
    });

    const saved = await this.withUpcConflict(dto.upcCode, () =>
      this.products.save(product),
    );
    return this.findOne(saved.id);
  }

  /**
   * Updates every field of an existing product (404 otherwise) with the same rules as
   * create. Keeping its own UpcCode is fine; taking another product's is a 409.
   * Audit fields are stored as sent; missing ones keep dateAdded/addedBy and set
   * updatedDate to now and modifiedBy to the token user.
   */
  async update(
    id: number,
    dto: UpdateProductDto,
    user: JwtPayload,
  ): Promise<ProductView> {
    const current = await this.findEntity(id);
    await this.categories.assertClassification(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    await this.assertUpcAvailable(dto.upcCode, id);

    const dateAdded = dto.dateAdded
      ? parseIsoUtc(dto.dateAdded)!
      : current.dateAdded;
    // Never default to a date earlier than dateAdded (some CSV dates are in the future).
    const updatedDate = dto.updatedDate
      ? parseIsoUtc(dto.updatedDate)!
      : new Date(Math.max(Date.now(), dateAdded.getTime()));
    this.assertDateOrder(dateAdded, updatedDate);

    await this.withUpcConflict(dto.upcCode, () =>
      this.products.update(id, {
        upcCode: dto.upcCode,
        upcDescription: dto.upcDescription ?? '',
        subCategoryCode: dto.subCategoryCode,
        dateAdded,
        updatedDate,
        addedBy: dto.addedBy ?? current.addedBy,
        modifiedBy: dto.modifiedBy ?? user.username,
      }),
    );
    return this.findOne(id);
  }

  /**
   * Deletes a product (404 if it does not exist) and returns what was deleted, so the
   * caller can show which product was removed.
   */
  async remove(id: number): Promise<ProductView> {
    const product = await this.findEntity(id);
    const view = toProductView(product);
    await this.products.delete(id);
    return view;
  }

  /** 404 with a clear message when the product does not exist (HU-02 #3). */
  private async findEntity(id: number): Promise<Product> {
    const product = await this.products.findOne({
      where: { id },
      relations: { subCategory: true },
    });
    if (!product) {
      throw new NotFoundException(`Product ${id} does not exist`);
    }
    return product;
  }

  /** 409 if another product (any product but `exceptId`) already uses the UPC. */
  private async assertUpcAvailable(
    upcCode: string,
    exceptId?: number,
  ): Promise<void> {
    const where =
      exceptId === undefined ? { upcCode } : { upcCode, id: Not(exceptId) };
    if (await this.products.existsBy(where)) {
      throw new ConflictException(`upcCode ${upcCode} already exists`);
    }
  }

  private assertDateOrder(dateAdded: Date, updatedDate: Date): void {
    if (updatedDate < dateAdded) {
      throw new BadRequestException(
        'updatedDate must not be earlier than dateAdded',
      );
    }
  }

  /**
   * The unique constraint is the final guard: if two requests write the same UPC at
   * the same time, the second write fails in the database and still gets a 409.
   */
  private async withUpcConflict<T>(
    upcCode: string,
    write: () => Promise<T>,
  ): Promise<T> {
    try {
      return await write();
    } catch (error) {
      const code = (error as { driverError?: { code?: string } }).driverError
        ?.code;
      if (error instanceof QueryFailedError && code === UNIQUE_VIOLATION) {
        throw new ConflictException(`upcCode ${upcCode} already exists`);
      }
      throw error;
    }
  }
}
