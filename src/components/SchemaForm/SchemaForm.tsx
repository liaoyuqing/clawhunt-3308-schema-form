import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Button, Form } from 'tdesign-react';
import type { FieldSchema, FormSchema, FormValues } from '../../schema/types';
import { buildInitialValues, isSameValues, normalizeValues, stableStringify } from '../../utils/dirty';
import { collectSubmitValues, validateFieldValue, validateFormValues, visibleFields } from '../../schema/validate';
import { normalizeApiError } from '../../utils/errors';
import { FieldControl } from './FieldControl';

const FormItem = Form.FormItem;

export interface SchemaFormHandle {
  submit: () => Promise<void>;
  getValues: () => FormValues;
  getSubmitValues: () => FormValues;
  validate: () => Promise<Record<string, string>>;
  setFieldError: (name: string, message: string) => void;
  setFieldErrors: (errors: Record<string, string>) => void;
  clearErrors: () => void;
  reset: () => void;
  isDirty: () => boolean;
}

export interface SchemaFormProps {
  schema: FormSchema;
  initialValues?: FormValues;
  onSubmit?: (values: FormValues) => void | Promise<void>;
  onValuesChange?: (values: FormValues) => void;
  onDirtyChange?: (dirty: boolean) => void;
  submitText?: string;
  cancelText?: string;
  onCancel?: () => void;
  showActions?: boolean;
  disabled?: boolean;
  className?: string;
}

interface FieldGroup {
  key: string;
  title?: string;
  description?: string;
  fields: FieldSchema[];
}

function buildGroups(schema: FormSchema): FieldGroup[] {
  const declared = schema.fields;
  if (!schema.sections || schema.sections.length === 0) {
    return [{ key: 'all', fields: declared }];
  }
  const byName = new Map(declared.map((field) => [field.name, field]));
  const listed = new Set<string>();
  const groups: FieldGroup[] = [];
  schema.sections.forEach((section, index) => {
    const sectionFields: FieldSchema[] = [];
    for (const name of section.fields) {
      const field = byName.get(name);
      if (!field || listed.has(name)) continue;
      listed.add(name);
      sectionFields.push(field);
    }
    groups.push({
      key: 'section-' + index,
      title: section.title,
      description: section.description,
      fields: sectionFields,
    });
  });
  const rest = declared.filter((field) => !listed.has(field.name));
  if (rest.length > 0) groups.push({ key: 'section-rest', title: '其他', fields: rest });
  return groups;
}

export const SchemaForm = forwardRef<SchemaFormHandle, SchemaFormProps>(function SchemaForm(props, ref) {
  const {
    schema,
    initialValues,
    onSubmit,
    onValuesChange,
    onDirtyChange,
    submitText = '提交',
    cancelText = '取消',
    onCancel,
    showActions = true,
    disabled = false,
    className = '',
  } = props;

  const fields = schema.fields;
  const columns = schema.columns === 2 || schema.columns === 3 ? schema.columns : 1;
  const initial = useMemo(() => buildInitialValues(fields, initialValues), [fields, initialValues]);
  const initialSignature = stableStringify(initial);

  const [values, setValues] = useState<FormValues>(() => ({ ...initial }));
  const [baseline, setBaseline] = useState<FormValues>(() => ({ ...initial }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const valuesRef = useRef<FormValues>(values);
  valuesRef.current = values;
  const baselineRef = useRef<FormValues>(baseline);
  baselineRef.current = baseline;
  const initialRef = useRef<FormValues>(initial);
  initialRef.current = initial;
  const inFlight = useRef(false);

  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  const onValuesChangeRef = useRef(onValuesChange);
  onValuesChangeRef.current = onValuesChange;
  const onDirtyChangeRef = useRef(onDirtyChange);
  onDirtyChangeRef.current = onDirtyChange;

  const groups = useMemo(() => buildGroups(schema), [schema]);

  const dirty = useMemo(
    () => !isSameValues(normalizeValues(fields, values), baseline),
    [fields, values, baseline],
  );
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    onDirtyChangeRef.current?.(dirty);
  }, [dirty]);

  const lastInitialSignature = useRef(initialSignature);
  useEffect(() => {
    if (lastInitialSignature.current === initialSignature) return;
    lastInitialSignature.current = initialSignature;
    const next = { ...initialRef.current };
    valuesRef.current = next;
    setValues(next);
    setBaseline(next);
    setErrors({});
    setGeneralError(undefined);
  }, [initialSignature]);

  const setValue = useCallback((name: string, value: unknown) => {
    const next = { ...valuesRef.current, [name]: value };
    valuesRef.current = next;
    setValues(next);
    setErrors((previous) => {
      if (!(name in previous)) return previous;
      const copy = { ...previous };
      delete copy[name];
      return copy;
    });
    setGeneralError(undefined);
    onValuesChangeRef.current?.(next);
  }, []);

  const validateOne = useCallback(async (field: FieldSchema) => {
    const message = await validateFieldValue(field, valuesRef.current[field.name], valuesRef.current);
    setErrors((previous) => {
      if (!message) {
        if (!(field.name in previous)) return previous;
        const copy = { ...previous };
        delete copy[field.name];
        return copy;
      }
      return { ...previous, [field.name]: message };
    });
  }, []);

  const validateAll = useCallback(async () => {
    const current = valuesRef.current;
    return validateFormValues(visibleFields(fields, current), current);
  }, [fields]);

  const submitRef = useRef<() => Promise<void>>(async () => {});
  submitRef.current = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setGeneralError(undefined);
    try {
      const fieldErrors = await validateAll();
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        return;
      }
      setErrors({});
      const payload = collectSubmitValues(fields, valuesRef.current);
      await onSubmitRef.current?.(payload);
      const snapshot = normalizeValues(fields, valuesRef.current);
      baselineRef.current = snapshot;
      setBaseline(snapshot);
    } catch (error) {
      const normalized = normalizeApiError(error, fields.map((field) => field.name));
      if (Object.keys(normalized.fields).length > 0) {
        setErrors((previous) => ({ ...previous, ...normalized.fields }));
      }
      setGeneralError(normalized.message);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const resetRef = useRef<() => void>(() => {});
  resetRef.current = () => {
    const next = { ...initialRef.current };
    valuesRef.current = next;
    baselineRef.current = next;
    setValues(next);
    setBaseline(next);
    setErrors({});
    setGeneralError(undefined);
  };

  useImperativeHandle(
    ref,
    () => ({
      submit: () => submitRef.current(),
      getValues: () => ({ ...valuesRef.current }),
      getSubmitValues: () => collectSubmitValues(fields, valuesRef.current),
      validate: () => validateAll(),
      setFieldError: (name: string, message: string) => {
        setErrors((previous) => ({ ...previous, [name]: message }));
      },
      setFieldErrors: (next: Record<string, string>) => {
        setErrors((previous) => ({ ...previous, ...next }));
      },
      clearErrors: () => {
        setErrors({});
        setGeneralError(undefined);
      },
      reset: () => resetRef.current(),
      isDirty: () => dirtyRef.current,
    }),
    [fields, validateAll],
  );

  return (
    <div className={('schema-form ' + className).trim()} data-testid="schema-form">
      <Form
        colon={false}
        labelAlign="top"
        requiredMark={false}
        onSubmit={(context) => {
          context.e?.preventDefault?.();
        }}
      >
        {generalError ? (
          <div className="schema-form__alert" role="alert" data-testid="schema-form-alert">
            {generalError}
          </div>
        ) : null}
        {groups.map((group) => (
          <section className="schema-form__section" key={group.key} data-testid={'section-' + group.key}>
            {group.title ? <h3 className="schema-form__section-title">{group.title}</h3> : null}
            {group.description ? <p className="schema-form__section-desc">{group.description}</p> : null}
            <div
              className="schema-form__grid"
              data-columns={columns}
              style={{ gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))' }}
            >
              {group.fields.map((field) => {
                if (field.visibleWhen && !field.visibleWhen(values)) return null;
                const error = errors[field.name];
                const locked = disabled || (field.disabledWhen ? field.disabledWhen(values) : false);
                return (
                  <div
                    className="schema-form__field"
                    key={field.name}
                    data-testid={'field-' + field.name}
                    data-field-type={field.type}
                    data-invalid={error ? 'true' : 'false'}
                    style={field.span ? { gridColumn: 'span ' + Math.min(field.span, columns) } : undefined}
                  >
                    <FormItem
                      label={
                        <span className="schema-form__label">
                          {field.label}
                          {field.required ? (
                            <span className="schema-form__required" aria-hidden="true">
                              *
                            </span>
                          ) : null}
                        </span>
                      }
                      help={field.help}
                      status={error ? 'error' : undefined}
                    >
                      <FieldControl
                        field={field}
                        value={values[field.name]}
                        disabled={locked}
                        onChange={(next) => setValue(field.name, next)}
                        onBlur={() => {
                          void validateOne(field);
                        }}
                      />
                      {error ? (
                        <div className="schema-form__error" role="alert" data-testid={'error-' + field.name}>
                          {error}
                        </div>
                      ) : null}
                    </FormItem>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        {showActions ? (
          <div className="schema-form__actions">
            {onCancel ? (
              <Button variant="outline" disabled={submitting} onClick={onCancel}>
                {cancelText}
              </Button>
            ) : null}
            <Button
              theme="primary"
              loading={submitting}
              onClick={() => {
                void submitRef.current();
              }}
            >
              {submitText}
            </Button>
          </div>
        ) : null}
      </Form>
    </div>
  );
});
