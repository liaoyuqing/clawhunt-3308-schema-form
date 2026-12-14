import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormDrawer, FormModal } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { textInput } from './helpers';

const schema: FormSchema = {
  columns: 1,
  fields: [
    { name: 'title', label: '跟进主题', type: 'input', required: true },
    { name: 'amount', label: '预计金额', type: 'money' },
  ],
};

describe('FormModal 容器', () => {
  it('打开后渲染标题与表单，提交把值交给 onSubmit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <FormModal visible title="新建跟进记录" schema={schema} submitText="保存" onSubmit={onSubmit} onClose={onClose} />,
    );

    expect(screen.getByText('新建跟进记录')).toBeInTheDocument();
    await user.type(textInput('title'), '园区拜访');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect((onSubmit.mock.calls[0][0] as Record<string, unknown>).title).toBe('园区拜访');
  });

  it('取消按钮关闭弹窗', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<FormModal visible title="新建跟进记录" schema={schema} onSubmit={vi.fn()} onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('visible 为 false 时不渲染表单', () => {
    render(<FormModal visible={false} title="新建跟进记录" schema={schema} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByText('新建跟进记录')).toBeNull();
  });
});

describe('FormDrawer 容器', () => {
  it('打开后渲染标题与表单，提交把值交给 onSubmit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <FormDrawer visible title="新建跟进记录" schema={schema} submitText="保存" onSubmit={onSubmit} onClose={onClose} />,
    );

    expect(screen.getByText('新建跟进记录')).toBeInTheDocument();
    await user.type(textInput('title'), '抽屉提交');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect((onSubmit.mock.calls[0][0] as Record<string, unknown>).title).toBe('抽屉提交');
  });

  it('取消按钮关闭抽屉', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<FormDrawer visible title="新建跟进记录" schema={schema} onSubmit={vi.fn()} onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
