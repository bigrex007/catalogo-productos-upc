import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Catalog model: Category 1-N SubCategory 1-N Product, plus the users table.
 * Constraint names match the entities so TypeORM sees no schema drift.
 */
export class CreateCatalogAndUsers1796146850824 implements MigrationInterface {
  name = 'CreateCatalogAndUsers1796146850824';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "categories" (
        "code" varchar(10) NOT NULL,
        "name" varchar(100) NOT NULL,
        CONSTRAINT "pk_categories" PRIMARY KEY ("code")
      )`);

    await queryRunner.query(`
      CREATE TABLE "subcategories" (
        "code" varchar(20) NOT NULL,
        "category_code" varchar(10) NOT NULL,
        "name" varchar(100) NOT NULL,
        CONSTRAINT "pk_subcategories" PRIMARY KEY ("code"),
        CONSTRAINT "fk_subcategories_category" FOREIGN KEY ("category_code")
          REFERENCES "categories" ("code") ON DELETE RESTRICT ON UPDATE NO ACTION
      )`);
    await queryRunner.query(
      `CREATE INDEX "ix_subcategories_category_code" ON "subcategories" ("category_code")`,
    );

    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" SERIAL NOT NULL,
        "source_id" integer,
        "upc_code" bigint NOT NULL,
        "upc_description" varchar(255) NOT NULL DEFAULT '',
        "sub_category_code" varchar(20) NOT NULL,
        "date_added" TIMESTAMP WITH TIME ZONE NOT NULL,
        "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL,
        "added_by" varchar(100) NOT NULL,
        "modified_by" varchar(100) NOT NULL,
        CONSTRAINT "pk_products" PRIMARY KEY ("id"),
        CONSTRAINT "uq_products_upc_code" UNIQUE ("upc_code"),
        CONSTRAINT "ck_products_upc_code_range" CHECK ("upc_code" BETWEEN 0 AND 999999999999),
        CONSTRAINT "ck_products_dates" CHECK ("updated_date" >= "date_added"),
        CONSTRAINT "fk_products_subcategory" FOREIGN KEY ("sub_category_code")
          REFERENCES "subcategories" ("code") ON DELETE RESTRICT ON UPDATE NO ACTION
      )`);
    await queryRunner.query(
      `CREATE INDEX "ix_products_sub_category_code" ON "products" ("sub_category_code")`,
    );

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "username" varchar(150) NOT NULL,
        "password" varchar(255) NOT NULL,
        "role" varchar(20) NOT NULL,
        CONSTRAINT "pk_users" PRIMARY KEY ("id"),
        CONSTRAINT "uq_users_username" UNIQUE ("username"),
        CONSTRAINT "ck_users_role" CHECK ("role" IN ('admin', 'manager'))
      )`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP TABLE "subcategories"`);
    await queryRunner.query(`DROP TABLE "categories"`);
  }
}
