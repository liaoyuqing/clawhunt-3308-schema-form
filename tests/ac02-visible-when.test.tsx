import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaForm } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { fieldWrapper, textInput } from './helpers';

const schema: FormSchema = {
  columns: 1,
  fields: [
    {
      name: 'memberType',
      label: '会员类型',
      type: 'radio',
      required: true,
      defaultValue: 'enterprise',
      options: [
        { label: '企业会员', value: 'enterprise' },
        { label: '个人会员', value: 'personal' },
      ],
    },
    {
      name: 'companyName',
      label: '企业名称',
      type: 'input',
      required: true,
      visibleWhen: (values) => values.memberType === 'enterprise',
    },
    {
      name: 'nickname',
      label: '会员昵称',
      type: 'input',
      visibleWhen: (values) => values.memberType === 'personal',
    },
  ],
};

describe('AC2：visibleWhen 为 false 的字段不出现在提交数据中', () => {
  it('切换会员类型后字段隐藏，且隐藏字段不参与提交', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    expect(fieldWrapper('companyName')).toBeInTheDocument();
    expect(screen.queryByTestId('field-nickname')).toBeNull();

    await user.type(textInput('companyName'), '示例产业服务有限公司');
    expect(textInput('companyName')).toHaveValue('示例产业服务有限公司');

    const radios = within(fieldWrapper('memberType')).getAllByRole('radio');
    await user.click(radios[1]);

    await waitFor(() => expect(screen.queryByTestId('field-companyName')).toBeNull());
    expect(screen.getByTestId('field-nickname')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('companyName');
    expect(payload.memberType).toBe('personal');
  });

  it('隐藏的必填字段不参与校验', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SchemaForm schema={schema} onSubmit={onSubmit} />);

    const radios = within(fieldWrapper('memberType')).getAllByRole('radio');
    await user.click(radios[1]);
    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('error-companyName')).toBeNull();
  });
});
