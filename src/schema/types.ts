import type { ReactNode } from 'react';

/** 字段控件类型。money 的值为整数分，其余按控件语义保存原始值。 */
export type FieldType =
  | 'input'
  | 'textarea'
  | 'number'
  | 'select'
  | 'multiSelect'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'date'
  | 'dateRange'
  | 'cascader'
  | 'upload'
  | 'phone'
  | 'money';

export interface FieldOption {
  label: string;
  value: string | number;
  disabled?: boolean;
  children?: FieldOption[];
}

/** 上传控件保存的文件描述，不包含文件内容。 */
export interface UploadedFileMeta {
  name: string;
  size: number;
  type: string;
}

export type FormValues = Record<string, unknown>;

export type CustomValidator = (
  value: unknown,
  values: FormValues,
) => string | undefined | null | Promise<string | undefined | null>;

export interface FieldSchema {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  requiredMessage?: string;
  /** 正则或正则字符串，对字符串形式的值做匹配。 */
  pattern?: RegExp | string;
  patternMessage?: string;
  /** 数值字段按数值比较；数组字段比较元素个数；字符串字段比较字符长度。 */
  min?: number;
  max?: number;
  minMessage?: string;
  maxMessage?: string;
  /** 静态选项。 */
  options?: FieldOption[];
  /** 异步选项加载器：入参为搜索关键词，返回匹配选项。 */
  loadOptions?: (keyword: string) => Promise<FieldOption[]>;
  /** 上传控件允许的后缀或 MIME，逗号分隔。 */
  accept?: string;
  /** 上传控件单文件大小上限（MB）。 */
  maxSizeMB?: number;
  validate?: CustomValidator;
  /** 入参为当前表单值，返回 false 时字段隐藏且不参与提交与校验。 */
  visibleWhen?: (values: FormValues) => boolean;
  /** 入参为当前表单值，返回 true 时字段只读。 */
  disabledWhen?: (values: FormValues) => boolean;
  defaultValue?: unknown;
  /** 栅格占位列数，最大不超过表单列数。 */
  span?: 1 | 2 | 3;
  help?: ReactNode;
  disabled?: boolean;
}

export interface SectionSchema {
  title?: string;
  description?: string;
  /** 该区块包含的字段名，顺序即渲染顺序。 */
  fields: string[];
}

export interface FormSchema {
  /** 1 / 2 / 3 列布局，默认 1。 */
  columns?: 1 | 2 | 3;
  fields: FieldSchema[];
  /** 不填时所有字段渲染在一个无标题区块里。 */
  sections?: SectionSchema[];
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export type ApiFieldErrors = Record<string, string>;
