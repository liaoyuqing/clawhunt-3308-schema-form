import type { FieldSchema, FormValues } from './types';
import { isValidPhone } from '../utils/phone';

/** 判断字段值是否为空（undefined / null / 空串 / 空数组）。 */
export function isBlank(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function measure(field: FieldSchema, value: unknown): number | undefined {
  if (field.type === 'number' || field.type === 'money') {
    return typeof value === 'number' ? value : undefined;
  }
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'string') return value.length;
  return undefined;
}

function isNumericScale(field: FieldSchema): boolean {
  return field.type === 'number' || field.type === 'money';
}

/** 校验单个字段，返回错误文案；通过时返回 undefined。 */
export async function validateFieldValue(
  field: FieldSchema,
  value: unknown,
  values: FormValues,
): Promise<string | undefined> {
  if (field.required && isBlank(value)) {
    return field.requiredMessage ?? '请填写' + field.label;
  }
  if (isBlank(value)) return undefined;

  if (field.type === 'money' && (typeof value !== 'number' || !Number.isInteger(value))) {
    return '金额需为整数分';
  }
  if (field.type === 'phone' && typeof value === 'string' && !isValidPhone(value)) {
    return '手机号格式不正确';
  }

  if (field.pattern !== undefined) {
    const pattern = field.pattern instanceof RegExp ? field.pattern : new RegExp(field.pattern);
    if (!pattern.test(String(value))) {
      return field.patternMessage ?? field.label + '格式不正确';
    }
  }

  const measured = measure(field, value);
  const measuredIsArray = Array.isArray(value);
  if (measured !== undefined) {
    if (field.min !== undefined && measured < field.min) {
      if (field.minMessage) return field.minMessage;
      if (measuredIsArray) return field.label + '至少选择 ' + field.min + ' 项';
      if (isNumericScale(field)) return field.label + '不能小于 ' + field.min;
      return field.label + '长度不能少于 ' + field.min;
    }
    if (field.max !== undefined && measured > field.max) {
      if (field.maxMessage) return field.maxMessage;
      if (measuredIsArray) return field.label + '最多选择 ' + field.max + ' 项';
      if (isNumericScale(field)) return field.label + '不能大于 ' + field.max;
      return field.label + '长度不能超过 ' + field.max;
    }
  }

  if (field.validate) {
    const message = await field.validate(value, values);
    if (message) return message;
  }
  return undefined;
}

/** 只校验可见字段，返回 {字段名: 错误文案}。 */
export async function validateFormValues(
  fields: FieldSchema[],
  values: FormValues,
): Promise<Record<string, string>> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.visibleWhen && !field.visibleWhen(values)) continue;
    const message = await validateFieldValue(field, values[field.name], values);
    if (message) errors[field.name] = message;
  }
  return errors;
}

/** 当前可见字段。 */
export function visibleFields(fields: FieldSchema[], values: FormValues): FieldSchema[] {
  return fields.filter((field) => !field.visibleWhen || field.visibleWhen(values));
}

/**
 * 组装提交数据：被 visibleWhen 隐藏的字段不参与提交；
 * undefined 与 null 直接丢弃，false / 0 / 空数组等有效值保留。
 */
export function collectSubmitValues(fields: FieldSchema[], values: FormValues): FormValues {
  const payload: FormValues = {};
  for (const field of visibleFields(fields, values)) {
    const value = values[field.name];
    if (value === undefined || value === null) continue;
    payload[field.name] = value;
  }
  return payload;
}
