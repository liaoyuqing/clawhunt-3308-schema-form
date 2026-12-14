import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SchemaForm } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { fieldWrapper } from './helpers';

const schema: FormSchema = {
  columns: 3,
  sections: [
    { title: '基本信息', description: '用于演示 3 列布局', fields: ['a', 'b'] },
    { title: '其他信息', fields: ['c'] },
  ],
  fields: [
    { name: 'a', label: '字段 A', type: 'input', span: 2 },
    { name: 'b', label: '字段 B', type: 'input' },
    { name: 'c', label: '字段 C', type: 'input' },
    { name: 'd', label: '未分组字段', type: 'input' },
  ],
};

describe('布局与分区', () => {
  it('3 列布局写入 grid 模板，span 生效', () => {
    render(<SchemaForm schema={schema} />);
    const grid = screen.getByTestId('section-section-0').querySelector('.schema-form__grid') as HTMLElement;
    expect(grid.dataset.columns).toBe('3');
    expect(grid.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(fieldWrapper('a').style.gridColumn).toBe('span 2');
    expect(fieldWrapper('b').style.gridColumn).toBe('');
  });

  it('分区标题与说明按 schema 渲染，未分组字段归入「其他」', () => {
    render(<SchemaForm schema={schema} />);
    expect(screen.getByText('基本信息')).toBeInTheDocument();
    expect(screen.getByText('用于演示 3 列布局')).toBeInTheDocument();
    expect(screen.getByText('其他信息')).toBeInTheDocument();
    const rest = screen.getByTestId('section-section-rest');
    expect(rest.textContent).toContain('其他');
    expect(rest.textContent).toContain('未分组字段');
  });

  it('默认 1 列；2 列布局可切换', () => {
    const oneColumn: FormSchema = { fields: [{ name: 'a', label: '字段 A', type: 'input' }] };
    const { unmount } = render(<SchemaForm schema={oneColumn} />);
    expect(screen.getByTestId('section-all').querySelector('.schema-form__grid')).toHaveAttribute(
      'data-columns',
      '1',
    );
    unmount();

    const twoColumns: FormSchema = { columns: 2, fields: [{ name: 'a', label: '字段 A', type: 'input' }] };
    render(<SchemaForm schema={twoColumns} />);
    expect(screen.getByTestId('section-all').querySelector('.schema-form__grid')).toHaveAttribute(
      'data-columns',
      '2',
    );
  });
});
