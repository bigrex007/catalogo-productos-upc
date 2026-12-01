import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Not, QueryFailedError, Repository } from 'typeorm';
import type { JwtPayload } from '../auth/auth.service';
import { CategoriesService } from '../categories/categories.service';
import { SubCategory } from '../categories/entities/subcategory.entity';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';

describe('ProductsService.update', () => {
  const admin: JwtPayload = {
    sub: 1,
    username: 'admin@prueba.local',
    role: 'admin',
  };

  const stored = (): Product => ({
    id: 2,
    sourceId: 2,
    upcCode: '778100434956',
    upcDescription: 'Leche Entera 1L',
    subCategoryCode: 'LAC-LEC',
    subCategory: { categoryCode: 'LAC' } as SubCategory,
    dateAdded: new Date('2026-01-19T13:52:50Z'),
    updatedDate: new Date('2026-01-31T14:36:50Z'),
    addedBy: 'mrivera',
    modifiedBy: 'kmartinez',
  });

  const body = {
    upcCode: '778100434956',
    upcDescription: 'Leche Entera 1L Promo',
    categoryCode: 'LAC',
    subCategoryCode: 'LAC-LEC',
    dateAdded: '2026-01-19T13:52:50Z',
    updatedDate: '2026-12-01T10:00:00Z',
    addedBy: 'mrivera',
    modifiedBy: 'admin@prueba.local',
  };

  const setup = (options: { upcTaken?: boolean; updateError?: Error } = {}) => {
    const repository = {
      findOne: jest.fn(({ where }: { where: { id: number } }) =>
        Promise.resolve(where.id === 2 ? stored() : null),
      ),
      existsBy: jest.fn().mockResolvedValue(options.upcTaken ?? false),
      update: jest.fn(() =>
        options.updateError
          ? Promise.reject(options.updateError)
          : Promise.resolve({ affected: 1 }),
      ),
    };
    const categories = {
      assertClassification: jest.fn().mockResolvedValue(undefined),
    };
    const service = new ProductsService(
      repository as unknown as Repository<Product>,
      categories as unknown as CategoriesService,
    );
    return { service, repository, categories };
  };

  it('updates every field as sent and checks the UPC against the other products', async () => {
    const { service, repository, categories } = setup();
    await service.update(2, body, admin);

    expect(categories.assertClassification).toHaveBeenCalledWith(
      'LAC',
      'LAC-LEC',
    );
    expect(repository.existsBy).toHaveBeenCalledWith({
      upcCode: '778100434956',
      id: Not(2),
    });
    expect(repository.update).toHaveBeenCalledWith(2, {
      upcCode: '778100434956',
      upcDescription: 'Leche Entera 1L Promo',
      subCategoryCode: 'LAC-LEC',
      dateAdded: new Date('2026-01-19T13:52:50Z'),
      updatedDate: new Date('2026-12-01T10:00:00Z'),
      addedBy: 'mrivera',
      modifiedBy: 'admin@prueba.local',
    });
  });

  it('keeps dateAdded/addedBy and stamps updatedDate/modifiedBy when they are not sent', async () => {
    const { service, repository } = setup();
    const before = Date.now();
    await service.update(
      2,
      {
        upcCode: '778100434956',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
      },
      admin,
    );
    const changes = (
      repository.update.mock.calls[0] as unknown[]
    )[1] as Partial<Product>;
    expect(changes.dateAdded).toEqual(new Date('2026-01-19T13:52:50Z'));
    expect(changes.addedBy).toBe('mrivera');
    expect(changes.modifiedBy).toBe('admin@prueba.local');
    expect(changes.updatedDate!.getTime()).toBeGreaterThanOrEqual(before);
  });

  it('returns 404 for an unknown id before any other check', async () => {
    const { service, repository, categories } = setup();
    await expect(service.update(999, body, admin)).rejects.toEqual(
      new NotFoundException('Product 999 does not exist'),
    );
    expect(categories.assertClassification).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('returns 409 when the new UPC belongs to another product', async () => {
    const { service, repository } = setup({ upcTaken: true });
    await expect(
      service.update(2, { ...body, upcCode: '795106933306' }, admin),
    ).rejects.toEqual(
      new ConflictException('upcCode 795106933306 already exists'),
    );
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('returns 409 when a concurrent write hits the unique constraint', async () => {
    const duplicate = new QueryFailedError('UPDATE', [], {
      code: '23505',
    } as unknown as Error);
    const { service } = setup({ updateError: duplicate });
    await expect(service.update(2, body, admin)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects updatedDate earlier than dateAdded with 400', async () => {
    const { service } = setup();
    await expect(
      service.update(
        2,
        { ...body, updatedDate: '2026-01-01T00:00:00Z' },
        admin,
      ),
    ).rejects.toEqual(
      new BadRequestException('updatedDate must not be earlier than dateAdded'),
    );
  });
});
