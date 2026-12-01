import { ValueTransformer } from 'typeorm';

export const UPC_LENGTH = 12;

/**
 * UPC codes are stored as BIGINT (numeric, smaller and faster to search, as the brief asks),
 * but exposed as 12-character strings so leading zeros are kept (e.g. "010433218194").
 * The pg driver returns BIGINT values as strings, which avoids precision loss.
 */
export const upcTransformer: ValueTransformer = {
  to: (value?: string | null) => value,
  from: (value: string | null) =>
    value === null ? null : value.padStart(UPC_LENGTH, '0'),
};
