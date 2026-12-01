import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductView } from './dto/product-view';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductIdPipe } from './pipes/product-id.pipe';
import { ProductsService } from './products.service';

/**
 * Queries are open to admin and manager (HU-04). Mutations are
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

  /**
   * Admin only. PUT and PATCH behave the same: the whole product is validated
   * (required fields on edit). Token in the body as `token`.
   * Two handlers are needed because a Nest method can only carry one HTTP verb.
   */
  @Put(':id')
  @Roles('admin')
  replace(
    @Param('id', ProductIdPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductView> {
    return this.productsService.update(id, dto, user);
  }

  @Patch(':id')
  @Roles('admin')
  update(
    @Param('id', ProductIdPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductView> {
    return this.productsService.update(id, dto, user);
  }

  /**
   * Admin only. The brief defines delete as GET /products/:id/delete (used from a link
   * in the table). A browser GET cannot carry a body, so here the token goes in
   * `Authorization: Bearer`, like every GET (assumption documented in unit 13).
   */
  @Get(':id/delete')
  @Roles('admin')
  remove(@Param('id', ProductIdPipe) id: number): Promise<ProductView> {
    return this.productsService.remove(id);
  }
}
