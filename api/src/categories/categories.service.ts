import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { SubCategory } from './entities/subcategory.entity';

export interface CategoryView {
  code: string;
  name: string;
}

export interface SubCategoryView {
  code: string;
  name: string;
  categoryCode: string;
}

/** Read-only catalog structure for the product form (CRUD of categories is out of scope). */
@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(SubCategory)
    private readonly subCategories: Repository<SubCategory>,
  ) {}

  findAll(): Promise<CategoryView[]> {
    return this.categories.find({
      select: { code: true, name: true },
      order: { code: 'ASC' },
    });
  }

  /** Subcategories of one category; 404 if the category does not exist. */
  async findSubCategories(categoryCode: string): Promise<SubCategoryView[]> {
    const exists = await this.categories.existsBy({ code: categoryCode });
    if (!exists) {
      throw new NotFoundException(`Category ${categoryCode} does not exist`);
    }
    return this.subCategories.find({
      select: { code: true, name: true, categoryCode: true },
      where: { categoryCode },
      order: { code: 'ASC' },
    });
  }

  /**
   * Business rule: the subcategory must exist and belong to the given category
   * (HU-02 #6). Checked against the subcategories table, not the code prefix.
   */
  async assertClassification(
    categoryCode: string,
    subCategoryCode: string,
  ): Promise<void> {
    if (!(await this.categories.existsBy({ code: categoryCode }))) {
      throw new BadRequestException(
        `categoryCode ${categoryCode} does not exist`,
      );
    }
    const subCategory = await this.subCategories.findOneBy({
      code: subCategoryCode,
    });
    if (!subCategory) {
      throw new BadRequestException(
        `subCategoryCode ${subCategoryCode} does not exist`,
      );
    }
    if (subCategory.categoryCode !== categoryCode) {
      throw new BadRequestException(
        `subCategoryCode ${subCategoryCode} does not belong to categoryCode ${categoryCode}`,
      );
    }
  }
}
