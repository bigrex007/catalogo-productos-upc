import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { SubCategory } from './subcategory.entity';

@Entity({ name: 'categories' })
export class Category {
  @PrimaryColumn({
    type: 'varchar',
    length: 10,
    primaryKeyConstraintName: 'pk_categories',
  })
  code: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @OneToMany(() => SubCategory, (subCategory) => subCategory.category)
  subCategories: SubCategory[];
}
