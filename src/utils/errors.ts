import type { ApiFieldErrors } from '../schema/types';

/** 业务接口错误：携带 HTTP 状态与响应体，供 422 字段映射使用。 */
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown, message?: string) {
    super(message ?? '接口返回状态 ' + status);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export interface NormalizedApiError {
  status?: number;
  message?: string;
  fields: ApiFieldErrors;
}

const LOCATION_PREFIXES = new Set(['body', 'query', 'path', 'header', 'cookie', 'form', 'json']);

function readStatus(source: Record<string, unknown>): number | undefined {
  const candidates = [source.status, source.statusCode, source.code];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && candidate >= 400) return candidate;
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** 从 FastAPI 的 loc 数组里取出字段名，优先匹配 schema 中已声明的字段。 */
function fieldFromLocation(location: unknown, allowed?: string[]): string | undefined {
  if (!Array.isArray(location)) return undefined;
  const segments = location.filter((segment): segment is string => typeof segment === 'string');
  let candidates = segments.filter((segment) => !LOCATION_PREFIXES.has(segment));
  if (allowed && allowed.length > 0) {
    const matched = candidates.filter((segment) => allowed.includes(segment));
    if (matched.length > 0) return matched[0];
  }
  candidates = candidates.filter((segment) => !/^\d+$/.test(segment));
  return candidates.length > 0 ? candidates[candidates.length - 1] : undefined;
}

function fromDetailList(detail: unknown, allowed?: string[]): ApiFieldErrors {
  const fields: ApiFieldErrors = {};
  if (!Array.isArray(detail)) return fields;
  for (const item of detail) {
    if (!isRecord(item)) continue;
    const field = fieldFromLocation(item.loc, allowed);
    const message = typeof item.msg === 'string' ? item.msg : undefined;
    if (field && message) fields[field] = message;
  }
  return fields;
}

function fromErrorMap(value: unknown, allowed?: string[]): ApiFieldErrors {
  const fields: ApiFieldErrors = {};
  if (Array.isArray(value)) {
    for (const item of value) {
      if (!isRecord(item)) continue;
      const field = typeof item.field === 'string' ? item.field : undefined;
      const message = typeof item.message === 'string' ? item.message : undefined;
      if (field && message) fields[field] = message;
    }
    return fields;
  }
  if (!isRecord(value)) return fields;
  for (const [key, message] of Object.entries(value)) {
    if (typeof message !== 'string') continue;
    if (allowed && allowed.length > 0 && !allowed.includes(key)) continue;
    fields[key] = message;
  }
  return fields;
}

/**
 * 归一化接口错误：支持 {status, errors:{field:msg}}、{detail:[{loc,msg}]}、
 * ApiError(422, body) 以及带 response 的通用错误对象。未知结构转为整体提示。
 */
export function normalizeApiError(error: unknown, allowedFields?: string[]): NormalizedApiError {
  if (!isRecord(error)) {
    return { fields: {}, message: typeof error === 'string' ? error : '提交失败，请稍后重试' };
  }

  let status = readStatus(error);
  let body: unknown = error.body ?? error.data ?? error.response ?? error;
  if (status === undefined && isRecord(error.response)) status = readStatus(error.response);
  if (isRecord(body) && typeof body.status === 'number' && body.status >= 400 && status === undefined) {
    status = body.status;
  }
  if (body === error && (error.detail !== undefined || error.errors !== undefined)) body = error;

  const message = typeof error.message === 'string' && error.message !== '' ? error.message : undefined;
  const payload = isRecord(body) ? body : undefined;
  const fields: ApiFieldErrors = {};
  if (payload) {
    Object.assign(fields, fromDetailList(payload.detail, allowedFields));
    Object.assign(fields, fromErrorMap(payload.errors, allowedFields));
    Object.assign(fields, fromErrorMap(payload.fieldErrors, allowedFields));
  }

  let generalMessage: string | undefined;
  if (payload && typeof payload.detail === 'string') generalMessage = payload.detail;
  if (payload && typeof payload.message === 'string' && Object.keys(fields).length === 0) {
    generalMessage = payload.message;
  }
  if (!generalMessage && Object.keys(fields).length === 0) {
    if (status !== undefined && status !== 422) generalMessage = message ?? '提交失败，请稍后重试';
    else if (status === 422 && message) generalMessage = message;
  }

  return { status, message: generalMessage, fields };
}
