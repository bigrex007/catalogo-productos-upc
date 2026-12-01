import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Largest value of a PostgreSQL integer (products.id is SERIAL). */
const MAX_ID = 2_147_483_647;

/**
 * Validates the :id route parameter: a positive integer that fits the id column.
 * Without the upper bound, an id like 99999999999 would reach PostgreSQL and fail
 * with a 500 instead of a clear 400.
 * The global ValidationPipe (transform: true) may already have converted the value
 * to a number ("abc" becomes NaN), so both forms are accepted and the message does
 * not echo the converted value.
 */
@Injectable()
export class ProductIdPipe implements PipeTransform<string | number, number> {
  transform(value: string | number): number {
    const id = typeof value === 'number' ? value : Number(value);
    const isDigits = typeof value === 'number' || /^\d+$/.test(value);
    if (!isDigits || !Number.isInteger(id) || id < 1 || id > MAX_ID) {
      throw new BadRequestException(
        `id must be a positive integer up to ${MAX_ID}`,
      );
    }
    return id;
  }
}
