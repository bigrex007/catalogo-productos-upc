import { Check, Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

export const USER_ROLES = ['admin', 'manager'] as const;
export type UserRole = (typeof USER_ROLES)[number];

@Entity({ name: 'users' })
@Unique('uq_users_username', ['username'])
@Check('ck_users_role', `"role" IN ('admin', 'manager')`)
export class User {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'pk_users' })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  username: string;

  /**
   * Stored in plain text on purpose: the brief requires support staff to be able
   * to read a forgotten password from the database. Documented as a risk in the README.
   */
  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 20 })
  role: UserRole;
}
