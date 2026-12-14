import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaForm } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { textInput } from './helpers';

const moneySchema: FormSchema = {
  columns: 1,
  fields: [{ name: 'annualFee', label: '年度会费', type: 'money', required: true }],
};

describe('AC1：money 字段输入 1234.56，表单值为整数分 123456', () => {
  it('onValuesChange 收到的值是 123456', async () => {
    const user = userEvent.setup();
    const changes = vi.fn();
    render(<SchemaForm schema={moneySchema} onValuesChange={changes} />);

    await user.type(textInput('annualFee'), '1234.56');

    expect(changes).toHaveBeenCalled();
    expect(changes).toHaveBeenLastCalledWith({ annualFee: 123456 });
  });

  it('提交数据中的金额是整数分（number 类型）', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SchemaForm schema={moneySchema} onSubmit={onSubmit} />);

    await user.type(textInput('annualFee'), '1234.56');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.annualFee).toBe(123456);
    expect(typeof payload.annualFee).toBe('number');
    expect(Number.isInteger(payload.annualFee)).toBe(true);
  });

  it('0.1 元与 19.99 元不产生浮点误差', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SchemaForm schema={moneySchema} onSubmit={onSubmit} />);

    await user.type(textInput('annualFee'), '19.99');
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect((onSubmit.mock.calls[0][0] as Record<string, unknown>).annualFee).toBe(1999);
  });

  it('超过两位小数时给出格式提示，且不写入表单值', async () => {
    const user = userEvent.setup();
    const changes = vi.fn();
    render(<SchemaForm schema={moneySchema} onValuesChange={changes} />);

    await user.type(textInput('annualFee'), '12.345');

    expect(screen.getByTestId('money-error-annualFee')).toHaveTextContent('金额需为数字，最多两位小数');
    expect(changes).not.toHaveBeenLastCalledWith(expect.objectContaining({ annualFee: 12345 }));
  });
});
