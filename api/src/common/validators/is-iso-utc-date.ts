import { registerDecorator, ValidationOptions } from 'class-validator';
import { ISO_UTC_FORMAT, parseIsoUtc } from '../utils/date.util';

/** The value must be a real UTC date written as YYYY-MM-DDTHH:mm:ssZ (brief, section 4). */
export function IsIsoUtcDate(options?: ValidationOptions): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      name: 'isIsoUtcDate',
      target: target.constructor,
      propertyName: propertyName as string,
      options: {
        message: `$property must be a valid UTC date in ${ISO_UTC_FORMAT} format`,
        ...options,
      },
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && parseIsoUtc(value) !== null,
      },
    });
  };
}
