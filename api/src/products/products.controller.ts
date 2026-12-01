import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductView } from './dto/product-view';
import { ProductIdPipe } from './pipes/product-id.pipe';
import { ProductsService } from './products.service';

/**
 * Queries are open to admin and manager (HU-04). Mutations, added next, are
 * restricted with @Roles('admin'). Every request needs X-Jwt-Secret and a token.
 */
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(): Promise<ProductView[]> {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ProductIdPipe) id: number): Promise<ProductView> {
    return this.productsService.findOne(id);
  }

  /** Admin only (manager gets 403). Token in the body as `token`. */
  @Post()
  @Roles('admin')
  create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductView> {
    return this.productsService.create(dto, user);
  }
}
