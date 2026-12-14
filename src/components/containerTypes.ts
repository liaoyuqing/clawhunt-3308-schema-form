import type { FormSchema, FormValues } from '../schema/types';

/** FormDrawer / FormModal 共用容器参数。 */
export interface FormContainerProps {
  visible: boolean;
  title: string;
  schema: FormSchema;
  initialValues?: FormValues;
  onSubmit: (values: FormValues) => void | Promise<void>;
  onClose: () => void;
  submitText?: string;
  cancelText?: string;
  className?: string;
}
