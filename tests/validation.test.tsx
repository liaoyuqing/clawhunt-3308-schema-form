import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaForm } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { fieldError, textInput } from './helpers';

const schema: FormSchema = {
  columns: 1,
  fields: [
    {
      name: 'code',
      label: '会员编号',
      type: 'input',
      required: true,
      pattern: '^[A-Z]{3}-\\d{4}$',
      patternMessage: '格式应为 ABC-1234',
    },
    { name: 'seats', label: '工位数', type: 'number', min: 1, max: 50 },
    {
      name: 'tags',
      label: '标签',
      type: 'multiSelect',
      min: 2,
      options: [
        { label: '重点招商', value: 'key' },
        { label: '产业联盟', value: 'alliance' },
        { label: '年度合作', value: 'annual' },
      ],
    },
    {
      name: 'title',
      label: '会员名称',
      type: 'input',
      validate: async (value, values) => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        if (value === '已存在' && values.code !== undefined) return '该名称已被占用';
        return undefined;
      },
    },
  ],
};

describe('校验规则', () => {
  it('required 在空值时报错且不提交', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(fieldError('code')).toHaveTextContent('请填写会员编号'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pattern 不匹配时给出自定义文案', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.type(textInput('code'), 'abc');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(fieldError('code')).toHaveTextContent('格式应为 ABC-1234'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pattern 匹配时通过并提交', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.type(textInput('code'), 'ABC-1234');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect((onSubmit.mock.calls[0][0] as Record<string, unknown>).code).toBe('ABC-1234');
  });

  it('number 字段 min / max 生效', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<SchemaForm schema={schema} initialValues={{ code: 'ABC-1234', seats: 0 }} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: '提交' }));
    await waitFor(() => expect(fieldError('seats')).toHaveTextContent('工位数不能小于 1'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('数组字段 min 按选项个数校验', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <SchemaForm
        schema={schema}
        initialValues={{ code: 'ABC-1234', tags: ['key'] }}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole('button', { name: '提交' }));
    await waitFor(() => expect(fieldError('tags')).toHaveTextContent('标签至少选择 2 项'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('自定义异步校验在提交时执行并显示错误', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <SchemaForm
        schema={schema}
        initialValues={{ code: 'ABC-1234', title: '已存在' }}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(fieldError('title')).toHaveTextContent('该名称已被占用'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('失焦时单字段校验', async () => {
    const user = userEvent.setup();
    render(<SchemaForm schema={schema} />);

    await user.type(textInput('code'), 'ab');
    await user.tab();

    await waitFor(() => expect(fieldError('code')).toHaveTextContent('格式应为 ABC-1234'));
    expect(within(screen.getByTestId('field-code')).getByText('格式应为 ABC-1234')).toBeInTheDocument();
  });
});
