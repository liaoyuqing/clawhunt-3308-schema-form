import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaForm } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { fieldWrapper, textInput } from './helpers';

const allTypesSchema: FormSchema = {
  columns: 2,
  fields: [
    { name: 'name', label: '名称', type: 'input', required: true },
    { name: 'intro', label: '简介', type: 'textarea' },
    { name: 'seats', label: '工位数', type: 'number', min: 1 },
    {
      name: 'level',
      label: '等级',
      type: 'select',
      options: [
        { label: '金卡', value: 'gold' },
        { label: '银卡', value: 'silver' },
      ],
    },
    {
      name: 'tags',
      label: '标签',
      type: 'multiSelect',
      options: [
        { label: '重点招商', value: 'key' },
        { label: '年度合作', value: 'annual' },
      ],
    },
    {
      name: 'kind',
      label: '类型',
      type: 'radio',
      options: [
        { label: '企业', value: 'enterprise' },
        { label: '个人', value: 'personal' },
      ],
    },
    {
      name: 'channels',
      label: '渠道',
      type: 'checkbox',
      options: [
        { label: '官网', value: 'website' },
        { label: '线下活动', value: 'event' },
        { label: '伙伴推荐', value: 'partner' },
      ],
    },
    { name: 'active', label: '启用', type: 'switch' },
    { name: 'joinDate', label: '入会日期', type: 'date' },
    { name: 'period', label: '服务周期', type: 'dateRange' },
    {
      name: 'region',
      label: '区域',
      type: 'cascader',
      options: [
        {
          label: '华东',
          value: 'east',
          children: [{ label: '上海', value: 'shanghai' }],
        },
      ],
    },
    { name: 'attachment', label: '附件', type: 'upload', accept: '.pdf,image/*', maxSizeMB: 1 },
    { name: 'phone', label: '手机号', type: 'phone' },
    { name: 'amount', label: '金额', type: 'money' },
  ],
};

describe('字段类型渲染', () => {
  it('14 种字段类型都渲染对应控件', () => {
    render(<SchemaForm schema={allTypesSchema} />);
    const expected: Record<string, string> = {
      name: 'input',
      intro: 'textarea',
      seats: 'number',
      level: 'select',
      tags: 'multiSelect',
      kind: 'radio',
      channels: 'checkbox',
      active: 'switch',
      joinDate: 'date',
      period: 'dateRange',
      region: 'cascader',
      attachment: 'upload',
      phone: 'phone',
      amount: 'money',
    };
    for (const [name, type] of Object.entries(expected)) {
      expect(fieldWrapper(name).dataset.fieldType).toBe(type);
    }
    expect(fieldWrapper('intro').querySelector('textarea')).not.toBeNull();
    expect(screen.getByTestId('upload-attachment')).toBeInTheDocument();
  });

  it('checkbox 组可多选', async () => {
    const user = userEvent.setup();
    const changes = vi.fn();
    render(<SchemaForm schema={allTypesSchema} onValuesChange={changes} />);

    const checkboxes = within(fieldWrapper('channels')).getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(3);
    await user.click(checkboxes[0]);
    await user.click(checkboxes[2]);

    expect(changes).toHaveBeenLastCalledWith(expect.objectContaining({ channels: ['website', 'partner'] }));
  });

  it('switch 切换为布尔值', async () => {
    const user = userEvent.setup();
    const changes = vi.fn();
    render(<SchemaForm schema={allTypesSchema} onValuesChange={changes} />);

    const toggle = fieldWrapper('active').querySelector('.t-switch') as HTMLElement;
    expect(toggle).not.toBeNull();
    await user.click(toggle);

    expect(changes).toHaveBeenLastCalledWith(expect.objectContaining({ active: true }));
  });

  it('上传控件校验文件类型与大小', async () => {
    render(<SchemaForm schema={allTypesSchema} />);
    const input = screen.getByTestId('upload-attachment') as HTMLInputElement;

    const selectFiles = (files: File[]) => {
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      fireEvent.change(input);
    };

    selectFiles([new File(['x'], 'agreement.pdf', { type: 'application/pdf' })]);
    expect(within(fieldWrapper('attachment')).getByText('agreement.pdf')).toBeInTheDocument();

    selectFiles([new File(['x'], 'notes.txt', { type: 'text/plain' })]);
    expect(screen.getByTestId('upload-error-attachment')).toHaveTextContent('仅支持 .pdf,image/* 格式');

    const big = new File(['x'], 'big.pdf', { type: 'application/pdf' });
    Object.defineProperty(big, 'size', { value: 2 * 1024 * 1024 });
    selectFiles([big]);
    expect(screen.getByTestId('upload-error-attachment')).toHaveTextContent('单个文件不超过 1 MB');
  });

  it('phone 失焦后规范化展示，表单值为 11 位数字', async () => {
    const user = userEvent.setup();
    const phoneSchema: FormSchema = {
      columns: 1,
      fields: [{ name: 'phone', label: '手机号', type: 'phone', required: true }],
    };
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SchemaForm schema={phoneSchema} onSubmit={onSubmit} />);

    await user.type(textInput('phone'), '138-0013-8000');
    await user.tab();

    await waitFor(() => expect(textInput('phone')).toHaveValue('138 0013 8000'));
    await user.click(screen.getByRole('button', { name: '提交' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect((onSubmit.mock.calls[0][0] as Record<string, unknown>).phone).toBe('13800138000');
  });

  it('phone 非法号码在失焦后提示', async () => {
    const user = userEvent.setup();
    const phoneSchema: FormSchema = {
      columns: 1,
      fields: [{ name: 'phone', label: '手机号', type: 'phone' }],
    };
    render(<SchemaForm schema={phoneSchema} />);

    await user.type(textInput('phone'), '12345');
    await user.tab();

    await waitFor(() => expect(screen.getByTestId('phone-error-phone')).toHaveTextContent('手机号格式不正确'));
  });

  it('已有值通过提交透传（select / date / dateRange / cascader / multiSelect / money）', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <SchemaForm
        schema={allTypesSchema}
        initialValues={{
          name: '示例会员',
          level: 'gold',
          joinDate: '2026-01-05',
          period: ['2026-01-01', '2026-01-31'],
          region: ['east', 'shanghai'],
          tags: ['key'],
          channels: ['website'],
          active: true,
          amount: 123456,
        }}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole('button', { name: '提交' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.level).toBe('gold');
    expect(payload.joinDate).toBe('2026-01-05');
    expect(payload.period).toEqual(['2026-01-01', '2026-01-31']);
    expect(payload.region).toEqual(['east', 'shanghai']);
    expect(payload.tags).toEqual(['key']);
    expect(payload.channels).toEqual(['website']);
    expect(payload.active).toBe(true);
    expect(payload.amount).toBe(123456);
  });
});
