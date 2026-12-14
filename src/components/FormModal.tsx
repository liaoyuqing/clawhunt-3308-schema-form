import { Dialog } from 'tdesign-react';
import { SchemaForm } from './SchemaForm';
import type { FormContainerProps } from './containerTypes';

export interface FormModalProps extends FormContainerProps {
  width?: string | number;
}

/** 弹窗容器：TDesign Dialog + SchemaForm，底部动作由 SchemaForm 提供。 */
export function FormModal({
  visible,
  title,
  schema,
  initialValues,
  onSubmit,
  onClose,
  submitText = '提交',
  cancelText = '取消',
  width = 720,
  className = '',
}: FormModalProps) {
  return (
    <Dialog
      visible={visible}
      header={title}
      footer={null}
      width={width}
      destroyOnClose
      onClose={onClose}
      className={('form-modal ' + className).trim()}
    >
      <SchemaForm
        schema={schema}
        initialValues={initialValues}
        onSubmit={onSubmit}
        onCancel={onClose}
        submitText={submitText}
        cancelText={cancelText}
      />
    </Dialog>
  );
}
