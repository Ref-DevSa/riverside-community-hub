import type { Request, Response } from 'express';

/** Thrown for invalid client input; routes turn it into a 400 response. */
export class ValidationError extends Error {}

export function requiredString(value: unknown, field: string, maxLength = 200): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required`);
  }
  if (value.trim().length > maxLength) {
    throw new ValidationError(`${field} must be at most ${maxLength} characters`);
  }
  return value.trim();
}

export function positiveNumber(value: unknown, field: string, max = Number.MAX_SAFE_INTEGER): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (value === null || value === '' || !Number.isFinite(number) || number <= 0) {
    throw new ValidationError(`${field} must be greater than 0`);
  }
  if (number > max) {
    throw new ValidationError(`${field} must be at most ${max}`);
  }
  return number;
}

export function positiveInt(value: unknown, field: string): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) {
    throw new ValidationError(`${field} must be a valid id`);
  }
  return number;
}

/** Optional text: undefined stays undefined (field not sent), otherwise trimmed and length-checked. */
export function optionalText(value: unknown, field: string, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  if (value === null) return '';
  if (typeof value !== 'string') throw new ValidationError(`${field} must be text`);
  if (value.trim().length > maxLength) {
    throw new ValidationError(`${field} must be at most ${maxLength} characters`);
  }
  return value.trim();
}

export function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') throw new ValidationError(`${field} must be true or false`);
  return value;
}

export function isoDate(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ValidationError(`${field} must be a valid date`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${field} must be a valid date`);
  }
  return parsed.toISOString();
}

export interface Pagination {
  page: number;
  limit: number;
  from: number;
  to: number;
}

/** Reads ?page and ?limit (max 50) so list endpoints never return unbounded results. */
export function pagination(req: Request, defaultLimit = 10): Pagination {
  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const limit = Math.min(Math.max(Math.floor(Number(req.query.limit)) || defaultLimit, 1), 50);
  const from = (page - 1) * limit;
  return { page, limit, from, to: from + limit - 1 };
}

interface DbError {
  code?: string;
  message: string;
}

/**
 * Maps Postgres / PostgREST errors to HTTP responses. Messages raised by our own
 * database guards are safe to show; anything unexpected is logged, not leaked.
 */
export function sendDbError(res: Response, error: DbError) {
  switch (error.code) {
    case '23P01':
      return res.status(409).json({ error: 'That resource is already booked for the selected time.' });
    case '42501':
      return res.status(403).json({
        error: error.message.includes('row-level security')
          ? 'You are not allowed to do that.'
          : error.message
      });
    case '22023':
    case '23514':
      return res.status(400).json({ error: error.message });
    case '23503':
      return res.status(400).json({ error: 'A referenced record does not exist.' });
    case 'PGRST116':
      return res.status(404).json({ error: 'Not found' });
    default:
      console.error('Database error', error);
      return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}

export function sendValidationError(res: Response, error: unknown) {
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message });
  }
  throw error;
}
