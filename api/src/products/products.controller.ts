import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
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
}
