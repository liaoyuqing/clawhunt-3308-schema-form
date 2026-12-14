import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaForm } from '../src/components';
import type { SchemaFormHandle } from '../src/components';
import type { FormSchema } from '../src/schema/types';

const schema: FormSchema = {
  columns: 1,
  fields: [{ name: 'memberNo', label: '会员编号', type: 'input', required: true }],
};

function deferred() {
  let resolve: () => void = () => {};
  const promise = new Promise<void>((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

describe('AC4：连续快速点击提交 3 次只触发 1 次 onSubmit', () => {
  it('同一时刻调用三次 submit 只触发一次 onSubmit', async () => {
    const gate = deferred();
    const onSubmit = vi.fn(() => gate.promise);
    const ref = createRef<SchemaFormHandle>();

    render(<SchemaForm ref={ref} schema={schema} initialValues={{ memberNo: 'M-0001' }} onSubmit={onSubmit} />);

    await act(async () => {
      void ref.current?.submit();
      void ref.current?.submit();
      void ref.current?.submit();
      await Promise.resolve();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);

    gate.resolve();
    await waitFor(() => expect(screen.getByRole('button', { name: '提交' })).not.toBeDisabled());
  });

  it('按钮连点三次只触发一次，提交期间按钮为加载态', async () => {
    const user = userEvent.setup();
    const gate = deferred();
    const onSubmit = vi.fn(() => gate.promise);

    render(<SchemaForm schema={schema} initialValues={{ memberNo: 'M-0001' }} onSubmit={onSubmit} />);
    const button = screen.getByRole('button', { name: '提交' });

    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(button).toBeDisabled();
    expect(button.className).toContain('t-is-loading');

    gate.resolve();
    await waitFor(() => expect(button).not.toBeDisabled());

    await user.click(button);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
  });
});
