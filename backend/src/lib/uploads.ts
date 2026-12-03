import express from 'express';
import { ValidationError } from './validation.js';

/** File types accepted per upload, mapped to the extension used in storage. */
export const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
export const DOCUMENT_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' } as const;

export const MB = 1024 * 1024;

/**
 * The first bytes each accepted format always starts with. Checking them means a
 * file only gets stored if it really is what its Content-Type claims.
 */
const SIGNATURES: Record<string, (bytes: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  'application/pdf': (b) => b.toString('latin1', 0, 5) === '%PDF-'
};

/**
 * Reads the request body as raw bytes (the browser sends the file itself, with
 * its type in Content-Type). Bodies over the limit get a 413 from the error handler.
 */
export function rawFile(limitBytes: number) {
  return express.raw({ type: () => true, limit: limitBytes });
}

/** Checks the uploaded body and returns its content type and file extension. */
export function readUpload<T extends Record<string, string>>(
  body: unknown,
  contentType: string | undefined,
  allowed: T,
  label: string
): { bytes: Buffer; type: keyof T & string; extension: string } {
  const type = (contentType ?? '').split(';')[0].trim().toLowerCase();
  if (!(type in allowed)) {
    const names = Object.values(allowed).map((ext) => ext.toUpperCase()).join(', ');
    throw new ValidationError(`${label} must be one of: ${names}`);
  }
  if (!Buffer.isBuffer(body) || body.length === 0) throw new ValidationError('Choose a file to upload');
  if (!SIGNATURES[type]?.(body)) throw new ValidationError(`${label} does not look like a valid ${allowed[type].toUpperCase()} file`);
  return { bytes: body, type: type as keyof T & string, extension: allowed[type] };
}
