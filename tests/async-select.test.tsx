import { describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { SchemaForm, useRemoteOptions } from '../src/components';
import type { FieldOption, FormSchema } from '../src/schema/types';

const OPTIONS: FieldOption[] = [
  { label: '产业资源对接', value: 'resource' },
  { label: '园区招商', value: 'leasing' },
  { label: '活动策划', value: 'events' },
];

describe('useRemoteOptions 异步选项', () => {
  it('挂载时以空关键词加载，搜索时按关键词重新加载', async () => {
    const loader = vi.fn(async (keyword: string) =>
      OPTIONS.filter((option) => keyword === '' || String(option.label).includes(keyword)),
    );
    const { result } = renderHook(() => useRemoteOptions(loader));

    await waitFor(() => expect(result.current.options).toHaveLength(3));
    expect(loader).toHaveBeenCalledWith('');

    act(() => {
      result.current.search('招商');
    });

    await waitFor(() => expect(result.current.options).toHaveLength(1));
    expect(result.current.options[0].value).toBe('leasing');
    expect(loader).toHaveBeenLastCalledWith('招商');
  });

  it('快速连续搜索时丢弃过期响应', async () => {
    const pending: Array<{ keyword: string; resolve: (options: FieldOption[]) => void }> = [];
    const loader = (keyword: string) =>
      new Promise<FieldOption[]>((resolve) => {
        pending.push({ keyword, resolve });
      });

    const { result } = renderHook(() => useRemoteOptions(loader));
    await waitFor(() => expect(pending).toHaveLength(1));

    act(() => {
      result.current.search('a');
      result.current.search('b');
    });
    expect(pending).toHaveLength(3);

    await act(async () => {
      pending[2].resolve([{ label: 'B', value: 'b' }]);
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.options.map((option) => option.value)).toEqual(['b']));

    await act(async () => {
      pending[1].resolve([{ label: 'A', value: 'a' }]);
      await Promise.resolve();
    });
    expect(result.current.options.map((option) => option.value)).toEqual(['b']);
    expect(result.current.loading).toBe(false);
  });

  it('加载器抛错时清空选项而不是崩溃', async () => {
    const loader = vi.fn(async () => {
      throw new Error('network down');
    });
    const { result } = renderHook(() => useRemoteOptions(loader));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.options).toEqual([]);
  });
});

describe('SchemaForm 异步 select 集成', () => {
  it('字段渲染后自动加载选项', async () => {
    const loadOptions = vi.fn(async () => OPTIONS);
    const schema: FormSchema = {
      columns: 1,
      fields: [{ name: 'skill', label: '可提供资源', type: 'select', loadOptions }],
    };
    render(<SchemaForm schema={schema} />);

    const holder = screen.getByTestId('field-skill').querySelector('[data-options-count]') as HTMLElement;
    expect(holder).not.toBeNull();
    await waitFor(() => expect(holder.dataset.optionsCount).toBe('3'));
    expect(loadOptions).toHaveBeenCalledWith('');
    expect(holder.dataset.loading).toBe('false');
  });
});
