import { useEffect, useRef, useState } from 'react';
import type { ComponentProps, ComponentType, ElementType } from 'react';
import {
  Button,
  Cascader,
  Checkbox,
  DatePicker,
  DateRangePicker,
  Input,
  InputNumber,
  Radio,
  Select,
  Switch,
  Textarea,
} from 'tdesign-react';
import type { FieldSchema, UploadedFileMeta } from '../../schema/types';
import { formatCents, parseYuanToCents } from '../../utils/money';
import { formatPhoneDisplay, isValidPhone, normalizePhone } from '../../utils/phone';
import { useRemoteOptions } from './useRemoteOptions';

export interface FieldControlProps {
  field: FieldSchema;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
}

function asText(value: unknown): string {
  return value === undefined || value === null ? '' : String(value);
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

/**
 * TDesign 1.x 的受控组件没有声明 id/name 这类透传属性（运行时其实会落到根节点），
 * 这里用一次类型收敛换取可读的调用点，避免在每个字段里写 as any。
 */
function looseControl<T extends ElementType>(component: T) {
  return component as unknown as ComponentType<ComponentProps<T> & { id?: string; name?: string }>;
}

const LooseInput = looseControl(Input);
const LooseInputNumber = looseControl(InputNumber);
const LooseSelect = looseControl(Select);
const LooseSwitch = looseControl(Switch);
const LooseDatePicker = looseControl(DatePicker);
const LooseDateRangePicker = looseControl(DateRangePicker);
const LooseCascader = looseControl(Cascader);

function normalizeDateValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return value.getFullYear() + '-' + month + '-' + day;
  }
  return '';
}

interface MoneyInputProps {
  name: string;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
}

function MoneyInput({ name, value, disabled, onChange, onBlur }: MoneyInputProps) {
  const cents = asNumber(value);
  const [text, setText] = useState(() => formatCents(cents));
  const [message, setMessage] = useState<string>();
  const focused = useRef(false);
  const latestCents = useRef<number | undefined>(cents);
  latestCents.current = cents;

  useEffect(() => {
    if (!focused.current) setText(formatCents(cents));
  }, [cents]);

  return (
    <div className="schema-form__money">
      <LooseInput
        id={name}
        name={name}
        value={text}
        disabled={disabled}
        onFocus={() => {
          focused.current = true;
        }}
        onChange={(raw) => {
          const next = String(raw ?? '');
          setText(next);
          if (next.trim() === '') {
            setMessage(undefined);
            onChange(undefined);
            return;
          }
          const parsed = parseYuanToCents(next);
          if (parsed === null) {
            setMessage('金额需为数字，最多两位小数');
            return;
          }
          setMessage(undefined);
          onChange(parsed);
        }}
        onBlur={() => {
          focused.current = false;
          const parsed = parseYuanToCents(text);
          if (parsed !== null) {
            setText(formatCents(parsed));
            onChange(parsed);
            setMessage(undefined);
          } else if (text.trim() !== '') {
            setText(formatCents(latestCents.current));
            setMessage('金额需为数字，最多两位小数');
          }
          onBlur();
        }}
      />
      <span className="schema-form__unit">元</span>
      {message ? (
        <div className="schema-form__field-error" role="alert" data-testid={'money-error-' + name}>
          {message}
        </div>
      ) : null}
    </div>
  );
}

interface PhoneInputProps {
  name: string;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
}

function PhoneInput({ name, value, disabled, onChange, onBlur }: PhoneInputProps) {
  const digits = asText(value);
  const [text, setText] = useState(() => formatPhoneDisplay(digits));
  const [message, setMessage] = useState<string>();
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(formatPhoneDisplay(digits));
  }, [digits]);

  const apply = (display: string) => {
    const nextDigits = normalizePhone(display);
    setText(display);
    onChange(nextDigits);
    return nextDigits;
  };

  return (
    <div className="schema-form__phone">
      <LooseInput
        id={name}
        name={name}
        value={text}
        disabled={disabled}
        onFocus={() => {
          focused.current = true;
        }}
        onChange={(raw) => {
          apply(String(raw ?? ''));
          setMessage(undefined);
        }}
        onBlur={() => {
          focused.current = false;
          const nextDigits = apply(formatPhoneDisplay(normalizePhone(text)));
          setMessage(nextDigits !== '' && !isValidPhone(nextDigits) ? '手机号格式不正确' : undefined);
          onBlur();
        }}
      />
      {message ? (
        <div className="schema-form__field-error" role="alert" data-testid={'phone-error-' + name}>
          {message}
        </div>
      ) : null}
    </div>
  );
}

function matchesAccept(file: File, accept: string): boolean {
  const rules = accept
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter((rule) => rule !== '');
  if (rules.length === 0) return true;
  return rules.some((rule) => {
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
    return file.type.toLowerCase() === rule;
  });
}

interface UploadFieldProps {
  field: FieldSchema;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
}

function UploadField({ field, value, disabled, onChange, onBlur }: UploadFieldProps) {
  const files: UploadedFileMeta[] = Array.isArray(value)
    ? (value as UploadedFileMeta[])
    : [];
  const [message, setMessage] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const accept = field.accept ?? '';
  const maxSizeMB = field.maxSizeMB;

  const pick = (picked: FileList | null) => {
    const list = Array.from(picked ?? []);
    const accepted: UploadedFileMeta[] = [];
    let nextMessage: string | undefined;
    for (const file of list) {
      if (accept !== '' && !matchesAccept(file, accept)) {
        nextMessage = '仅支持 ' + accept + ' 格式';
        continue;
      }
      if (maxSizeMB !== undefined && file.size > maxSizeMB * 1024 * 1024) {
        nextMessage = '单个文件不超过 ' + maxSizeMB + ' MB';
        continue;
      }
      accepted.push({ name: file.name, size: file.size, type: file.type });
    }
    setMessage(nextMessage);
    if (accepted.length > 0) onChange([...files, ...accepted]);
  };

  const remove = (index: number) => {
    onChange(files.filter((_, current) => current !== index));
  };

  return (
    <div className="schema-form__upload">
      <input
        ref={inputRef}
        id={field.name}
        name={field.name}
        className="schema-form__upload-input"
        type="file"
        multiple
        accept={accept}
        disabled={disabled}
        data-testid={'upload-' + field.name}
        onChange={(event) => {
          pick(event.target.files);
          event.target.value = '';
          onBlur();
        }}
      />
      <Button variant="outline" disabled={disabled} onClick={() => inputRef.current?.click()}>
        选择文件
      </Button>
      {files.length > 0 ? (
        <ul className="schema-form__upload-list" data-testid={'upload-list-' + field.name}>
          {files.map((file, index) => (
            <li key={file.name + '-' + index} className="schema-form__upload-item">
              <span>{file.name}</span>
              <span className="schema-form__upload-size">{(file.size / 1024).toFixed(1)} KB</span>
              <Button size="small" variant="text" disabled={disabled} onClick={() => remove(index)}>
                移除
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {message ? (
        <div className="schema-form__field-error" role="alert" data-testid={'upload-error-' + field.name}>
          {message}
        </div>
      ) : null}
    </div>
  );
}

interface RemoteSelectProps {
  field: FieldSchema;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
}

function RemoteSelect({ field, value, disabled, onChange, onBlur }: RemoteSelectProps) {
  const loader = field.loadOptions as (keyword: string) => Promise<import('../../schema/types').FieldOption[]>;
  const state = useRemoteOptions(loader, field.options);
  return (
    <div
      className="schema-form__remote-select"
      data-options-count={state.options.length}
      data-loading={state.loading ? 'true' : 'false'}
    >
      <LooseSelect
        id={field.name}
        name={field.name}
        value={asText(value) === '' ? undefined : (value as never)}
        options={state.options as never}
        filterable
        clearable
        loading={state.loading}
        disabled={disabled}
        onSearch={(keyword: string) => state.search(keyword)}
        onChange={(next: unknown) => onChange(next)}
        onBlur={onBlur}
      />
    </div>
  );
}

/** 按字段类型渲染具体控件。 */
export function FieldControl({ field, value, disabled, onChange, onBlur }: FieldControlProps) {
  const locked = disabled || field.disabled === true;

  switch (field.type) {
    case 'textarea':
      return (
        <Textarea
          id={field.name}
          name={field.name}
          value={asText(value)}
          autosize={{ minRows: 3, maxRows: 6 }}
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
          onBlur={onBlur}
        />
      );
    case 'number':
      return (
        <LooseInputNumber
          id={field.name}
          name={field.name}
          value={asNumber(value)}
          theme="normal"
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
          onBlur={onBlur}
        />
      );
    case 'select':
    case 'multiSelect':
      if (field.loadOptions) {
        return <RemoteSelect field={field} value={value} disabled={locked} onChange={onChange} onBlur={onBlur} />;
      }
      return (
        <LooseSelect
          id={field.name}
          name={field.name}
          value={value as never}
          options={field.options as never}
          multiple={field.type === 'multiSelect'}
          clearable
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
          onBlur={onBlur}
        />
      );
    case 'radio':
      return (
        <Radio.Group
          name={field.name}
          value={value as never}
          options={field.options as never}
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
        />
      );
    case 'checkbox':
      return (
        <Checkbox.Group
          name={field.name}
          value={asStringArray(value) as never}
          options={field.options as never}
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
        />
      );
    case 'switch':
      return (
        <LooseSwitch
          name={field.name}
          value={asBoolean(value)}
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
        />
      );
    case 'date':
      return (
        <LooseDatePicker
          id={field.name}
          name={field.name}
          value={asText(value) === '' ? undefined : (value as never)}
          clearable
          disabled={locked}
          onChange={(next: unknown) => onChange(normalizeDateValue(next))}
          onBlur={onBlur}
        />
      );
    case 'dateRange':
      return (
        <LooseDateRangePicker
          name={field.name}
          value={asStringArray(value) as never}
          clearable
          disabled={locked}
          onChange={(next: unknown) => onChange(Array.isArray(next) ? next : [])}
        />
      );
    case 'cascader':
      return (
        <LooseCascader
          id={field.name}
          name={field.name}
          value={asStringArray(value) as never}
          options={field.options as never}
          clearable
          disabled={locked}
          onChange={(next: unknown) => onChange(Array.isArray(next) ? next : [])}
        />
      );
    case 'upload':
      return <UploadField field={field} value={value} disabled={locked} onChange={onChange} onBlur={onBlur} />;
    case 'phone':
      return <PhoneInput name={field.name} value={value} disabled={locked} onChange={onChange} onBlur={onBlur} />;
    case 'money':
      return <MoneyInput name={field.name} value={value} disabled={locked} onChange={onChange} onBlur={onBlur} />;
    case 'input':
    default:
      return (
        <LooseInput
          id={field.name}
          name={field.name}
          value={asText(value)}
          clearable
          disabled={locked}
          onChange={(next: unknown) => onChange(next)}
          onBlur={onBlur}
        />
      );
  }
}