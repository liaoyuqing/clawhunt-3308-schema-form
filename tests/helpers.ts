import { screen } from '@testing-library/react';

export function fieldWrapper(name: string): HTMLElement {
  return screen.getByTestId('field-' + name);
}

export function textInput(name: string): HTMLInputElement {
  const wrapper = fieldWrapper(name);
  const input = wrapper.querySelector('input, textarea');
  if (!input) throw new Error('field ' + name + ' has no input');
  return input as HTMLInputElement;
}

export function fieldError(name: string): HTMLElement | null {
  return screen.queryByTestId('error-' + name);
}
