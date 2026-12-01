import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { Category } from './category.entity';

@Entity({ name: 'subcategories' })
@Index('ix_subcategories_category_code', ['categoryCode'])
export class SubCategory {
  @PrimaryColumn({
    type: 'varchar',
    length: 20,
    primaryKeyConstraintName: 'pk_subcategories',
  })
  code: string;

  @Column({ name: 'category_code', type: 'varchar', length: 10 })
  categoryCode: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ManyToOne(() => Category, (category) => category.subCategories, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'category_code',
    referencedColumnName: 'code',
    foreignKeyConstraintName: 'fk_subcategories_category',
  })
  category: Category;

  @OneToMany(() => Product, (product) => product.subCategory)
  products: Product[];
}
