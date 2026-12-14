import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError, SchemaForm } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { fieldWrapper, textInput } from './helpers';

const schema: FormSchema = {
  columns: 1,
  fields: [
    { name: 'memberNo', label: '会员编号', type: 'input', required: true },
    { name: 'contactPhone', label: '联系人手机号', type: 'phone' },
  ],
};

describe('AC3：接口返回 422 后字段下显示错误信息', () => {
  it('FastAPI 风格 detail.loc 映射到对应字段', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(422, {
        detail: [{ loc: ['body', 'memberNo'], msg: '会员编号已被占用', type: 'value_error' }],
      }),
    );
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.type(textInput('memberNo'), 'M-0001');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(screen.getByTestId('error-memberNo')).toHaveTextContent('会员编号已被占用'));
    expect(fieldWrapper('memberNo').dataset.invalid).toBe('true');
    expect(screen.queryByTestId('error-contactPhone')).toBeNull();
  });

  it('{errors: {field: message}} 结构同样映射到字段下', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(422, { errors: { contactPhone: '该手机号已被其他会员占用' } }),
    );
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.type(textInput('memberNo'), 'M-0002');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() =>
      expect(screen.getByTestId('error-contactPhone')).toHaveTextContent('该手机号已被其他会员占用'),
    );
  });

  it('修改该字段后错误提示自动清除', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError(422, { detail: [{ loc: ['body', 'memberNo'], msg: '会员编号已被占用' }] }));
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.type(textInput('memberNo'), 'M-0001');
    await user.click(screen.getByRole('button', { name: '提交' }));
    await waitFor(() => expect(screen.getByTestId('error-memberNo')).toBeInTheDocument());

    await user.type(textInput('memberNo'), '-X');
    await waitFor(() => expect(screen.queryByTestId('error-memberNo')).toBeNull());
    expect(fieldWrapper('memberNo').dataset.invalid).toBe('false');
  });

  it('非 422 错误显示整体提示，而不是字段错误', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(500, { message: '服务暂时不可用' }));
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    await user.type(textInput('memberNo'), 'M-0003');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(screen.getByTestId('schema-form-alert')).toHaveTextContent('服务暂时不可用'));
    expect(screen.queryByTestId('error-memberNo')).toBeNull();
  });
});
