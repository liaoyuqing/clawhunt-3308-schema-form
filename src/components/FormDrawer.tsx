import { Drawer } from 'tdesign-react';
import { SchemaForm } from './SchemaForm';
import type { FormContainerProps } from './containerTypes';

export interface FormDrawerProps extends FormContainerProps {
  size?: string;
  placement?: 'left' | 'right';
}

/** 抽屉容器：TDesign Drawer + SchemaForm。 */
export function FormDrawer({
  visible,
  title,
  schema,
  initialValues,
  onSubmit,
  onClose,
  submitText = '提交',
  cancelText = '取消',
  size = 'large',
  placement = 'right',
  className = '',
}: FormDrawerProps) {
  return (
    <Drawer
      visible={visible}
      header={title}
      footer={null}
      size={size}
      placement={placement}
      destroyOnClose
      onClose={onClose}
      className={('form-drawer ' + className).trim()}
    >
      <SchemaForm
        schema={schema}
        initialValues={initialValues}
        onSubmit={onSubmit}
        onCancel={onClose}
        submitText={submitText}
        cancelText={cancelText}
      />
    </Drawer>
  );
}
