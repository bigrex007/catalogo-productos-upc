import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductView, toProductView } from './dto/product-view';
import { Product } from './entities/product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  /** Every product of the catalog (HU-02 #1), with its category and subcategory. */
  async findAll(): Promise<ProductView[]> {
    const products = await this.products.find({
      relations: { subCategory: true },
      order: { id: 'ASC' },
    });
    return products.map(toProductView);
  }

  async findOne(id: number): Promise<ProductView> {
    return toProductView(await this.findEntity(id));
  }

  /** 404 with a clear message when the product does not exist (HU-02 #3). */
  private async findEntity(id: number): Promise<Product> {
    const product = await this.products.findOne({
      where: { id },
      relations: { subCategory: true },
    });
    if (!product) {
      throw new NotFoundException(`Product ${id} does not exist`);
    }
    return product;
  }
}
