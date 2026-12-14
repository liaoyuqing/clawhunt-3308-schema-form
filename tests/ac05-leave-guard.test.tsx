import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { SchemaForm, UnsavedChangesGuard, useBeforeUnload } from '../src/components';
import type { FormSchema } from '../src/schema/types';
import { DemoFormPage } from '../src/demo/DemoFormPage';
import { DemoListPage } from '../src/demo/DemoListPage';
import { textInput } from './helpers';

const schema: FormSchema = {
  columns: 1,
  fields: [{ name: 'memberNo', label: '会员编号', type: 'input' }],
};

function GuardedForm() {
  const [dirty, setDirty] = useState(false);
  return (
    <div>
      <SchemaForm schema={schema} onDirtyChange={setDirty} />
      <UnsavedChangesGuard when={dirty} />
    </div>
  );
}

function createRouter() {
  return createMemoryRouter(
    [
      { path: '/demo/form', element: <GuardedForm /> },
      { path: '/other', element: <div>其他页面</div> },
    ],
    { initialEntries: ['/demo/form'] },
  );
}

describe('AC5：有未保存修改时跳转路由弹出确认框', () => {
  it('没有修改时直接跳转，不弹确认框', async () => {
    const router = createRouter();
    render(<RouterProvider router={router} />);

    await router.navigate('/other');

    expect(router.state.location.pathname).toBe('/other');
    expect(screen.queryByText('离开当前页面？')).toBeNull();
  });

  it('有修改时拦截跳转并弹出确认框，选择留下则停在原页面', async () => {
    const user = userEvent.setup();
    const router = createRouter();
    render(<RouterProvider router={router} />);

    await user.type(textInput('memberNo'), 'M-0001');

    await router.navigate('/other');
    await waitFor(() => expect(screen.getByText('离开当前页面？')).toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/demo/form');

    await user.click(screen.getByText('留在当前页'));
    await waitFor(() => expect(screen.queryByText('离开当前页面？')).toBeNull());
    expect(router.state.location.pathname).toBe('/demo/form');
  });

  it('确认离开后路由才切换', async () => {
    const user = userEvent.setup();
    const router = createRouter();
    render(<RouterProvider router={router} />);

    await user.type(textInput('memberNo'), 'M-0002');

    await router.navigate('/other');
    await waitFor(() => expect(screen.getByText('放弃修改并离开')).toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/demo/form');

    await user.click(screen.getByText('放弃修改并离开'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/other'));
    expect(screen.getByText('其他页面')).toBeInTheDocument();
  });

  it('存在未保存修改时注册 beforeunload 拦截', () => {
    function Plain({ when }: { when: boolean }) {
      useBeforeUnload(when);
      return null;
    }
    const { rerender } = render(<Plain when={false} />);
    const idle = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);

    rerender(<Plain when={true} />);
    const guarded = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(guarded);
    expect(guarded.defaultPrevented).toBe(true);
  });

  it('演示页：修改后点击导航链接弹确认框，确认后进入列表页', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(
      [
        { path: '/demo/form', element: <DemoFormPage /> },
        { path: '/demo/list', element: <DemoListPage /> },
      ],
      { initialEntries: ['/demo/form'] },
    );
    render(<RouterProvider router={router} />);

    expect(await screen.findByTestId('dirty-state')).toHaveTextContent('无未保存修改');
    await user.type(textInput('companyName'), '示例产业服务有限公司');
    await waitFor(() => expect(screen.getByTestId('dirty-state')).toHaveTextContent('有未保存修改'));

    await user.click(screen.getByRole('link', { name: '会员列表（验证离开提示）' }));
    await waitFor(() => expect(screen.getByText('离开当前页面？')).toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/demo/form');

    await user.click(screen.getByText('放弃修改并离开'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/demo/list'));
    expect(screen.getByTestId('list-page-text')).toBeInTheDocument();
  });
});
