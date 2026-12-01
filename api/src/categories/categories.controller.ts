import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  CategoriesService,
  CategoryView,
  SubCategoryView,
} from './categories.service';

/** Read-only, for admin and manager. Requires X-Jwt-Secret and a Bearer token. */
@Controller('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(): Promise<CategoryView[]> {
    return this.categoriesService.findAll();
  }

  @Get(':categoryCode/subcategories')
  findSubCategories(
    @Param('categoryCode') categoryCode: string,
  ): Promise<SubCategoryView[]> {
    return this.categoriesService.findSubCategories(categoryCode);
  }
}
