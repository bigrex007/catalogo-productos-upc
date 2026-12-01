import { BadRequestException, ConflictException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QueryFailedError, Repository } from 'typeorm';
import type { JwtPayload } from '../auth/auth.service';
import { CategoriesService } from '../categories/categories.service';
import { SubCategory } from '../categories/entities/subcategory.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';

const validBody = {
  upcCode: '012345678905',
  upcDescription: 'Leche Entera 1L Promo',
  categoryCode: 'LAC',
  subCategoryCode: 'LAC-LEC',
  dateAdded: '2026-12-01T10:00:00Z',
  updatedDate: '2026-12-01T10:00:00Z',
  addedBy: 'admin@prueba.local',
  modifiedBy: 'admin@prueba.local',
};

const messagesFor = async (body: object) => {
  const errors = await validate(plainToInstance(CreateProductDto, body), {
    stopAtFirstError: true,
  });
  return errors.flatMap((error) => Object.values(error.constraints ?? {}));
};

describe('CreateProductDto', () => {
  it('accepts a complete body', async () => {
    expect(await messagesFor(validBody)).toEqual([]);
  });

  it('accepts only the three required fields', async () => {
    expect(
      await messagesFor({
        upcCode: '012345678905',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
      }),
    ).toEqual([]);
  });

  it('names every missing required field (HU-02 #4)', async () => {
    expect(await messagesFor({ upcDescription: 'x' })).toEqual([
      'upcCode is required',
      'categoryCode is required',
      'subCategoryCode is required',
    ]);
  });

  it.each([
    ['11 digits', '01234567890'],
    ['letters', '01234567890O'],
    ['spaces', ' 012345678905'],
  ])('rejects a UPC with %s', async (_label, upcCode) => {
    expect(await messagesFor({ ...validBody, upcCode })).toEqual([
      'upcCode must be exactly 12 digits',
    ]);
  });

  it('rejects a numeric UPC (leading zeros would be lost)', async () => {
    expect(await messagesFor({ ...validBody, upcCode: 12345678905 })).toEqual([
      'upcCode must be a string of 12 digits',
    ]);
  });

  it.each(['2026-02-30T10:00:00Z', '01/12/2026', '2026-12-01T10:00:00.000Z'])(
    'rejects the date %p',
    async (dateAdded) => {
      expect(await messagesFor({ ...validBody, dateAdded })).toEqual([
        'dateAdded must be a valid UTC date in YYYY-MM-DDTHH:mm:ssZ format',
      ]);
    },
  );
});

describe('ProductsService.create', () => {
  const admin: JwtPayload = {
    sub: 1,
    username: 'admin@prueba.local',
    role: 'admin',
  };

  const setup = (options: { upcTaken?: boolean; saveError?: Error } = {}) => {
    const repository = {
      existsBy: jest.fn().mockResolvedValue(options.upcTaken ?? false),
      create: jest.fn((data: Partial<Product>) => data as Product),
      save: jest.fn((product: Product) =>
        options.saveError
          ? Promise.reject(options.saveError)
          : Promise.resolve({ ...product, id: 200 }),
      ),
      findOne: jest.fn(() =>
        Promise.resolve({
          ...validBody,
          id: 200,
          sourceId: null,
          subCategory: { categoryCode: 'LAC' } as SubCategory,
          dateAdded: new Date(validBody.dateAdded),
          updatedDate: new Date(validBody.updatedDate),
        }),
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

  it('creates the product with the audit fields as sent and returns it', async () => {
    const { service, repository, categories } = setup();
    const view = await service.create(validBody, admin);

    expect(categories.assertClassification).toHaveBeenCalledWith(
      'LAC',
      'LAC-LEC',
    );
    expect(repository.create).toHaveBeenCalledWith({
      upcCode: '012345678905',
      upcDescription: 'Leche Entera 1L Promo',
      subCategoryCode: 'LAC-LEC',
      dateAdded: new Date('2026-12-01T10:00:00Z'),
      updatedDate: new Date('2026-12-01T10:00:00Z'),
      addedBy: 'admin@prueba.local',
      modifiedBy: 'admin@prueba.local',
      sourceId: null,
    });
    expect(view).toMatchObject({ id: 200, dateAdded: '2026-12-01T10:00:00Z' });
  });

  it('fills missing audit fields with now and the token user', async () => {
    const { service, repository } = setup();
    await service.create(
      {
        upcCode: '012345678905',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
      },
      admin,
    );
    const created = repository.create.mock.calls[0][0] as Product;
    expect(created.addedBy).toBe('admin@prueba.local');
    expect(created.modifiedBy).toBe('admin@prueba.local');
    expect(created.updatedDate).toEqual(created.dateAdded);
    expect(created.upcDescription).toBe('');
  });

  it('returns 409 when the UpcCode already exists (HU-02 #5)', async () => {
    const { service, repository } = setup({ upcTaken: true });
    await expect(service.create(validBody, admin)).rejects.toEqual(
      new ConflictException('upcCode 012345678905 already exists'),
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('returns 409 when a concurrent insert hits the unique constraint', async () => {
    const duplicate = new QueryFailedError('INSERT', [], {
      code: '23505',
    } as unknown as Error);
    const { service } = setup({ saveError: duplicate });
    await expect(service.create(validBody, admin)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects updatedDate earlier than dateAdded with 400', async () => {
    const { service } = setup();
    await expect(
      service.create(
        { ...validBody, updatedDate: '2026-11-30T10:00:00Z' },
        admin,
      ),
    ).rejects.toEqual(
      new BadRequestException('updatedDate must not be earlier than dateAdded'),
    );
  });

  it('propagates a classification error without saving', async () => {
    const { service, repository, categories } = setup();
    categories.assertClassification.mockRejectedValue(
      new BadRequestException(
        'subCategoryCode LAC-LEC does not belong to categoryCode BEB',
      ),
    );
    await expect(service.create(validBody, admin)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });
});
