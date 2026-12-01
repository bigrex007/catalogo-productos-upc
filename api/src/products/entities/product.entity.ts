import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { SubCategory } from '../../categories/entities/subcategory.entity';
import { upcTransformer } from '../../common/transformers/upc.transformer';

/**
 * A product belongs to exactly one subcategory; its category is reached through
 * the subcategory, so the two can never disagree in the database.
 */
@Entity({ name: 'products' })
@Unique('uq_products_upc_code', ['upcCode'])
@Index('ix_products_sub_category_code', ['subCategoryCode'])
@Check('ck_products_upc_code_range', `"upc_code" BETWEEN 0 AND 999999999999`)
@Check('ck_products_dates', `"updated_date" >= "date_added"`)
export class Product {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'pk_products' })
  id: number;

  /** Id of the row in the source CSV. Not unique there, so it is informational only. */
  @Column({ name: 'source_id', type: 'integer', nullable: true })
  sourceId: number | null;

  @Column({ name: 'upc_code', type: 'bigint', transformer: upcTransformer })
  upcCode: string;

  @Column({
    name: 'upc_description',
    type: 'varchar',
    length: 255,
    default: '',
  })
  upcDescription: string;

  @Column({ name: 'sub_category_code', type: 'varchar', length: 20 })
  subCategoryCode: string;

  @ManyToOne(() => SubCategory, (subCategory) => subCategory.products, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'sub_category_code',
    referencedColumnName: 'code',
    foreignKeyConstraintName: 'fk_products_subcategory',
  })
  subCategory: SubCategory;

  @Column({ name: 'date_added', type: 'timestamptz' })
  dateAdded: Date;

  @Column({ name: 'updated_date', type: 'timestamptz' })
  updatedDate: Date;

  @Column({ name: 'added_by', type: 'varchar', length: 100 })
  addedBy: string;

  @Column({ name: 'modified_by', type: 'varchar', length: 100 })
  modifiedBy: string;
}
