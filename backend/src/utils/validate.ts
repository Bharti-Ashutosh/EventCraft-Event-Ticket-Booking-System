import { ZodSchema } from 'zod';
import { ValidationError } from '../domain/errors';

/**
 * Validates input against a Zod schema and throws a domain ValidationError on failure.
 */
export function parseOrThrow<T>(schema: ZodSchema<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const message = parsed.error.errors.map((e) => e.message).join(', ');
    throw new ValidationError(message);
  }
  return parsed.data;
}
