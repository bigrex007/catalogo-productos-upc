import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';
import { SubCategory } from './entities/subcategory.entity';

describe('CategoriesService', () => {
  const categories = {
    find: jest.fn().mockResolvedValue([{ code: 'BEB', name: 'BEB' }]),
    existsBy: jest.fn(({ code }: { code: string }) =>
      Promise.resolve(code === 'LAC'),
    ),
  };
  const subCategories = {
    find: jest
      .fn()
      .mockResolvedValue([
        { code: 'LAC-LEC', name: 'LAC-LEC', categoryCode: 'LAC' },
      ]),
  };
  const service = new CategoriesService(
    categories as unknown as Repository<Category>,
    subCategories as unknown as Repository<SubCategory>,
  );

  it('lists categories ordered by code', async () => {
    await expect(service.findAll()).resolves.toEqual([
      { code: 'BEB', name: 'BEB' },
    ]);
    expect(categories.find).toHaveBeenCalledWith(
      expect.objectContaining({ order: { code: 'ASC' } }),
    );
  });

  it('lists the subcategories of an existing category', async () => {
    await expect(service.findSubCategories('LAC')).resolves.toEqual([
      { code: 'LAC-LEC', name: 'LAC-LEC', categoryCode: 'LAC' },
    ]);
    expect(subCategories.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { categoryCode: 'LAC' } }),
    );
  });

  it('returns 404 for an unknown category', async () => {
    await expect(service.findSubCategories('XXX')).rejects.toEqual(
      new NotFoundException('Category XXX does not exist'),
    );
  });
});
