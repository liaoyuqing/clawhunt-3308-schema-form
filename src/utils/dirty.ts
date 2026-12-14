import type { FieldSchema, FormValues } from '../schema/types';

/** 以字段声明为准，构造初始值（含默认值），并丢弃 undefined。 */
export function buildInitialValues(fields: FieldSchema[], provided?: FormValues): FormValues {
  const result: FormValues = {};
  for (const field of fields) {
    const fromProvided = provided ? provided[field.name] : undefined;
    const value = fromProvided !== undefined ? fromProvided : field.defaultValue;
    if (value !== undefined) result[field.name] = value;
  }
  return result;
}

/** 只保留 schema 中声明的字段，丢弃 undefined。 */
export function normalizeValues(fields: FieldSchema[], values: FormValues): FormValues {
  const result: FormValues = {};
  for (const field of fields) {
    const value = values[field.name];
    if (value !== undefined) result[field.name] = value;
  }
  return result;
}

/** 键排序后的稳定序列化，用于未保存修改比较。 */
export function stableStringify(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).filter((key) => record[key] !== undefined).sort();
  const entries = keys.map((key) => JSON.stringify(key) + ':' + stableStringify(record[key]));
  return '{' + entries.join(',') + '}';
}

export function isSameValues(left: unknown, right: unknown): boolean {
  return stableStringify(left) === stableStringify(right);
}
