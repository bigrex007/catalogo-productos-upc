import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { SubCategory } from '../categories/entities/subcategory.entity';
import { toProductView } from './dto/product-view';
import { Product } from './entities/product.entity';
import { ProductIdPipe } from './pipes/product-id.pipe';
import { ProductsService } from './products.service';

const product = (overrides: Partial<Product> = {}): Product => ({
  id: 7,
  sourceId: 102,
  upcDescription: 'Agua Mineral 1.5L',
  upcCode: '010433218194',
  subCategoryCode: 'BEB-AGU',
  subCategory: { code: 'BEB-AGU', categoryCode: 'BEB' } as SubCategory,
  dateAdded: new Date('2026-03-10T15:20:00.000Z'),
  updatedDate: new Date('2026-04-02T18:45:00.123Z'),
  addedBy: 'mrivera',
  modifiedBy: 'mrivera',
  ...overrides,
});

describe('toProductView', () => {
  it('exposes the brief field names, the category, the 12-digit UPC and ISO UTC dates', () => {
    expect(toProductView(product())).toEqual({
      id: 7,
      sourceId: 102,
      upcDescription: 'Agua Mineral 1.5L',
      upcCode: '010433218194',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
      dateAdded: '2026-03-10T15:20:00Z',
      updatedDate: '2026-04-02T18:45:00Z',
      addedBy: 'mrivera',
      modifiedBy: 'mrivera',
    });
  });
});

describe('ProductsService queries', () => {
  const repository = {
    find: jest.fn().mockResolvedValue([product(), product({ id: 8 })]),
    findOne: jest.fn(({ where }: { where: { id: number } }) =>
      Promise.resolve(where.id === 7 ? product() : null),
    ),
  };
  const service = new ProductsService(
    repository as unknown as Repository<Product>,
    {} as CategoriesService,
  );

  it('lists every product with its subcategory, ordered by id', async () => {
    const result = await service.findAll();
    expect(result.map((view) => view.id)).toEqual([7, 8]);
    expect(repository.find).toHaveBeenCalledWith({
      relations: { subCategory: true },
      order: { id: 'ASC' },
    });
  });

  it('returns the detail of an existing product', async () => {
    await expect(service.findOne(7)).resolves.toMatchObject({
      id: 7,
      categoryCode: 'BEB',
    });
  });

  it('returns 404 for an id that does not exist', async () => {
    await expect(service.findOne(999)).rejects.toEqual(
      new NotFoundException('Product 999 does not exist'),
    );
  });
});

describe('ProductIdPipe', () => {
  const pipe = new ProductIdPipe();

  it('accepts a positive integer, as text or already converted', () => {
    expect(pipe.transform('42')).toBe(42);
    expect(pipe.transform(42)).toBe(42);
  });

  it.each(['0', '-1', 'abc', '1.5', '99999999999', '', NaN, 1.5, 0])(
    'rejects %p with 400',
    (value) => {
      expect(() => pipe.transform(value)).toThrow(
        new BadRequestException(
          'id must be a positive integer up to 2147483647',
        ),
      );
    },
  );
});
