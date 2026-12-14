import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { Button, Dialog } from 'tdesign-react';

export interface UnsavedChangesGuardProps {
  /** 表单存在未保存修改时为 true。 */
  when: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
}

/** 关闭标签页 / 刷新浏览器时触发原生离开确认。 */
export function useBeforeUnload(when: boolean) {
  useEffect(() => {
    if (!when) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [when]);
}

/**
 * 路由离开确认。依赖 react-router 的 data router（createBrowserRouter /
 * createMemoryRouter 等），需放在 RouterProvider 的渲染树内。
 */
export function UnsavedChangesGuard({
  when,
  title = '离开当前页面？',
  description = '当前表单有未保存的修改，离开后这些修改将丢失。',
  confirmText = '放弃修改并离开',
  cancelText = '留在当前页',
}: UnsavedChangesGuardProps) {
  useBeforeUnload(when);
  const blocker = useBlocker(when);
  const blocked = blocker.state === 'blocked';

  const stay = () => {
    if (blocker.state === 'blocked') blocker.reset();
  };
  const leave = () => {
    if (blocker.state === 'blocked') blocker.proceed();
  };

  return (
    <Dialog
      visible={blocked}
      header={title}
      footer={null}
      width={460}
      closeOnEscKeydown
      closeOnOverlayClick={false}
      destroyOnClose
      onClose={stay}
      className="unsaved-changes-guard"
    >
      <div data-testid="unsaved-changes-guard">
        <p className="unsaved-changes-guard__text">{description}</p>
        <div className="unsaved-changes-guard__actions">
          <Button variant="outline" onClick={stay}>
            {cancelText}
          </Button>
          <Button theme="danger" onClick={leave}>
            {confirmText}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
