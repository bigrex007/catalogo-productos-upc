import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { SubCategory } from '../categories/entities/subcategory.entity';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';

describe('ProductsService.remove', () => {
  const stored = {
    id: 5,
    sourceId: 5,
    upcCode: '759238827452',
    upcDescription: 'Leche Saborizada Chocolate 250ml',
    subCategoryCode: 'LAC-LEC',
    subCategory: { categoryCode: 'LAC' } as SubCategory,
    dateAdded: new Date('2025-03-05T14:37:15Z'),
    updatedDate: new Date('2025-05-06T22:24:15Z'),
    addedBy: 'kmartinez',
    modifiedBy: 'acastro',
  } as Product;

  const repository = {
    findOne: jest.fn(({ where }: { where: { id: number } }) =>
      Promise.resolve(where.id === 5 ? stored : null),
    ),
    delete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const service = new ProductsService(
    repository as unknown as Repository<Product>,
    {} as CategoriesService,
  );

  beforeEach(() => repository.delete.mockClear());

  it('deletes the product and returns what was deleted', async () => {
    await expect(service.remove(5)).resolves.toMatchObject({
      id: 5,
      upcCode: '759238827452',
      categoryCode: 'LAC',
      dateAdded: '2025-03-05T14:37:15Z',
    });
    expect(repository.delete).toHaveBeenCalledWith(5);
  });

  it('returns 404 for an id that does not exist, without deleting anything', async () => {
    await expect(service.remove(999)).rejects.toEqual(
      new NotFoundException('Product 999 does not exist'),
    );
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
